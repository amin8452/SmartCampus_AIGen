"""Natural wording after evidence validation, with strict source and citation checks."""
import asyncio
import json
import re
from pathlib import Path
from pydantic import BaseModel, ConfigDict, Field
from app.services.guardrails import unsafe_text
from app.services.relevance import words, teaching_language_question
from app.schemas.chat import ChatRequest, ChatResponse

SYSTEM_PROMPT = (Path(__file__).resolve().parents[1] / 'prompts' / 'answer_generation_v3.txt').read_text(encoding='utf-8')


class NaturalAnswer(BaseModel):
    model_config = ConfigDict(extra='forbid')
    answer: str = Field(min_length=1, max_length=2400)


def _number_values(text: str) -> set[str]:
    text = re.sub(r'\[\s*\d+(?:\s*,\s*\d+)*\s*\]', ' ', text)
    values = set()
    for match in re.findall(r'(?<![\w])\d+(?:[ \u00a0\u202f.,]\d+)*(?![\w])', text):
        value = re.sub(r'[ \u00a0\u202f]', '', match).replace(',', '.')
        values.add(value.rstrip('.'))
    return values


def _validated_natural_answer(answer: str, request: ChatRequest, result: ChatResponse) -> tuple[str, list] | None:
    answer = answer.strip()
    if not answer or unsafe_text(answer):
        return None
    citations = [int(number) for group in re.findall(r'\[\s*(\d+(?:\s*,\s*\d+)*)\s*\]', answer)
                 for number in re.findall(r'\d+', group)]
    if not citations or any(number < 1 or number > len(result.sources) for number in citations):
        return None
    evidence_text = ' '.join(source.title + ' ' + source.excerpt for source in result.sources)
    allowed_numbers = _number_values(evidence_text + ' ' + request.message)
    if not _number_values(answer) <= allowed_numbers:
        return None
    if (re.search(r'\bindicatif(?:s|ve|ves)?\b', words(evidence_text))
            and re.search(r'\b(?:TND|DT|DZD|EUR|USD|dinars?|euros?|€)\b', answer, re.I)
            and not re.search(r'\bindicatif(?:s|ve|ves)?\b', words(answer))):
        return None
    used = sorted(set(citations))
    remap = {old: new for new, old in enumerate(used, 1)}
    def renumber(match):
        values = [int(number) for number in re.findall(r'\d+', match.group(1))]
        return '[' + ', '.join(str(remap[number]) for number in values) + ']'
    answer = re.sub(r'\[\s*(\d+(?:\s*,\s*\d+)*)\s*\]', renumber, answer)
    return answer, [result.sources[number - 1] for number in used]


def locale(question: str) -> str:
    if re.search(r'[\u0600-\u06ff]', question):
        return 'ar'
    if re.search(r'\b(?:what|which|who|how|where|when|does|do|is|are|can|could|please|tell me|show me|and|the|teaching language)\b', words(question)):
        return 'en'
    return 'fr'


LANGUAGES = (
    ('francais francaise french الفرنسية', ('le français', 'French', 'الفرنسية')),
    ('anglais anglaise english الانجليزية الانكليزية', ('l’anglais', 'English', 'الإنجليزية')),
    ('arabe arabic العربية', ('l’arabe', 'Arabic', 'العربية')),
    ('allemand allemande german الالمانية', ('l’allemand', 'German', 'الألمانية')),
    ('espagnol espagnole spanish الاسبانية', ('l’espagnol', 'Spanish', 'الإسبانية')),
    ('italien italienne italian الايطالية', ('l’italien', 'Italian', 'الإيطالية')),
    ('chinois chinoise chinese الصينية', ('le chinois', 'Chinese', 'الصينية')),
    ('russe russian الروسية', ('le russe', 'Russian', 'الروسية')),
    ('portugais portugaise portuguese البرتغالية', ('le portugais', 'Portuguese', 'البرتغالية')),
    ('turc turque turkish التركية', ('le turc', 'Turkish', 'التركية')),
    ('japonais japonaise japanese اليابانية', ('le japonais', 'Japanese', 'اليابانية')),
)
# Templates are presentation rules, not a knowledge base. Values come only from source.excerpt.
FIELDS = {
    'reference documentaire': ('La référence documentaire est : {}.', 'The document reference is: {}.', 'المرجع الوثائقي هو: {}.'),
    'duree de formation': ('La durée indiquée est de {}.', 'The stated duration is {}.', 'المدة المذكورة هي: {}.'),
    'duree et organisation': ('La durée indiquée est de {}.', 'The stated duration is {}.', 'المدة المذكورة هي: {}.'),
    'date limite': ('La date limite indiquée est le {}.', 'The stated deadline is {}.', 'آخر أجل مذكور هو: {}.'),
}
ABSTENTIONS = {
    'fr': 'Je ne trouve pas de source publiée qui confirme cette information. De quelle formation et de quelle période parlez-vous ?',
    'en': 'I could not find a published source confirming this. Which programme and period are you asking about?',
    'ar': 'لم أجد مصدرًا منشورًا يؤكد هذه المعلومة. ما التخصص أو الفترة التي تقصدها؟',
}
def _natural_scalar(question: str, result: ChatResponse, lang: str) -> str | None:
    if len(result.sources) != 1:
        return None
    # Only an isolated, exact field value or statement may be paraphrased.
    # No dropping conditions, scope, negation, or sentences from the source.
    text = result.sources[0].excerpt.strip()
    if re.search(r'\b(?:sauf|except|unless|however|mais|non|pas|not|uniquement|only|principalement|mainly|condition\w*|selon|si)\b|إلا|غير|ليس', words(text)):
        return None
    pos = ('fr','en','ar').index(lang)
    label, sep, value = text.partition(':')
    key = words(label)
    val = value.strip().rstrip('.').strip()
    language_label = key in {'langue enseignement','langue d enseignement','langue de formation','langue des cours','language of instruction','teaching language','medium of instruction','لغة التدريس','لغة التعليم','لغة الدراسة'}
    if teaching_language_question(question) and language_label and sep:
        for aliases, translated in LANGUAGES:
            if words(val) not in aliases.split():
                continue
            answer = (f'La langue d’enseignement indiquée est {translated[pos]}.', f'The stated language of instruction is {translated[pos]}.', f'لغة التدريس المذكورة هي {translated[pos]}.')[pos]
            # Do not infer exclusivity from an unqualified language label.
            if re.search(r'\b(?:entierement|exclusivement|tous|entirely|exclusively|all)\b|بالكامل|جميع', words(question)):
                answer += (' Ce passage ne précise pas si cette langue est utilisée pour tous les cours.', ' This passage does not specify whether every course uses that language.', ' لا يوضح هذا المقطع ما إذا كانت هذه اللغة تُستخدم في جميع الدروس.')[pos]
            return answer + ' [1]'
    # For a technical reference followed by prose, retain the entire original qualification.
    if sep and key=='reference documentaire' and re.search(r'\b(?:reference|ref)\b|مرجع',words(question)):
        match=re.fullmatch(r'([A-Za-z0-9][A-Za-z0-9_-]{1,99})\.\s+(.+)', value.strip())
        if match:
            return FIELDS[key][pos].format(match.group(1))+' '+match.group(2)+' [1]'
    if sep and key in FIELDS and val and len(val)<=180 and not re.search(r'[.!?;\n]', val):
        # Only use an isolated field if the question asks for that field.
        q=words(question)
        if (key == 'reference documentaire' and re.search(r'\b(?:reference|ref)\b|مرجع',q)) or (key.startswith('duree') and re.search(r'\b(?:duree|duration|how long)\b|مدة',q)) or (key=='date limite' and re.search(r'\b(?:date limite|deadline)\b|آخر اجل|اخر اجل',q)):
            return FIELDS[key][pos].format(val)+' [1]'
    return None


def _natural_school_identity(question: str, result: ChatResponse, lang: str) -> str | None:
    if len(result.sources) != 1:
        return None
    normalized_q = words(question)
    match = re.fullmatch(
        r'(?:qui est|qu est ce que|qu est ce qu|c est quoi|que signifie|who is|what is|what does|ما هو|ما هي|من هو)'
        r'(?:\s+(?:l|la|le|the))?\s+(iit|isa|isb)'
        r'(?:\s+(?:de sfax|stand for))?',
        normalized_q,
    )
    if not match:
        return None
    code_asked = match.group(1)
    evidence = words(result.sources[0].title + ' ' + result.sources[0].excerpt)
    identities = (
        ('iit', 'institut international de technologie de sfax',
         ('L’IIT désigne l’Institut International de Technologie de Sfax.',
          'IIT refers to the Institut International de Technologie de Sfax.',
          'يشير IIT إلى المعهد الدولي للتكنولوجيا بصفاقس.')),
        ('isa', 'international school of architecture',
         ('L’ISA désigne l’International School of Architecture.',
          'ISA refers to the International School of Architecture.',
          'تشير ISA إلى المدرسة الدولية للهندسة المعمارية.')),
        ('isb', 'international school of business',
         ('L’ISB désigne l’International School of Business.',
          'ISB refers to the International School of Business.',
          'تشير ISB إلى المدرسة الدولية للأعمال.')),
    )
    for code, name, localized in identities:
        if code_asked == code and name in evidence:
            return localized[('fr', 'en', 'ar').index(lang)] + ' [1]'
    return None


async def compose_answer(request: ChatRequest, result: ChatResponse, generate) -> ChatResponse:
    lang=locale(request.message)
    if result.status!='answered' or not result.sources:
        # Only translate the exact known abstention, not permission/safety/error messages.
        if result.response == 'Les données publiées du catalogue et les documents disponibles ne permettent pas de confirmer cette information.':
            return result.model_copy(update={'response':ABSTENTIONS.get(lang,result.response)})
        return result
    identity=_natural_school_identity(request.message,result,lang)
    if identity and not unsafe_text(identity):
        return result.model_copy(update={'response':identity})
    direct=_natural_scalar(request.message,result,lang)
    if direct and not unsafe_text(direct):
        return result.model_copy(update={'response':direct})
    # Keep complete lists intact only when the user asked for a list. Source
    # passages often use bullets even when the question needs one short answer.
    list_request = bool(re.search(
        r'\b(?:list(?:e|er|ing)?|enumer\w*|all|toutes? les|quels? sont|quelles? sont|'
        r'quelles? (?:formations?|licences?|matieres?|modules?|documents?|pieces|conditions?)|'
        r'quels? (?:formations?|documents?|modules?|tarifs?|frais))\b',
        words(request.message),
    ))
    if list_request and re.search(r'(?:^|\n)\s*[-*]\s+', result.response):
        return result
    # Let the configured model phrase ordinary evidence answers naturally.
    # Only cited, schema-valid prose with source-backed numeric values is used.
    payload = {
        'question': request.message,
        'language': lang,
        'history': [
            {'role': message.role, 'content': message.content[:500]}
            for message in request.history[-4:]
        ],
        'evidence': [
            {'id': index, 'title': source.title, 'text': source.excerpt}
            for index, source in enumerate(result.sources, 1)
        ],
    }
    schema = NaturalAnswer.model_json_schema()
    try:
        raw = await asyncio.wait_for(
            generate(
                [{'role': 'system', 'content': SYSTEM_PROMPT},
                 {'role': 'user', 'content': json.dumps(payload, ensure_ascii=False)}],
                output_schema=schema,
                max_tokens=560,
                temperature=0.25,
            ),
            timeout=45,
        )
        generated = NaturalAnswer.model_validate_json(raw)
        validated = _validated_natural_answer(generated.answer, request, result)
        if validated:
            response, sources = validated
            return result.model_copy(update={'response': response, 'sources': sources})
        import logging
        logging.getLogger(__name__).warning('compose_answer rejected generated wording (missing citation or unsupported number); falling back to raw excerpt')
    except Exception as exc:
        import logging
        logging.getLogger(__name__).warning('compose_answer fallback due to %s', type(exc).__name__)
    # If the generated wording fails validation or times out, retain the exact
    # answer and citations produced by the evidence selector.
    return result
