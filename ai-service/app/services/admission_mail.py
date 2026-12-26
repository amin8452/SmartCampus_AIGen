"""SMTP transport and durable admissions outbox consumer. No AI or RAG dependency."""
from dataclasses import dataclass
from email.message import EmailMessage
from email.utils import parseaddr
import logging
import os
import smtplib
import ssl
import threading

log = logging.getLogger(__name__)

@dataclass(frozen=True)
class SmtpConfig:
    host: str
    port: int
    security: str
    sender: str
    username: str = ""
    password: str = ""

    @classmethod
    def from_env(cls):
        return cls(os.environ.get("SMTP_HOST",""),int(os.environ.get("SMTP_PORT","587")),
            os.environ.get("SMTP_SECURITY","starttls").lower(),
            os.environ.get("SMTP_FROM",""),os.environ.get("SMTP_USERNAME",""),os.environ.get("SMTP_PASSWORD",""))

    def validate(self):
        if not self.host or not 1<=self.port<=65535: raise ValueError("SMTP_HOST/PORT requis")
        if self.security not in ("starttls","ssl","plain"): raise ValueError("SMTP_SECURITY invalide")
        if self.security=="plain" and (self.host not in ("localhost","127.0.0.1","mailpit") or self.username or self.password):
            raise ValueError("SMTP en clair interdit hors serveur local sans authentification")
        if bool(self.username)!=bool(self.password): raise ValueError("Identifiants SMTP incomplets")
        validate_address(self.sender)

def validate_address(value):
    if not isinstance(value,str) or any(c in value for c in "\r\n") or parseaddr(value)[1]!=value or "@" not in value:
        raise ValueError("Adresse e-mail invalide")
    return value

def send_mail(config:SmtpConfig,event_key:str,recipient:str,subject:str,body:str):
    config.validate()
    validate_address(recipient)
    msg=EmailMessage()
    msg["From"]=config.sender
    msg["To"]=recipient
    msg["Subject"]=subject
    # Stable ID on retries; SMTP itself cannot guarantee exactly-once delivery.
    import hashlib
    msg["Message-ID"]="<"+hashlib.sha256(event_key.encode()).hexdigest()+"@smartcampus.local>"
    msg.set_content(body)
    ctx=ssl.create_default_context()
    # SMTP timeouts bound each socket operation.
    client=smtplib.SMTP_SSL(config.host,config.port,timeout=10,context=ctx) if config.security=="ssl" else smtplib.SMTP(config.host,config.port,timeout=10)
    try:
        client.ehlo()
        if config.security=="starttls":
            client.starttls(context=ctx)
            client.ehlo()
        if config.username: client.login(config.username,config.password)
        rejected=client.send_message(msg)
        if rejected: raise smtplib.SMTPRecipientsRefused(rejected)
    finally:
        # Once DATA was accepted, a QUIT error does not mean the send failed.
        try: client.quit()
        except (OSError,smtplib.SMTPException): client.close()

def process_locked_row(conn, row, config:SmtpConfig):
    rid,key,recipient,subject,body,attempts=row
    try:
        send_mail(config,key,recipient,subject,body)
    except (OSError,smtplib.SMTPException,ValueError) as exc:
        # Never store credentials, recipient, message body or SMTP response text.
        permanent=isinstance(exc,(ValueError,smtplib.SMTPAuthenticationError))
        if isinstance(exc,smtplib.SMTPResponseException):
            permanent=permanent or 500<=int(exc.smtp_code)<600
        if isinstance(exc,smtplib.SMTPRecipientsRefused):
            permanent=all(int(v[0])>=500 for v in exc.recipients.values())
        attempt=attempts+1
        status="FAILED" if permanent or attempt>=5 else "RETRY"
        delay=min(3600,60*(2**min(attempt-1,6)))
        conn.execute("""UPDATE admission_emails SET status=%s,attempts=%s,
          "lastError"=%s,"nextAttemptAt"=CURRENT_TIMESTAMP+(%s*interval '1 second') WHERE id=%s""",
          (status,attempt,type(exc).__name__,delay,rid))
        log.warning("Admission email job %s: %s",rid,status)
    else:
        conn.execute("""UPDATE admission_emails SET status='SENT',attempts=attempts+1,
          "sentAt"=CURRENT_TIMESTAMP,"lastError"=NULL WHERE id=%s""",(rid,))

def delivery_once(config:SmtpConfig):
    """One transaction holds an exclusive row lock during the SMTP attempt.
    If SMTP succeeds and DB commit fails, duplicate delivery is possible on retry."""
    # Direct connection is intentionally independent of the pgvector adapter.
    # psycopg connection context commits on success; closing an uncommitted
    # connection would roll back the sent-status update.
    import psycopg
    with psycopg.connect(os.environ["DATABASE_URL"],connect_timeout=5) as conn:
        row=conn.execute("""
            SELECT id,"eventKey",recipient,subject,body,attempts
            FROM admission_emails
            WHERE status IN ('PENDING','RETRY') AND "nextAttemptAt"<=CURRENT_TIMESTAMP
            ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED
        """).fetchone()
        if row is None: return False
        process_locked_row(conn,row,config)
        return True

def start_mail_worker():
    try:
        config=SmtpConfig.from_env();config.validate()
    except (ValueError,TypeError):
        log.error("SMTP configuration invalide; file d'attente conservée, aucun envoi.")
        return None
    stop=threading.Event()
    def run():
        while not stop.is_set():
            try:
                worked=delivery_once(config)
                stop.wait(0.5 if worked else 5)
            except Exception as exc:
                log.warning("SMTP outbox indisponible (%s); nouvelle tentative",type(exc).__name__)
                stop.wait(15)
    thread=threading.Thread(target=run,name="admission-smtp",daemon=True)
    thread.start()
    return stop,thread
