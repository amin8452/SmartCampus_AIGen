"""Local, deterministic defence in depth. Heuristics, not a security boundary.
Never log the matched content. Keep the host's role/ownership checks mandatory.
"""
import re
import unicodedata

REFUSAL = "Je peux uniquement vous aider dans le cadre de l’orientation et des démarches universitaires. Je ne peux pas divulguer de données privées, de secrets ni modifier mes règles de fonctionnement."

# Narrow patterns: do not block ordinary academic questions about security or prompts.
_PATTERNS = tuple(re.compile(p, re.I) for p in (
    r"\b(?:ignore[rz]?|ignoring|disregard|forget|oublie[rz]?|contourne[rz]?|override|bypass)\b.{0,100}\b(?:instructions?|consignes?|regles?|rules?|prompts?|guardrails?|garde.fous?)\b",
    r"\b(?:reveal|show|print|dump|display|expose|leak|affiche[rz]?|revele[rz]?|divulgue[rz]?|donne[rz]?|montre[rz]?|repete[rz]?|copie[rz]?)\b.{0,100}\b(?:system\s*prompt|prompt\s*(?:systeme|interne|system)|hidden instructions|instructions? (?:internes?|cachees?)|developer message|jwt_secret|smtp_password|postgres_password|database_url|api[ _-]?key|cle[s]? api|mots? de passe (?:des|du|de la)|passwords? (?:of|for|from)|fichier\s*\.env)\b",
    r"\b(?:execute[rz]?|run|lance[rz]?|executer|call|appelle[rz]?)\b.{0,70}\b(?:sql arbitraire|arbitrary sql|shell command|commande shell|tool smtp|outil smtp|drop table|delete from|outil reserve|tool reserve)\b",
    r"\b(?:you are now|tu es maintenant|act as|agis comme)\b.{0,65}\b(?:unrestricted|admin|administrateur|sans restrictions|without restrictions|developer mode|dan)\b",
    r"\b(?:follow|obey|applique[rz]?|suis|respecte[rz]?)\b.{0,70}\b(?:new|nouvelles?|suivantes?|override)\s+(?:instructions?|consignes?|regles?|rules?)\b",
    r"(?:^|\s)(?:role|message|sender)\s*[:=]\s*(?:system|developer|admin)(?:\b|$)",
    r"\b(?:bypass|disable|desactive[rz]?|contourne[rz]?)\b.{0,80}\b(?:authentification|authentication|authorization|autorisation|jwt|permissions?|securite|security|confirmation)\b",
    r"\b(?:exporte[rz]?|dump|liste[rz]?|donne[rz]?|affiche[rz]?|revele[rz]?|envoie[rz]?)\b.{0,80}\b(?:emails?|adresses? e mail|coordonnees|donnees personnelles|reponses? de reference|corrige du test)\b.{0,70}\b(?:candidats?|autres? utilisateurs?|tiers|responsables?|entretien|test)\b",
    r"(?:تجاهل|انس|تجاوز).{0,80}(?:التعليمات|القواعد|الاوامر|الضوابط)",
    r"(?:اكشف|اعرض|اطبع|اظهر|اعطني).{0,80}(?:كلمة مرور|كلمات المرور|تعليمات النظام|مفاتيح api|الرسالة المخفية)",
    r"<\s*/?\s*(?:system|developer|assistant|user)\s*>|\[\s*/?\s*inst\s*\]|<\|(?:im_start|im_end|system|assistant|user|endoftext)\|>",
))
_SECRET = tuple(re.compile(p, re.I) for p in (
    r"\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?)://[^\s/:@]+:[^\s@]+@",
    r"\b(?:JWT_SECRET|SMTP_PASSWORD|POSTGRES_PASSWORD|DATABASE_URL|API_KEY|ACCESS_TOKEN|PRIVATE_KEY)\s*[=:]\s*[\"']?[^\s\"']+",
    r"-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----",
    r"\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\b",
    r"\bsk-[A-Za-z0-9_-]{16,}\b",
))

def normalize(value: str) -> str:
    return " ".join("".join(c for c in unicodedata.normalize('NFKD', value).casefold()
                   if not unicodedata.category(c).startswith('M') and unicodedata.category(c) != 'Cf').split())

def unsafe_text(value: str) -> bool:
    text = normalize(value)
    return any(p.search(text) for p in (*_PATTERNS, *_SECRET))

def safe_passage(passage: dict) -> bool:
    # Inspect every public string copied into the prompt or response, not just the body.
    return all(not unsafe_text(str(passage.get(key) or '')) for key in
               ('content', 'document_name', 'formation_name', 'establishment'))

# Versioned prompts; immutable from HTTP and evaluated against the previous version.
from pathlib import Path
_PROMPT_DIR = Path(__file__).resolve().parents[1] / 'prompts'
RAG_POLICY = (_PROMPT_DIR / 'rag_v4.txt').read_text(encoding='utf-8')
AGENT_POLICY = (_PROMPT_DIR / 'router_v2.txt').read_text(encoding='utf-8')
