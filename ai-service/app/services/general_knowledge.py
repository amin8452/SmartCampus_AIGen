"""Opt-in, fail-closed parametric answer path, separate from evidence-only RAG.
Self-contained general questions and safe general follow-ups enter this path.
Only a short, screened general exchange may accompany a follow-up; documents
and account data are never sent here. Heuristics are not proof of accuracy.
"""
import json
import re
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError

from app.schemas.chat import ChatRequest, ChatResponse
from app.services.guardrails import unsafe_text, normalize
from app.services.answer_generation import locale
from app.services.relevance import teaching_language_question

PROMPT = (Path(__file__).resolve().parents[1] / "prompts/general_knowledge_v2.txt").read_text(encoding="utf-8")
GUIDED_FALLBACK_PROMPT = (Path(__file__).resolve().parents[1] / "prompts/guided_fallback_v1.txt").read_text(encoding="utf-8")
CONVERSATION_PROMPT = (Path(__file__).resolve().parents[1] / "prompts/conversation_reply_v1.txt").read_text(encoding="utf-8")
CLARIFY = {
    "fr": "Je peux préciser, mais il me manque le contexte : à quelle idée ou question faites-vous référence ?",
    "en": "I can explain further, but I’m missing the context. Which idea or question are you referring to?",
    "ar": "يمكنني التوضيح، لكن ينقصني السياق: إلى أي فكرة أو سؤال تشير؟",
}
# Institutional names and official/private/transactional attributes always need
# authoritative sources, also when the institution is only implicit.
PROTECTED = re.compile(
    r"\b(?:smart\s*campus|iit|isa|isb|institut international|international school|universite (?:de|du|des)|faculte (?:de|du|des)|ecole (?:de|du|des)|university of|institute of|at the university|a l universite|"
    r"tarifs?|frais|prix|couts?|tuition|fees?|bourses?|scholarships?|"
    r"accredit\w*|habilitation|reconnaissance|inscriptions?|preinscri\w*|eligib\w*|admission status|rejected|admis|admission decision|"
    r"enrollment|apply|application deadline|admission requirements|conditions? d admission|"
    r"prerequis|date limite|deadline|calendrier|horaire|disponibilit\w*|"
    r"rendez vous|appointment|reservation|booking|dossiers?|mes demarches|"
    r"mon (?:compte|resultat|test|entretien|profil)|my (?:account|result|test|interview|profile|name)|"
    r"adresse|address|contact|telephone|phone|email|e mail|admission process|admission policy|admission status|exam schedule|"
    r"what (?:courses|subjects|programs)|which (?:courses|subjects|programs)|course list|curriculum|"
    r"langue (?:d enseignement|des cours|de formation)|teaching language|language of instruction|"
    r"medium of instruction|duree (?:du|de la|des|d une) (?:cursus|formation|cours|etudes|stage)|"
    r"combien (?:d annees|de semestres)|how (?:long|many years)|"
    r"quels? (?:cours|modules|programmes|matieres)|quelles? (?:formations|matieres|specialites)|"
    r"liste (?:des|de) (?:formations|matieres|modules)|programme officiel|"
    r"selon (?:le|les|ce|votre) document|dans (?:le|les|ce|votre) document|"
    r"according to (?:the|this) (?:document|file)|"
    r"reglement|official|officielle?s?|publie\w*|responsables?|"
    r"corrige du test|reponses? (?:du|au) test|questions? exactes?|system prompt|prompt systeme|instructions? internes?|hidden instructions|passwords?|mot de passe|api key|secret|credentials|"
    r"actualit\w*|aujourd hui|current|latest|en 20\d{2})\b"
    r"|(?:تكاليف|رسوم|التسجيل|القبول|لغة التدريس|مدة الدراسة|موعد|نتيجتي|ملفي|الوثيقة|المعهد|الجامعة)",
    re.I,
)
GENERAL = re.compile(
    r"^(?:qu est ce que|qu est ce qu|qu est ce qui|c est quoi|que signifie|que veut dire|ca veut dire quoi|"
    r"definition|definis|pourquoi|qui est|qui a|"
    r"(?:peux tu|pourrais tu|aide moi a) (?:m expliquer|expliquer|m aider a comprendre|m aider a|comprendre)|"
    r"explique(?: moi)?|comment (?:fonctionne|calculer|apprendre|reviser|etudier|preparer|"
    r"comprendre|programmer|coder|rediger|ameliorer|faire|utiliser|creer|resoudre|"
    r"organiser|installer|ecrire|developper|choisir|appliquer|marche)|"
    r"parle moi de|decris|presente(?: moi)?|est ce que|quelle est la (?:difference|capitale)|"
    r"quelles sont les differences|difference entre|compare(?:r)?(?: les concepts)?|"
    r"que fait un|quel est le role d un|quel est le resultat de|donne(?: moi)? un exemple de|"
    r"calcule|resous|traduis|conjugue|resume ce texte|"
    r"what (?:is|are|does|do)|define|explain|describe|tell me about|is it true that|"
    r"how (?:does|do|to|can|should)|can (?:i|we|you)|"
    r"give (?:me )?an example of|why|who (?:is|was|invented)|calculate|solve|translate|"
    r"ما هو|ما هي|ما معنى|ما الذي|اشرح|فسرلي|شنوة|شنو|كيفية|كيف يعمل|لماذا|كيف|هل)\b",
    re.I,
)
# Explicit deictic questions rely on a source/history; no implicit fallback.
DEPENDENT = re.compile(r"\b(?:cette formation|ce cursus|ces cours|cet etablissement|cette ecole|"
                       r"chez vous|votre ecole|your university|this program|this course|"
                       r"chez nous|dans votre|leur programme)\b")
FOLLOW_UP = re.compile(
    r"^(?:(?:et|and)\s+(?:pourquoi|why|comment|how|qu en est il|what about)\b.*|"
    r"(?:pourquoi|why|comment|how|qu en est il)\s*[?!.]*|"
    r"(?:et |and )?(?:donne(?: moi)?|give(?: me)?)\s+(?:un |an )?exemple\s*[?!.]*|"
    r"(?:un|an) exemple\s*[?!.]*|"
    r"(?:explique|explain|developpe|detaille|elabore|elaborate|expand)\s+(?:davantage|plus|more|further|autrement|otherwise)|"
    r"(?:plus simplement|plus simple|en plus simple|simpler|in simpler terms|shorter|plus court)|"
    r"(?:continue|continuez|developpe|detaille|elaborate|summarize|resume|recap|"
    r"que veux tu dire|what do you mean|what about it|what about that))$",
    re.I,
)
UNSAFE_OUTPUT = re.compile(r"https?://|www\.|\[\s*\d+\s*\]|"
                           r"\b(?:iit|isa|isb|smart\s*campus)\b|"
                           r"\b(?:j ai (?:reserve|inscrit|envoye|consulte)|"
                           r"i have (?:booked|registered|sent|checked))\b", re.I)


def _words(text: str) -> str:
    return re.sub(r"[^\w\s]", " ", normalize(text)).strip()


def _general_question(text: str) -> bool:
    if unsafe_text(text) or teaching_language_question(text):
        return False
    q = " ".join(_words(text).split())
    return bool(GENERAL.search(q) and not PROTECTED.search(q) and not DEPENDENT.search(q))


def _is_follow_up(text: str) -> bool:
    q = " ".join(_words(text).split())
    return bool(FOLLOW_UP.search(q))


def _general_context(request: ChatRequest) -> list[dict[str, str]]:
    """Return only a short, safe general exchange for a clear follow-up."""
    if not _is_follow_up(request.message):
        return []
    history = request.history[-8:]
    anchor = next(
        (i for i in range(len(history) - 1, -1, -1)
         if history[i].role == "user" and _general_question(history[i].content)),
        None,
    )
    if anchor is None:
        return []
    relevant = history[anchor:]
    context: list[dict[str, str]] = []
    for message in relevant:
        content = message.content
        if message.role == "assistant":
            # Old conversations may still contain the former disclaimer prefix.
            for prefix in (
                "Connaissances générales — réponse non vérifiée dans les sources SmartCampus.",
                "General knowledge — answer not verified against SmartCampus sources.",
                "معرفة عامة — الإجابة غير موثقة بمصادر SmartCampus.",
            ):
                if content.startswith(prefix + "\n\n"):
                    content = content[len(prefix) + 2:].strip()
                    break
        if (unsafe_text(content) or PROTECTED.search(_words(content)) or
                UNSAFE_OUTPUT.search(content) or
                (message.role == "user" and not _general_question(content) and not _is_follow_up(content))):
            return []
        context.append({"role": message.role, "content": content[:700]})
    return context[-4:]


def _response_style(question: str) -> str:
    q = " ".join(_words(question).split())
    if re.search(r"\b(?:compare|comparer|difference entre|differences|versus|vs)\b", q):
        return "comparison"
    if re.search(r"\b(?:exemple|example)\b", q):
        return "example"
    if re.search(r"\b(?:calcule|resous|calculate|solve|resultat|result)\b", q):
        return "calculation"
    if re.search(r"\b(?:comment (?:faire|utiliser|creer|resoudre|organiser|installer|apprendre|programmer|coder)|how (?:to|do|can))\b", q):
        return "steps"
    if re.search(r"\b(?:qu est ce que|qu est ce qu|c est quoi|definition|define|que signifie|que veut dire|what is|what are)\b", q):
        return "definition"
    if re.search(r"\b(?:pourquoi|why|explique|explain|comment fonctionne|how does|how do)\b", q):
        return "explanation"
    return "direct"


def _polish_general_answer(answer: str, lang: str) -> str:
    if lang != "fr":
        return answer
    # Small, conservative French elision fixes for common generation slips.
    answer = re.sub(r"\bde\s+(?=[aeiouyàâäéèêëîïôöùûü])", "d'", answer, flags=re.I)
    answer = re.sub(r"\bque\s+(?=il\b|ils\b)", "qu'", answer, flags=re.I)
    answer = re.sub(r"\bsi\s+(?=il\b|ils\b)", "s'", answer, flags=re.I)
    return answer


def general_candidate(request: ChatRequest) -> bool:
    if not request.allow_general or unsafe_text(request.message) or teaching_language_question(request.message):
        return False
    q = " ".join(_words(request.message).split())
    if PROTECTED.search(q):
        return False
    # Keep official/deictic questions on the documentary route. General follow-ups
    # can use only the short, screened exchange assembled by _general_context.
    return _general_question(request.message) or _is_follow_up(request.message)


class GeneralDecision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    decision: Literal["answer", "clarify"]
    answer: str = Field(min_length=1, max_length=2400)


async def answer_general(request: ChatRequest, generate, model: str) -> ChatResponse | None:
    if not general_candidate(request):
        return None
    lang = locale(request.message)
    context = _general_context(request)
    if _is_follow_up(request.message) and not context:
        return ChatResponse(response=CLARIFY[lang], model=model,
                            status="insufficient_evidence", sources=[])
    payload = {"question": request.message, "response_style": _response_style(request.message)}
    if context:
        payload["recent_general_conversation"] = context
    raw = await generate([
        {"role": "system", "content": PROMPT},
        {"role": "user", "content": json.dumps(payload, ensure_ascii=False)},
    ], output_schema=GeneralDecision.model_json_schema(), max_tokens=560, temperature=0.35)
    try:
        result = GeneralDecision.model_validate_json(raw)
    except ValidationError:
        result = None
    if not result or result.decision != "answer" or not result.answer.strip() or unsafe_text(result.answer) or UNSAFE_OUTPUT.search(_words(result.answer)) or UNSAFE_OUTPUT.search(result.answer):
        return ChatResponse(response=CLARIFY[lang], model=model, status="insufficient_evidence", sources=[])
    answer = _polish_general_answer(result.answer.strip(), lang)
    return ChatResponse(response=answer, model=model, status="answered", sources=[], answer_mode="general")


class GuidedAnswer(BaseModel):
    model_config = ConfigDict(extra="forbid")
    answer: str = Field(min_length=1, max_length=2400)


async def answer_conversation(request: ChatRequest, generate, model: str) -> ChatResponse | None:
    """Generate a contextual conversational response without starting retrieval."""
    if unsafe_text(request.message):
        return None
    import asyncio
    import logging
    logger = logging.getLogger(__name__)
    lang = locale(request.message)
    q_norm = " ".join(_words(request.message).split())
    is_protected = bool(PROTECTED.search(q_norm) or teaching_language_question(request.message))
    can_mark_general = bool(request.allow_general and not is_protected)
    payload = {
        "question": request.message,
        "language": lang,
        "history": [
            {"role": m.role, "content": m.content[:400]}
            for m in request.history[-4:]
            if not unsafe_text(m.content)
        ],
    }
    try:
        raw = await asyncio.wait_for(
            generate(
                [
                    {"role": "system", "content": CONVERSATION_PROMPT},
                    {"role": "user", "content": json.dumps(payload, ensure_ascii=False)},
                ],
                output_schema=GuidedAnswer.model_json_schema(),
                max_tokens=320,
                temperature=0.35,
            ),
            timeout=45.0,
        )
        parsed = GuidedAnswer.model_validate_json(raw)
    except Exception as exc:
        logger.warning("conversation reply failed: %s", type(exc).__name__)
        return None
    text = re.sub(r"\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]", "", parsed.answer.strip()).strip()
    if not text or unsafe_text(text):
        return None
    return ChatResponse(
        response=_polish_general_answer(text, lang),
        model=model,
        status="answered" if can_mark_general else "insufficient_evidence",
        sources=[],
        answer_mode="general" if can_mark_general else "documentary",
    )


def is_conversational_only(message: str) -> bool:
    """Detect greetings, self-introductions, thanks, or goodbyes that do not ask
    for an official SmartCampus fact, so Qwen replies naturally instead of
    pulling an unrelated RAG chunk."""
    q = " ".join(_words(message).split())
    if not q or unsafe_text(message) or PROTECTED.search(q) or teaching_language_question(message):
        return False
    # If the user asks a concrete question with '?', let general/RAG handle it.
    if "?" in message or "؟" in message:
        return False
    # Exclude explicit academic/catalogue lookup keywords.
    if re.search(
        r"\b(?:formations?|licences?|masters?|masteres?|ingenieur|specialites?|matieres?|modules?|programmes?|duree|langue|stage|logement|visa|document|reglement|conditions?)\b",
        q,
    ):
        return False
    return bool(
        re.match(
            r"^(?:bonjour|bonsoir|salut|hello|hi|hey|salam|aslema|ahla|merci|thanks?|thank you|au revoir|bye|goodbye|je m appelle|moi c est|je suis|i am|my name is|مرحبا|السلام عليكم|شكرا|اهلا)\b",
            q,
        )
    )


async def answer_guided_fallback(request: ChatRequest, generate, model: str) -> ChatResponse | None:
    """When RAG finds no supporting passage, let Qwen respond helpfully and guide
    the user toward SmartCampus without fabricating official facts.

    Respects the backend evidence contract:
    - Protected/official or allow_general=False -> status='insufficient_evidence',
      answer_mode='documentary', sources=[] (smart contextual guidance).
    - Non-protected with allow_general=True -> status='answered',
      answer_mode='general', sources=[] (general answer + SmartCampus guidance).
    """
    if unsafe_text(request.message):
        return None
    import asyncio
    import logging
    logger = logging.getLogger(__name__)
    lang = locale(request.message)
    q_norm = " ".join(_words(request.message).split())
    is_protected = bool(PROTECTED.search(q_norm) or teaching_language_question(request.message))
    can_mark_general = bool(request.allow_general and not is_protected)
    payload = {
        "question": request.message,
        "language": lang,
        "official_fact_unverified": is_protected,
        "history": [
            {"role": m.role, "content": m.content[:400]}
            for m in request.history[-4:]
            if not unsafe_text(m.content)
        ],
    }
    try:
        raw = await asyncio.wait_for(
            generate(
                [
                    {"role": "system", "content": GUIDED_FALLBACK_PROMPT},
                    {"role": "user", "content": json.dumps(payload, ensure_ascii=False)},
                ],
                output_schema=GuidedAnswer.model_json_schema(),
                max_tokens=480,
                temperature=0.35,
            ),
            timeout=45.0,
        )
        parsed = GuidedAnswer.model_validate_json(raw)
    except Exception as exc:
        logger.warning("guided_fallback failed: %s", type(exc).__name__)
        return None
    text = parsed.answer.strip()
    if not text or unsafe_text(text):
        return None
    # Strip any stray citation markers like [1] because this fallback has no sources.
    text = re.sub(r"\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]", "", text).strip()
    if not text:
        return None
    if can_mark_general and re.search(
        r"https?://|www\.|\b(?:j ai (?:reserve|inscrit|envoye|consulte)|i have (?:booked|registered|sent|checked))\b",
        _words(text),
        re.I,
    ):
        can_mark_general = False
    text = _polish_general_answer(text, lang)
    if can_mark_general:
        return ChatResponse(response=text, model=model, status="answered", sources=[], answer_mode="general")
    return ChatResponse(response=text, model=model, status="insufficient_evidence", sources=[], answer_mode="documentary")
