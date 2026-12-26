
import logging
import time

from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from app.schemas.chat import ChatRequest, ChatResponse
from app.services.guardrails import REFUSAL, unsafe_text
from app.services.answer_generation import compose_answer
from app.services.rag_service import (
    NAMED_PASSAGE_MIN_SIMILARITY,
    RETRIEVAL_POOL_SIZE,
    answer_from_passages,
    rank_passages,
    search_query,
)

from app.services.llm_service import (
    llm_service,
    LLMConnectionError,
    LLMTimeoutError,
    LLMResponseError,
)

from app.core.config import settings

from app.services.document_extraction import extract_document
from app.services.document_chunking import chunk_document
from app.services.embedding_service import (
    generate_embeddings,
    generate_query_embedding,
)
from app.database.vector_store import (
    search_similar_chunks,
)


router = APIRouter(prefix="/api/v1", tags=["AI Service"])

MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB


# ============================================================
# REQUEST MODELS
# ============================================================

class SemanticSearchRequest(BaseModel):
    query: str = Field(
        min_length=2,
        max_length=1000,
        description="Candidate's search question",
    )
    top_k: int = Field(
        default=5,
        ge=1,
        le=50,
        description="Maximum number of relevant chunks",
    )


# ============================================================
# SEMANTIC SEARCH
# ============================================================

def _semantic_search(
    query: str,
    top_k: int,
) -> dict:

    # 1. Generate query embedding
    query_embedding = generate_query_embedding(query)

    # 2. Search relevant document chunks
    results = search_similar_chunks(
        query_embedding=query_embedding,
        top_k=top_k,
    )

    # 3. Return search results
    return {
        "query": query,
        "total_results": len(results),
        "results": results,
    }


# ============================================================
# HEALTH AND TEST ENDPOINTS
# ============================================================

@router.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "ai-service",
    }


@router.get("/test")
async def test():
    return {
        "message": "API is working correctly!",
    }


# ============================================================
# SEMANTIC SEARCH ENDPOINT
# ============================================================

@router.post("/search")
async def semantic_search_endpoint(
    request: SemanticSearchRequest,
):
    try:
        result = await run_in_threadpool(
            _semantic_search,
            request.query,
            request.top_k,
        )

        return result

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Semantic search failed: {str(exc)}",
        ) from exc


# ============================================================
# DOCUMENT EXTRACTION ENDPOINT
# ============================================================

@router.post("/documents/extract")
async def extract_document_endpoint(
    file: UploadFile = File(...),
    document_id: int = Form(...),
    version_id: int = Form(...),
):
    filename = file.filename or ""

    try:
        content = await file.read(MAX_FILE_SIZE + 1)

        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="File exceeds the maximum size of 20 MB.",
            )

        result = await run_in_threadpool(
            extract_document,
            content,
            filename,
            document_id,
            version_id,
        )

        return result

    except HTTPException:
        raise

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Document extraction failed: {str(exc)}",
        ) from exc

    finally:
        await file.close()


# ============================================================
# DOCUMENT CHUNKING ENDPOINT
# ============================================================

@router.post("/documents/chunk")
async def chunk_document_endpoint(
    file: UploadFile = File(...),
    document_id: int = Form(...),
    version_id: int = Form(...),
):
    filename = file.filename or ""

    try:
        content = await file.read(MAX_FILE_SIZE + 1)

        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="File exceeds the maximum size of 20 MB.",
            )

        extraction_result = await run_in_threadpool(
            extract_document,
            content,
            filename,
            document_id,
            version_id,
        )

        chunk_result = await run_in_threadpool(
            chunk_document,
            extraction_result,
        )

        return chunk_result

    except HTTPException:
        raise

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Document chunking failed: {str(exc)}",
        ) from exc

    finally:
        await file.close()


# ============================================================
# COMPLETE DOCUMENT PROCESSING ENDPOINT
# ============================================================

@router.post("/documents/process")
async def process_document_endpoint(
    file: UploadFile = File(...),
    document_id: int = Form(...),
    version_id: int = Form(...),
):
    # All persistent writes must pass through the authenticated NestJS CRUD
    # and the transactional worker; this legacy endpoint bypassed both.
    await file.close()
    raise HTTPException(status_code=410, detail="Utilisez la gestion des documents du responsable (NestJS).")


# ============================================================
# LLM CHAT ENDPOINT
# ============================================================

logger = logging.getLogger(__name__)


def published_formation_identities():
    from app.database.connection import get_db_connection
    with get_db_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute('SELECT f.id,f.nom,e.code FROM formations f JOIN etablissements e ON e.id=f."etablissementId" WHERE f.statut=\'PUBLIE\'')
            return cursor.fetchall()


def retrieve_chat_passages(request: ChatRequest) -> list[dict]:
    from app.services.catalogue_rag import hints, select
    from app.services.hybrid_retrieval import reciprocal_rank_fusion, search_bm25_chunks
    from app.services.reranker_service import rerank_passages
    vector = generate_query_embedding(search_query(request))
    plan = hints(request)
    if plan:
        # Reserve a vector-retrieved pool for explicit catalogue topics. The strict
        # metadata matcher decides whether it is safe to use that pool.
        kinds = (['admission', 'overview'] if plan['kind'] == 'pathways'
                 else [plan['kind'], 'overview'])
        if plan['kind'] == 'payment': kinds.append('school_payment')
        scoped = search_similar_chunks(vector, top_k=50, min_similarity=-1,
                                      catalogue_school=plan['school'], catalogue_kinds=kinds)
        lexical = search_bm25_chunks(
            search_query(request),
            top_k=settings.RAG_BM25_TOP_K,
            catalogue_school=plan['school'],
            catalogue_kinds=kinds,
        )
        fused = reciprocal_rank_fusion(scoped, lexical)
        selected = select(plan, fused)
        if selected:
            # Keep the fused pool, including overview identities, for the final
            # metadata and section-completeness checks in catalogue_rag.answer.
            return fused
        # An exact catalogue miss must continue through the published documentary
        # corpus. A manual source can contain a dated caveat or a detail omitted
        # from the structured catalogue; the normal evidence checks still apply.
    candidates = search_similar_chunks(
        vector,
        top_k=RETRIEVAL_POOL_SIZE,
        min_similarity=min(settings.RAG_MIN_SIMILARITY, NAMED_PASSAGE_MIN_SIMILARITY),
    )
    from app.services.retrieval_focus import focus, lexical_pattern
    # A bounded supplemental retrieval, using only published formation identities.
    scoped = focus(request, published_formation_identities()) if lexical_pattern(request.message) else None
    if scoped:
        ids, pattern = scoped
        focused = search_similar_chunks(vector, top_k=50, min_similarity=-1,
                                         formation_ids=ids, lexical_pattern=pattern)
        by_id = {p["chunk_id"]: p for p in [*candidates, *focused]}
        candidates = sorted(by_id.values(), key=lambda p: (-p["similarity"], p["chunk_id"]))
    lexical = search_bm25_chunks(search_query(request), top_k=settings.RAG_BM25_TOP_K)
    fused = reciprocal_rank_fusion(candidates, lexical)
    if settings.RAG_RERANKER_ENABLED:
        try:
            fused = rerank_passages(
                search_query(request), fused, top_n=settings.RAG_RERANKER_CANDIDATES
            )
        except Exception as exc:
            # Keep useful vector + BM25 ordering if the optional cross-encoder cannot
            # load on a constrained local machine. The RAG answer path still applies
            # the existing evidence and source checks.
            logger.warning("rag_rerank_unavailable model=%s reason=%s", settings.RAG_RERANKER_MODEL, type(exc).__name__)
    else:
        logger.info("rag_rerank_skipped reason=disabled candidates=%d", len(fused))
    return rank_passages(request, fused, settings.RAG_TOP_K, settings.RAG_MIN_SIMILARITY)


async def run_chat(request: ChatRequest) -> tuple[ChatResponse, list[dict]]:
    """Shared runtime/evaluation path. Return the real retrieved passages in
    memory only; not an additional public API or a log of user data."""
    if unsafe_text(request.message):
        return ChatResponse(response=REFUSAL, model=settings.OLLAMA_MODEL, status="insufficient_evidence", sources=[]), []
    request = request.model_copy(update={"history": [m for m in request.history if not unsafe_text(m.content)]})
    if settings.GENERAL_KNOWLEDGE_ENABLED:
        from app.services.general_knowledge import answer_conversation, answer_general, answer_guided_fallback, is_conversational_only
        if request.conversation_only:
            logger.info("chat_route conversation_id=%s route=conversation_only history_turns=%d", request.conversation_id, len(request.history))
            conversational = await answer_conversation(request, llm_service.generate_response, settings.OLLAMA_MODEL)
            if conversational is not None:
                logger.info("chat_result conversation_id=%s route=conversation_only status=%s model=%s", request.conversation_id, conversational.status, conversational.model)
                return conversational, []
        if is_conversational_only(request.message) and request.allow_general:
            guided = await answer_guided_fallback(request, llm_service.generate_response, settings.OLLAMA_MODEL)
            if guided is not None:
                logger.info("chat_result conversation_id=%s route=conversational_fallback status=%s model=%s", request.conversation_id, guided.status, guided.model)
                return guided, []
        general = await answer_general(request, llm_service.generate_response, settings.OLLAMA_MODEL)
        if general is not None:
            logger.info("chat_result conversation_id=%s route=general status=%s model=%s", request.conversation_id, general.status, general.model)
            return general, []
    logger.info("chat_route conversation_id=%s route=rag history_turns=%d", request.conversation_id, len(request.history))
    retrieval_started = time.perf_counter()
    try:
        passages = await run_in_threadpool(retrieve_chat_passages, request)
    except Exception as exc:
        logger.exception("Document retrieval failed")
        raise HTTPException(status_code=503, detail="La recherche documentaire est indisponible.") from exc
    retrieved = [
        {
            "chunk_id": p.get("chunk_id"),
            "document": p.get("document_name"),
            "score": round(float(p.get("similarity", 0.0)), 4),
            "bm25_rank": p.get("bm25_rank"),
            "dense_rank": p.get("dense_rank"),
            "rrf_score": round(float(p.get("rrf_score", 0.0)), 6),
            "rerank_score": round(float(p.get("rerank_score", 0.0)), 4),
        }
        for p in passages[:5]
    ]
    logger.info(
        "rag_retrieval conversation_id=%s duration_ms=%d passage_count=%d top=%s",
        request.conversation_id,
        round((time.perf_counter() - retrieval_started) * 1000),
        len(passages),
        retrieved,
    )
    answer = await answer_from_passages(
        request, passages, llm_service.generate_response, settings.OLLAMA_MODEL
    )
    logger.info(
        "rag_answer conversation_id=%s status=%s source_count=%d",
        request.conversation_id,
        answer.status,
        len(answer.sources),
    )
    if answer.status == "insufficient_evidence" and answer.response != REFUSAL and settings.GENERAL_KNOWLEDGE_ENABLED:
        from app.services.catalogue_rag import hints as catalogue_hints
        catalogue_plan = catalogue_hints(request)
        if catalogue_plan is None:
            from app.services.relevance import explicit_attribute_question, teaching_language_question
            if explicit_attribute_question(request.message) or teaching_language_question(request.message):
                logger.info("chat_guided_fallback_skipped reason=official_attribute_without_exact_scope")
            else:
                from app.services.general_knowledge import answer_guided_fallback
                guided = await answer_guided_fallback(request, llm_service.generate_response, settings.OLLAMA_MODEL)
                if guided is not None:
                    return guided, passages
        else:
            logger.info(
                "chat_guided_fallback_skipped reason=official_catalogue_scope kind=%s",
                catalogue_plan["kind"],
            )
    return await compose_answer(request, answer, llm_service.generate_response), passages


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    try:
        answer, _ = await run_chat(request)
        return answer
    except LLMTimeoutError as exc:
        raise HTTPException(
            status_code=504, detail="Le délai de réponse du modèle est dépassé."
        ) from exc
    except (LLMConnectionError, LLMResponseError) as exc:
        raise HTTPException(
            status_code=502, detail="Le modèle de réponse est indisponible."
        ) from exc


class AcademicPairs(BaseModel):
    sources: list[str] = Field(min_length=1, max_length=100)
    targets: list[str] = Field(min_length=1, max_length=300)


@router.post("/academic/similarity")
def academic_similarity(data: AcademicPairs):
    """Local comparison only. No indexing, persistence or remote inference."""
    import numpy as np
    from app.services.embedding_service import get_embedding_model

    texts = data.sources + data.targets
    if any(not value.strip() or len(value) > 5000 for value in texts):
        raise HTTPException(422, "Texte académique vide ou trop long")
    model = get_embedding_model()
    def bounded(value):
        ids = model.tokenizer.encode(value, add_special_tokens=False)
        return model.tokenizer.decode(ids[:min(380, model.max_seq_length - 8)], skip_special_tokens=True)
    values = np.asarray(generate_embeddings([bounded(t) for t in texts]))
    values /= np.maximum(np.linalg.norm(values, axis=1, keepdims=True), 1e-9)
    n = len(data.sources)
    return {"scores": (values[:n] @ values[n:].T).clip(-1,1).tolist()}
