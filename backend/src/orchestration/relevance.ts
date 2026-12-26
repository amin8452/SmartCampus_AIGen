/** Read routing policy: documentary attributes must not be mistaken for course lists. */
const words = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const LANGUAGE = /\b(?:francais|francaise|anglais|anglaise|arabe|allemand|allemande|espagnol|espagnole|italien|italienne|chinois|chinoise|mandarin|russe|portugais|portugaise|turc|turque|japonais|japonaise|french|english|arabic|german|spanish|italian|chinese|russian|portuguese|turkish|japanese|bilingue|bilingual|francophone|anglophone)\b/;
export function isTeachingLanguageQuestion(message: string): boolean {
  const q = words(message);
  const explicit = /\b(?:langues? (?:d enseignement|des cours|de formation|d instruction)|dans quelle langue|en quelle langue|language of (?:instruction|teaching)|teaching language|medium of instruction|instruction language|what language|which language)\b/.test(q)
    || /لغة (?:التدريس|التعليم|الدراسة)|باي لغة|باي لغه/.test(q);
  if (explicit) return true;
  if (/\b(?:conditions?|prerequis|requirements?|niveau|certifications?|tests?)\b/.test(q) && /\b(?:langues?|delf|ielts|toefl)\b/.test(q)) return false;
  // A delivery predicate plus a language is an attribute, regardless of the language requested.
  // Bare "modules de français" is a course-list question, not a delivery-language question.
  if (/\b(?:dispens\w*|enseign\w*|assur\w*|taught|delivered|conducted|instruction)\b.{0,100}\b(?:en|in)\b/.test(q) && LANGUAGE.test(q)) return true;
  if (/(?:الدروس|المحاضرات|الدراسة|التدريس|تدرس|يدرس).{0,100}(?:بالالمانية|بالاسبانية|بالايطالية|بالصينية|بالروسية|بالبرتغالية|بالتركية|باليابانية)/.test(q)) return true;
  return /\b(?:quelle est la langue|quelles sont les langues|quelle langue|langue du|langue de la|langue de l|(?:et|and) (?:la |the )?langue(?: de| d)?|langue de genie|langue a l|langue utilisee|bilingue|anglophone|francophone|taught in|courses? in (?:french|english|arabic)|(?:cours|enseignements?|formation|cursus|etudes?|etudier|genie|enseigne\w*|dispense\w*)\b.{0,100}\ben (?:francais|francaise|anglais|anglaise|arabe|allemand|allemande|espagnol|espagnole|italien|italienne|chinois|chinoise|mandarin|russe|portugais|portugaise|turc|turque|japonais|japonaise|french|english|arabic|german|spanish|italian|chinese|russian|portuguese|turkish|japanese|bilingue|bilingual|francophone|anglophone)|(?:francais|francaise|anglais|anglaise|arabe|allemand|allemande|espagnol|espagnole|italien|italienne|chinois|chinoise|mandarin|russe|portugais|portugaise|turc|turque|japonais|japonaise|french|english|arabic|german|spanish|italian|chinese|russian|portuguese|turkish|japanese|bilingue|bilingual|francophone|anglophone) ou (?:en )?(?:francais|francaise|anglais|anglaise|arabe|allemand|allemande|espagnol|espagnole|italien|italienne|chinois|chinoise|mandarin|russe|portugais|portugaise|turc|turque|japonais|japonaise|french|english|arabic|german|spanish|italian|chinese|russian|portuguese|turkish|japanese|bilingue|bilingual|francophone|anglophone))\b/.test(q)
    || /(?:الدروس|المحاضرات|الدراسة|التدريس|تدرس|يدرس).{0,70}(?:بالفرنسية|بالانجليزية|بالانكليزية|بالعربية)/.test(q);
}

export function requiresDocumentaryEvidence(message: string): boolean {
  const q = words(message);
  // Do not override the established mixed catalogue + RAG policy for other topics.
  return isTeachingLanguageQuestion(message)
    || /\b(?:horaires?|emploi du temps|assiduite|absences?|cours obligatoires?|cours facultatifs?|modalites? (?:d evaluation|d enseignement)|cours (?:en ligne|a distance)|reference documentaire|schedule|attendance|teaching modality|document reference)\b/.test(q)
    || /\b(?:selon (?:le|les) documents?|dans (?:le|les) documents?|according to the documents?)\b/.test(q)
    || /\b(?:duree (?:du|des|d un) stages?|combien de (?:jours|semaines|mois) (?:de |du |pour le )?stage|internship duration|how long (?:is|does) the internship)\b/.test(q);
}

/** Positive list intent, not just a mention of an academic entity. */
export function isSubjectListQuestion(message:string):boolean {
  const q=words(message);
  if (isTeachingLanguageQuestion(message)) return /\b(?:et|and) (?:les |the )?(?:matieres|modules|subjects)\b/.test(q);
  if (/\b(?:horaires?|emploi du temps|obligatoires?|facultatifs?|distance|presentiel|dispens\w*|assiduite|absences?|difficiles?|evaluation|examens?|comment|pourquoi|quand|where|when|how|mandatory|optional|schedule|attendance|online|assessment|exams?)\b/.test(q) || /متى|كيف|اجباري|إجباري|الحضور|توقيت/.test(q)) return false;
  return /\b(?:quels?|quelles?|liste|lister|cite|enumer\w*|affiche|what|which|list|show)\b.{0,45}\b(?:matieres?|modules?|subjects?|courses?|cours|enseignements?)\b/.test(q)
    || /^(?:les )?(?:matieres?|modules?|subjects?|courses?|cours|enseignements?)\b/.test(q)
    || /(?:ما هي|ماهي|قائمة|شنو|اشنو).{0,35}(?:المواد|مواد|المقررات)/.test(q);
}
