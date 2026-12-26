"""BM25 retrieval and reciprocal-rank fusion over the published corpus."""
from __future__ import annotations

import math
import re
import threading
import time
import unicodedata
from collections import Counter

from app.core.config import settings
from app.database.vector_store import load_published_chunks

_INDEX_LOCK = threading.Lock()
_INDEX_EXPIRES_AT = 0.0
_INDEX_PASSAGES: list[dict] = []
_INDEX_TOKENS: list[list[str]] = []
_INDEX_DOC_FREQ: Counter[str] = Counter()
_INDEX_AVG_LENGTH = 0.0


def _tokens(text: str) -> list[str]:
    decomposed = unicodedata.normalize("NFKD", text.casefold())
    plain = "".join(c for c in decomposed if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", plain)


def _refresh_index() -> None:
    global _INDEX_EXPIRES_AT, _INDEX_PASSAGES, _INDEX_TOKENS
    global _INDEX_DOC_FREQ, _INDEX_AVG_LENGTH
    now = time.monotonic()
    if now < _INDEX_EXPIRES_AT:
        return
    with _INDEX_LOCK:
        now = time.monotonic()
        if now < _INDEX_EXPIRES_AT:
            return
        passages = load_published_chunks()
        tokenized = [_tokens(p.get("content") or "") for p in passages]
        frequencies: Counter[str] = Counter()
        for terms in tokenized:
            frequencies.update(set(terms))
        _INDEX_PASSAGES = passages
        _INDEX_TOKENS = tokenized
        _INDEX_DOC_FREQ = frequencies
        _INDEX_AVG_LENGTH = sum(map(len, tokenized)) / max(1, len(tokenized))
        _INDEX_EXPIRES_AT = now + settings.RAG_BM25_CACHE_TTL_SECONDS


def search_bm25_chunks(
    query: str,
    top_k: int = 50,
    *,
    catalogue_school: str | None = None,
    catalogue_kinds: list[str] | None = None,
    formation_ids: list[int] | None = None,
    lexical_pattern: str | None = None,
) -> list[dict]:
    """Return public chunks ranked with BM25Okapi, cached corpus / fresh query."""
    terms = _tokens(query)
    if not terms:
        return []
    _refresh_index()
    query_terms = set(terms)
    n_docs = len(_INDEX_PASSAGES)
    if not n_docs:
        return []
    avg_length = max(1.0, _INDEX_AVG_LENGTH)
    k1, b = 1.5, 0.75
    results: list[tuple[float, dict]] = []
    for passage, document_terms in zip(_INDEX_PASSAGES, _INDEX_TOKENS):
        metadata = passage.get("metadata") or {}
        if catalogue_school and (
            passage.get("establishment", "").upper() != catalogue_school.upper()
            or metadata.get("source_kind") != "catalogue_postgresql"
        ):
            continue
        if catalogue_kinds and metadata.get("catalogue_kind") not in catalogue_kinds:
            continue
        if formation_ids and passage.get("formation_id") not in formation_ids:
            continue
        if lexical_pattern and not re.search(lexical_pattern, passage.get("content") or "", re.I):
            continue
        counts = Counter(document_terms)
        length = len(document_terms)
        score = 0.0
        for term in query_terms:
            tf = counts.get(term, 0)
            if not tf:
                continue
            df = _INDEX_DOC_FREQ.get(term, 0)
            idf = math.log(1.0 + (n_docs - df + 0.5) / (df + 0.5))
            denom = tf + k1 * (1.0 - b + b * length / avg_length)
            score += idf * tf * (k1 + 1.0) / denom
        if score > 0:
            results.append((score, passage))
    results.sort(key=lambda item: (-item[0], item[1].get("chunk_id", 0)))
    return [
        {**passage, "bm25_score": score, "bm25_rank": rank}
        for rank, (score, passage) in enumerate(results[:top_k], start=1)
    ]


def reciprocal_rank_fusion(
    dense: list[dict], lexical: list[dict], rrf_k: int | None = None,
) -> list[dict]:
    """Fuse independent dense and BM25 rankings without mixing score scales."""
    constant = settings.RAG_RRF_K if rrf_k is None else rrf_k
    fused: dict[int, dict] = {}
    dense_ids = {p.get("chunk_id") for p in dense}
    for source, rank_key in ((dense, "dense_rank"), (lexical, "bm25_rank")):
        for rank, passage in enumerate(source, start=1):
            chunk_id = passage.get("chunk_id")
            if not isinstance(chunk_id, int):
                continue
            item = fused.setdefault(chunk_id, {**passage, "rrf_score": 0.0})
            if rank_key == "dense_rank":
                item["similarity"] = float(passage.get("similarity", 0.0))
            elif chunk_id not in dense_ids:
                item["similarity"] = 0.0
            item[rank_key] = rank
            item["rrf_score"] += 1.0 / (constant + rank)
    return sorted(
        fused.values(),
        key=lambda passage: (-passage["rrf_score"], passage.get("chunk_id", 0)),
    )
