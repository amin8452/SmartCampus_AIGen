"""Lazy local Qwen3 cross-encoder reranking for a bounded candidate set."""
from __future__ import annotations

from functools import lru_cache
import logging
import time

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

from app.core.config import settings

logger = logging.getLogger(__name__)
INSTRUCTION = (
    "Given a user's question about SmartCampus, judge whether the published "
    "passage directly provides reliable information that answers it."
)
PREFIX = (
    '<|im_start|>system\nJudge whether the Document meets the requirements '
    'based on the Query and the Instruct provided. The answer can only be "yes" or "no".'
    '<|im_end|>\n<|im_start|>user\n'
)
SUFFIX = '<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n'


@lru_cache(maxsize=1)
def _load_reranker():
    device = settings.RAG_RERANKER_DEVICE
    if device == "auto":
        device = "cuda" if torch.cuda.is_available() else "cpu"
    if device.startswith("cuda") and not torch.cuda.is_available():
        raise RuntimeError("CUDA was requested for the Qwen3 reranker but is unavailable.")
    dtype = torch.float16 if device.startswith("cuda") else torch.float32
    tokenizer = AutoTokenizer.from_pretrained(
        settings.RAG_RERANKER_MODEL,
        padding_side="left",
        trust_remote_code=False,
    )
    model = AutoModelForCausalLM.from_pretrained(
        settings.RAG_RERANKER_MODEL,
        dtype=dtype,
        low_cpu_mem_usage=True,
        trust_remote_code=False,
    ).to(device).eval()
    no_id = tokenizer.convert_tokens_to_ids("no")
    yes_id = tokenizer.convert_tokens_to_ids("yes")
    if no_id is None or yes_id is None or no_id == yes_id:
        raise RuntimeError("Qwen3 reranker yes/no token IDs are not available.")
    return tokenizer, model, device, no_id, yes_id


def rerank_passages(query: str, passages: list[dict], top_n: int | None = None) -> list[dict]:
    """Sort RRF candidates by Qwen's query/passage relevance score."""
    if not passages:
        return []
    limit = settings.RAG_RERANKER_CANDIDATES if top_n is None else top_n
    candidates = passages[:limit]
    started = time.perf_counter()
    tokenizer, model, device, no_id, yes_id = _load_reranker()
    scores = []
    for offset in range(0, len(candidates), 4):
        batch = candidates[offset:offset + 4]
        rows = [
            PREFIX
            + f"<Instruct>: {INSTRUCTION}\n<Query>: {query[:2500]}\n<Document>: {(p.get('content') or '')[:6000]}"
            + SUFFIX
            for p in batch
        ]
        encoded = tokenizer(
            rows,
            padding=True,
            truncation=True,
            max_length=1024,
            return_tensors="pt",
        ).to(device)
        with torch.inference_mode():
            logits = model(**encoded).logits[:, -1, :]
            yes_no = torch.stack((logits[:, no_id], logits[:, yes_id]), dim=1)
            scores.extend(torch.softmax(yes_no.float(), dim=1)[:, 1].cpu().tolist())
    reranked = [{**passage, "rerank_score": float(score)} for passage, score in zip(candidates, scores)]
    reranked.sort(
        key=lambda passage: (
            -passage["rerank_score"],
            -passage.get("rrf_score", 0.0),
            passage.get("chunk_id", 0),
        )
    )
    logger.info(
        "rag_rerank model=%s device=%s candidates=%d duration_ms=%d top_score=%.4f",
        settings.RAG_RERANKER_MODEL,
        device,
        len(candidates),
        round((time.perf_counter() - started) * 1000),
        reranked[0]["rerank_score"],
    )
    return reranked
