"""Measure retrieval on the currently published PostgreSQL corpus.

This benchmarks the real retrieval functions and source metadata, without
calling the answer LLM. Use --baseline-vector-only before reindexing to record
the existing dense-only path; the default measures hybrid retrieval.
"""
from __future__ import annotations

import argparse
import json
import statistics
import time
from pathlib import Path

from app.api.routes import published_formation_identities, retrieve_chat_passages
from app.core.config import settings
from app.config.embedding_config import EMBEDDING_MODEL
from app.schemas.chat import ChatMessage, ChatRequest
from app.services.catalogue_rag import hints, select
from app.services.embedding_service import generate_query_embedding
from app.services.rag_service import (
    NAMED_PASSAGE_MIN_SIMILARITY,
    rank_passages,
    search_query,
)
from app.database.vector_store import load_published_chunks, search_similar_chunks
from app.services.relevance import formation_aliases
from app.services.rag_service import normalized_words


def _contains(text: str, required: list[str]) -> bool:
    normalized = f" {normalized_words(text)} "
    return all(f" {normalized_words(term)} " in normalized for term in required)


def _target_formation_ids(question: str, identities: list[tuple]) -> set[int]:
    normalized_question = f" {normalized_words(question)} "
    matches = []
    for formation_id, name, _school in identities:
        aliases = [alias for alias in formation_aliases(name) if f" {alias} " in normalized_question]
        if aliases:
            matches.append((formation_id, max(map(len, aliases))))
    if not matches:
        return set()
    longest = max(length for _formation_id, length in matches)
    return {formation_id for formation_id, length in matches if length == longest}


def _baseline_retrieve(request: ChatRequest) -> list[dict]:
    """Original E5 vector-only route, for a before/after recall comparison."""
    vector = generate_query_embedding(search_query(request))
    plan = hints(request)
    if plan:
        kinds = [plan["kind"], "overview"]
        if plan["kind"] == "payment":
            kinds.append("school_payment")
        scoped = search_similar_chunks(
            vector,
            top_k=50,
            min_similarity=-1,
            catalogue_school=plan["school"],
            catalogue_kinds=kinds,
        )
        selected = select(plan, scoped)
        if selected is not None:
            return selected
    candidates = search_similar_chunks(
        vector,
        top_k=50,
        min_similarity=min(settings.RAG_MIN_SIMILARITY, NAMED_PASSAGE_MIN_SIMILARITY),
    )
    from app.services.retrieval_focus import focus, lexical_pattern
    scoped = focus(request, published_formation_identities()) if lexical_pattern(request.message) else None
    if scoped:
        ids, pattern = scoped
        focused = search_similar_chunks(vector, top_k=50, min_similarity=-1,
                                        formation_ids=ids, lexical_pattern=pattern)
        by_id = {p["chunk_id"]: p for p in [*candidates, *focused]}
        candidates = sorted(by_id.values(), key=lambda p: (-p["similarity"], p["chunk_id"]))
    return rank_passages(request, candidates, settings.RAG_TOP_K, settings.RAG_MIN_SIMILARITY)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--questions",
        type=Path,
        default=Path(__file__).resolve().parents[2] / "tests/rag_questions_70.json",
    )
    parser.add_argument("--limit", type=int, default=0, help="Run the first N questions; 0 means all.")
    parser.add_argument("--baseline-vector-only", action="store_true")
    args = parser.parse_args()
    cases = json.loads(args.questions.read_text(encoding="utf-8"))
    if args.limit:
        cases = cases[:args.limit]
    identities = published_formation_identities()
    corpus = load_published_chunks()
    latencies: list[float] = []
    answerable = [case for case in cases if case.get("evidence")]
    found_components = 0
    expected_components = 0
    available_components = 0
    complete = 0
    no_evidence_cases = [case for case in cases if not case.get("evidence")]
    empty_unanswerable = 0
    failed: list[str] = []

    for index, case in enumerate(cases):
        history = (
            [ChatMessage(role="user", content=case["history"])]
            if case.get("history")
            else []
        )
        request = ChatRequest(
            conversation_id=1,
            message=case["question"],
            history=history,
        )
        started = time.perf_counter()
        passages = (
            _baseline_retrieve(request)
            if args.baseline_vector_only
            else retrieve_chat_passages(request)
        )
        latency_ms = (time.perf_counter() - started) * 1000
        latencies.append(latency_ms)
        # The strict catalogue selector returns the exact evidence sections;
        # the generic RAG path returns its top-k candidates.
        plan = hints(request)
        if plan and not args.baseline_vector_only:
            selected = select(plan, passages)
            if selected is not None:
                passages = selected
        else:
            passages = passages[:settings.RAG_TOP_K]

        if case.get("evidence"):
            query_context = case["question"] + " " + case.get("history", "")
            target_ids = _target_formation_ids(query_context, identities)
            found = 0
            available = 0
            for evidence in case["evidence"]:
                expected_school = evidence["document"].split("-", 1)[0]
                expected_terms = evidence["contains"]
                is_available = bool(target_ids) and any(
                    passage.get("establishment", "").upper() == expected_school
                    and passage.get("formation_id") in target_ids
                    and _contains(passage.get("content", ""), expected_terms)
                    for passage in corpus
                )
                available += int(is_available)
                matched = any(
                    (not passage.get("establishment") or passage["establishment"].upper() == expected_school)
                    and bool(target_ids)
                    and passage.get("formation_id") in target_ids
                    and _contains(passage.get("content", ""), expected_terms)
                    for passage in passages
                )
                found += int(matched)
            expected_components += len(case["evidence"])
            available_components += available
            found_components += found
            if found == len(case["evidence"]):
                complete += 1
            else:
                failed.append(case["id"])
        elif not passages:
            empty_unanswerable += 1

        print(json.dumps({
            "id": case["id"],
            "latency_ms": round(latency_ms, 1),
            "expected_evidence": len(case.get("evidence", [])),
            "found_evidence": found if case.get("evidence") else 0,
            "available_evidence": available if case.get("evidence") else 0,
            "top": [
                {
                    "document": p.get("document_name"),
                    "chunk": p.get("chunk_index"),
                    "dense_rank": p.get("dense_rank"),
                    "bm25_rank": p.get("bm25_rank"),
                    "rerank_score": round(float(p.get("rerank_score", 0)), 4),
                }
                for p in passages[:3]
            ],
        }, ensure_ascii=False), flush=True)

    ordered = sorted(latencies)
    percentile = lambda values, p: values[min(len(values) - 1, round((len(values) - 1) * p))] if values else None
    print(json.dumps({
        "mode": (
            "baseline_vector_only" if args.baseline_vector_only else
            "hybrid_bm25_rrf_qwen_reranker" if settings.RAG_RERANKER_ENABLED else
            "hybrid_bm25_rrf_without_reranker"
        ),
        "embedding_model": EMBEDDING_MODEL,
        "reranker_model": (
            settings.RAG_RERANKER_MODEL
            if not args.baseline_vector_only and settings.RAG_RERANKER_ENABLED else None
        ),
        "questions": len(cases),
        "published_corpus_chunks": len(corpus),
        "answerable_questions": len(answerable),
        "expected_evidence_components": expected_components,
        "evidence_components_present_in_corpus": available_components,
        "corpus_evidence_coverage": round(available_components / expected_components, 4) if expected_components else None,
        "found_evidence_components": found_components,
        "evidence_recall_at_5": round(found_components / expected_components, 4) if expected_components else None,
        "retrieval_recall_on_available_evidence": round(found_components / available_components, 4) if available_components else None,
        "complete_answerable_retrieval": complete,
        "empty_unanswerable_retrieval": empty_unanswerable,
        "unanswerable_questions": len(no_evidence_cases),
        "latency_ms": {
            "first": round(latencies[0], 1) if latencies else None,
            "median": round(statistics.median(latencies), 1) if latencies else None,
            "p95": round(percentile(ordered, 0.95), 1) if ordered else None,
            "max": round(max(latencies), 1) if latencies else None,
        },
        "missed_answerable_ids": failed,
    }, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
