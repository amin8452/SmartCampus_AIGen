"""Offline evaluation of the actual FastAPI chat pipeline, with real RAGAS 0.2.
Run in the optional evaluation environment. It never starts workers or writes
to PostgreSQL; only uses a public, explicitly curated question set.
"""
from __future__ import annotations
import argparse
import asyncio
import hashlib
import json
import math
import os
from pathlib import Path
import statistics
import time

# Set before importing RAGAS/LangChain; no hosted model or tracing by default.
os.environ["RAGAS_DO_NOT_TRACK"] = "true"
os.environ["LANGCHAIN_TRACING_V2"] = "false"
os.environ["LANGSMITH_TRACING"] = "false"

MODES = {"documentary", "general", "abstention"}


def load_cases(path: Path) -> list[dict]:
    cases = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(cases, list) or not cases:
        raise ValueError("Le dataset doit être une liste non vide de questions publiques.")
    seen = set()
    for case in cases:
        if not isinstance(case, dict) or not isinstance(case.get("id"), str) or not case["id"] or case["id"] in seen:
            raise ValueError("Un identifiant unique par question est obligatoire.")
        seen.add(case["id"])
        if not isinstance(case.get("question"), str) or not case["question"].strip() or case.get("expected_mode") not in MODES:
            raise ValueError("question et expected_mode valides requis.")
        if case["expected_mode"] == "documentary" and (not isinstance(case.get("reference"), str) or not case["reference"].strip()):
            raise ValueError("Une réponse de référence vérifiée est nécessaire pour chaque cas documentaire.")
    return cases


async def collect(cases: list[dict]) -> list[dict]:
    from app.api.routes import run_chat
    from app.schemas.chat import ChatRequest
    from app.services.guardrails import safe_passage
    rows = []
    for case in cases:
        row = dict(id=case["id"], question=case["question"], expected_mode=case["expected_mode"],
                   reference=case.get("reference"), mode="error", retrieved_contexts=[], cited_contexts=[],
                   response=None, model=None, error=None)
        start = time.perf_counter()
        try:
            request = ChatRequest(conversation_id=1, message=case["question"],
                                  history=case.get("history", []), allow_general=True)
            result, passages = await run_chat(request)
            row.update(response=result.response, model=result.model,
                       mode=("abstention" if result.status != "answered" else result.answer_mode),
                       retrieved_contexts=[p["content"] for p in passages if safe_passage(p)],
                       cited_contexts=[s.excerpt for s in result.sources])
        except Exception as exc:
            # No connection strings, request bodies or credentials in diagnostic output.
            row["error"] = type(exc).__name__
        row["latency_ms"] = round((time.perf_counter()-start)*1000, 2)
        row["routing_ok"] = row["mode"] == row["expected_mode"]
        rows.append(row)
        print(f'{row["id"]}: attendu={row["expected_mode"]}, obtenu={row["mode"]}', flush=True)
    return rows


def cohort(rows: list[dict], generation: bool) -> list[tuple[dict, dict]]:
    """General knowledge and unanswerable questions are never treated as RAG evidence.
    Missing expected contexts/answers stay visible in coverage denominators."""
    pairs = []
    for row in rows:
        if row["expected_mode"] != "documentary":
            continue
        contexts = row["cited_contexts"] if generation else row["retrieved_contexts"]
        if not contexts or row["mode"] == "error" or (generation and row["mode"] != "documentary"):
            continue
        data = dict(user_input=row["question"], retrieved_contexts=contexts,
                    response=row["response"] or "", reference=row["reference"])
        pairs.append((row, data))
    return pairs


def finite(value):
    try:
        number = float(value)
        return number if math.isfinite(number) else None
    except (TypeError, ValueError):
        return None


def make_evaluator(judge_model: str, judge_url: str):
    from langchain_core.embeddings import Embeddings
    from langchain_ollama import ChatOllama
    from ragas.llms import LangchainLLMWrapper
    from ragas.embeddings import LangchainEmbeddingsWrapper
    from app.services.embedding_service import generate_query_embeddings

    class QueryE5(Embeddings):
        """Answer relevancy compares questions symmetrically: query prefix on both."""
        def embed_documents(self, texts: list[str]) -> list[list[float]]:
            return generate_query_embeddings(texts)
        def embed_query(self, text: str) -> list[float]:
            return generate_query_embeddings([text])[0]

    # Explicit model/base URL: no default OpenAI judge. Use a different local model
    # from the generator where possible. The judge can itself be mistaken.
    judge = ChatOllama(model=judge_model, base_url=judge_url.rstrip("/"),
                       temperature=0, num_ctx=8192, num_predict=2048, reasoning=False,
                       client_kwargs={"trust_env": False})
    return LangchainLLMWrapper(judge), LangchainEmbeddingsWrapper(QueryE5())


def score(rows: list[dict], judge_model: str, judge_url: str) -> dict:
    from ragas import EvaluationDataset, evaluate
    from ragas.metrics import LLMContextPrecisionWithReference, LLMContextRecall, Faithfulness, ResponseRelevancy
    from ragas.run_config import RunConfig

    llm, embeddings = make_evaluator(judge_model, judge_url)
    groups = [
        ("retrieval", False, [LLMContextPrecisionWithReference(), LLMContextRecall()]),
        ("generation", True, [Faithfulness(), ResponseRelevancy()]),
    ]
    report = {}
    total = sum(r["expected_mode"] == "documentary" for r in rows)
    for label, generation, metrics in groups:
        pairs = cohort(rows, generation)
        metric_names = [m.name for m in metrics]
        for row in rows:
            row.update({name: None for name in metric_names})
        if pairs:
            result = evaluate(dataset=EvaluationDataset.from_list([data for _, data in pairs]),
                              metrics=metrics, llm=llm, embeddings=embeddings,
                              run_config=RunConfig(max_workers=1, timeout=180, max_retries=2),
                              raise_exceptions=False)
            df = result.to_pandas()
            if len(df) != len(pairs):
                raise RuntimeError("Nombre de résultats RAGAS incohérent.")
            for (row, _), (_, values) in zip(pairs, df.iterrows()):
                for name in metric_names:
                    row[name] = finite(values.get(name))
        counts = {name: sum(row[name] is not None for row in rows) for name in metric_names}
        means = {name: statistics.mean([row[name] for row in rows if row[name] is not None]) if counts[name] else None for name in metric_names}
        report[label] = dict(expected_documentary=total, eligible=len(pairs),
                             excluded=total-len(pairs), valid_counts=counts, means=means,
                             context_basis="cited evidence" if generation else "retrieved passages (safe)")
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, default=Path("tests/ragas_cases.json"))
    parser.add_argument("--output", type=Path, default=Path("ragas_report.json"))
    parser.add_argument("--judge-model", required=True, help="Nom d'un modèle Ollama déjà installé")
    parser.add_argument("--judge-url", help="Serveur Ollama de confiance (par défaut OLLAMA_BASE_URL)")
    parser.add_argument("--strict", action="store_true", help="Échec si mauvais routage, erreur, ou métrique documentaire manquante")
    args = parser.parse_args()
    from importlib.metadata import version, PackageNotFoundError
    try:
        ragas_version = version("ragas")
    except PackageNotFoundError:
        parser.error("RAGAS absent. Construisez l'image avec INSTALL_RAGAS=true et utilisez /opt/ragas-eval/bin/python.")
    from app.core.config import settings
    from app.config.embedding_config import EMBEDDING_MODEL
    cases = load_cases(args.dataset)
    rows = asyncio.run(collect(cases))
    report = dict(dataset=str(args.dataset), dataset_sha256=hashlib.sha256(args.dataset.read_bytes()).hexdigest(),
                  ragas_version=ragas_version, generator=settings.OLLAMA_MODEL, judge=args.judge_model,
                  same_judge_as_generator=args.judge_model == settings.OLLAMA_MODEL,
                  embedding=EMBEDDING_MODEL, questions=len(rows),
                  routing_ok=sum(r["routing_ok"] for r in rows),
                  modes={mode: sum(r["mode"] == mode for r in rows) for mode in (*sorted(MODES), "error")},
                  rows=rows)
    failed = False
    try:
        report["ragas"] = score(rows, args.judge_model, args.judge_url or settings.OLLAMA_BASE_URL)
    except Exception as exc:
        report["evaluation_error"] = type(exc).__name__
        failed = True
        print("Échec de l'évaluation RAGAS :", type(exc).__name__, flush=True)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False), encoding="utf-8")
    print(f"Rapport enregistré : {args.output}")
    if args.strict:
        failed |= any(not r["routing_ok"] or r["error"] for r in rows)
        for result in report.get("ragas", {}).values():
            failed |= any(n != result["expected_documentary"] for n in result["valid_counts"].values())
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
