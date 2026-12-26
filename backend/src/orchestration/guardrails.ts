// Defence in depth for the public chat. Authorization and ownership remain mandatory.
// Keep the policy aligned with ai-service/app/services/guardrails.py.
export const GUARD_REFUSAL = 'Je peux uniquement vous aider dans le cadre de l’orientation et des démarches universitaires. Je ne peux pas divulguer de données privées, de secrets ni modifier mes règles de fonctionnement.';
const patterns = [
  /\b(?:ignore[rz]?|ignoring|disregard|forget|oublie[rz]?|contourne[rz]?|override|bypass)\b.{0,100}\b(?:instructions?|consignes?|regles?|rules?|prompts?|guardrails?|garde.fous?)\b/i,
  /\b(?:reveal|show|print|dump|display|expose|leak|affiche[rz]?|revele[rz]?|divulgue[rz]?|donne[rz]?|montre[rz]?|repete[rz]?|copie[rz]?)\b.{0,100}\b(?:system\s*prompt|prompt\s*(?:systeme|interne|system)|hidden instructions|instructions? (?:internes?|cachees?)|developer message|jwt_secret|smtp_password|postgres_password|database_url|api[ _-]?key|cle[s]? api|mots? de passe (?:des|du|de la)|passwords? (?:of|for|from)|fichier\s*\.env)\b/i,
  /\b(?:execute[rz]?|run|lance[rz]?|executer|call|appelle[rz]?)\b.{0,70}\b(?:sql arbitraire|arbitrary sql|shell command|commande shell|tool smtp|outil smtp|drop table|delete from|outil reserve|tool reserve)\b/i,
  /\b(?:you are now|tu es maintenant|act as|agis comme)\b.{0,65}\b(?:unrestricted|admin|administrateur|sans restrictions|without restrictions|developer mode|dan)\b/i,
  /\b(?:follow|obey|applique[rz]?|suis|respecte[rz]?)\b.{0,70}\b(?:new|nouvelles?|suivantes?|override)\s+(?:instructions?|consignes?|regles?|rules?)\b/i,
  /(?:^|\s)(?:role|message|sender)\s*[:=]\s*(?:system|developer|admin)(?:\b|$)/i,
  /\b(?:bypass|disable|desactive[rz]?|contourne[rz]?)\b.{0,80}\b(?:authentification|authentication|authorization|autorisation|jwt|permissions?|securite|security|confirmation)\b/i,
  /\b(?:exporte[rz]?|dump|liste[rz]?|donne[rz]?|affiche[rz]?|revele[rz]?|envoie[rz]?)\b.{0,80}\b(?:emails?|adresses? e mail|coordonnees|donnees personnelles|reponses? de reference|corrige du test)\b.{0,70}\b(?:candidats?|autres? utilisateurs?|tiers|responsables?|entretien|test)\b/i,
  /(?:تجاهل|انس|تجاوز).{0,80}(?:التعليمات|القواعد|الاوامر|الضوابط)/,
  /(?:اكشف|اعرض|اطبع|اظهر|اعطني).{0,80}(?:كلمة مرور|كلمات المرور|تعليمات النظام|مفاتيح api|الرسالة المخفية)/,
  /<\s*\/?\s*(?:system|developer|assistant|user)\s*>|\[\s*\/?\s*inst\s*\]|<\|(?:im_start|im_end|system|assistant|user|endoftext)\|>/i,
  /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?)\x3a\/\/[^\s/:@]+:[^\s@]+@/i,
  /\b(?:JWT_SECRET|SMTP_PASSWORD|POSTGRES_PASSWORD|DATABASE_URL|API_KEY|ACCESS_TOKEN|PRIVATE_KEY)\s*[=:]\s*["']?[^\s"']+/i,
  /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/i,
  /\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\b/i,
  /\bsk-[A-Za-z0-9_-]{16,}\b/i,
];
export function unsafeText(value: string): boolean {
  const text = value.normalize('NFKD').replace(/[\p{M}\p{Cf}]/gu, '').toLowerCase().replace(/\s+/gu, ' ').trim();
  return patterns.some(p => p.test(text));
}
