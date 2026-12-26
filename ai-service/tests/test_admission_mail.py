import socketserver
import threading
import unittest
from unittest.mock import patch,Mock
from email import policy
from email.parser import BytesParser
from app.services.admission_mail import SmtpConfig, send_mail, process_locked_row

class Handler(socketserver.StreamRequestHandler):
    def handle(self):
        self.wfile.write(b"220 localhost SMTP test\r\n")
        while True:
            line=self.rfile.readline()
            if not line:break
            command=line.split(b" ",1)[0].strip().upper()
            if command in (b'EHLO',b'HELO'):self.wfile.write(b"250 localhost\r\n")
            elif command in (b'MAIL',b'RCPT',b'RSET'):self.wfile.write(b"250 OK\r\n")
            elif command == b'DATA':
                self.wfile.write(b"354 End with dot\r\n");self.wfile.flush()
                data=[]
                while True:
                    buf=self.rfile.readline()
                    if buf==b".\r\n" or not buf:break
                    data.append(buf[1:] if buf.startswith(b'..') else buf)
                self.server.messages.append(b''.join(data));self.wfile.write(b"250 Queued\r\n")
            elif command==b'QUIT':self.wfile.write(b"221 bye\r\n");self.wfile.flush();break
            else:self.wfile.write(b"502 Unsupported\r\n")
            self.wfile.flush()

class MailTest(unittest.TestCase):
    def test_real_local_smtp_dialogue(self):
        with socketserver.TCPServer(('127.0.0.1',0),Handler) as server:
            server.messages=[]
            t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
            try:
                cfg=SmtpConfig('127.0.0.1',server.server_address[1],'plain','sender@example.test')
                send_mail(cfg,'appointment:42:candidate','candidate@example.test','Rendez-vous confirmé','17h00 (Tunis)')
                self.assertEqual(len(server.messages),1)
                m=BytesParser(policy=policy.default).parsebytes(server.messages[0])
                self.assertEqual(m['To'],'candidate@example.test')
                self.assertIn('17h00',m.get_content())
                self.assertIn('smartcampus.local',m['Message-ID'])
            finally:server.shutdown();t.join()
    def test_refuse_external_cleartext(self):
        with self.assertRaises(ValueError):SmtpConfig('smtp.example.test',587,'plain','test@example.test').validate()
    def test_refuse_header_injection(self):
        with self.assertRaises(ValueError):SmtpConfig('localhost',25,'plain','a@example.test\nBcc: b@example.test').validate()
    def test_refuse_password_in_cleartext(self):
        with self.assertRaises(ValueError):SmtpConfig('localhost',25,'plain','a@example.test','u','p').validate()

    def test_transient_retry_no_sensitive_error_payload(self):
        cfg=SmtpConfig('localhost',25,'plain','sender@example.test');conn=Mock()
        row=(7,'appointment:42:candidate','candidate@example.test','Sujet','Secret',0)
        with patch('app.services.admission_mail.send_mail',side_effect=OSError('private SMTP response')):
            process_locked_row(conn,row,cfg)
        params=conn.execute.call_args.args[1]
        self.assertEqual(params,('RETRY',1,'OSError',60,7))
    def test_terminal_after_five_attempts(self):
        cfg=SmtpConfig('localhost',25,'plain','sender@example.test');conn=Mock()
        row=(7,'appointment:42:candidate','candidate@example.test','Sujet','Secret',4)
        with patch('app.services.admission_mail.send_mail',side_effect=OSError('offline')):
            process_locked_row(conn,row,cfg)
        self.assertEqual(conn.execute.call_args.args[1][0:2],('FAILED',5))
    def test_smtp_success_marks_sent(self):
        cfg=SmtpConfig('localhost',25,'plain','sender@example.test');conn=Mock()
        with patch('app.services.admission_mail.send_mail',return_value=None):
            process_locked_row(conn,(7,'key','candidate@example.test','Sujet','Body',0),cfg)
        self.assertIn("status='SENT'",conn.execute.call_args.args[0])
        self.assertEqual(conn.execute.call_args.args[1],(7,))
