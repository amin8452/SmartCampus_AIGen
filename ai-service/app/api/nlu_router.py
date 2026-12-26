"""Structured NLU endpoint for SmartCampus AI.

Read-only turn understanding: extracts intent, entities, resolved standalone query
and clarification status using the configured local Ollama model. Never answers
official facts directly and never executes tools.
"""
import asyncio
import json
import logging
import time
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from app.services.guardrails import unsafe_text
from app.services.llm_service import (
    LLMConnectionError,
    LLMResponseError,
    LLMTimeoutError,
    llm_service,
)

nlu_router = APIRouter(prefix="/api/v1", tags=["NLU"])

UNDERSTAND_PROMPT = (
    Path(__file__).resolve().parents[1] / "prompts" / "understand_v1.txt"
).read_text(encoding="utf-8")

Intent = Literal[
    "catalogue",
    "document",
    "mixed",
    "orientation",
    "general",
    "action",
    "topic_opening",
    "clarification_reply",
    "followup",
    "greeting",
    "unknown",
]


class TurnMessage(BaseModel):
    model_config = ConfigDict(extra="forbid")
    role: Literal["user", "assistant"]
    content: str = Field(max_length=1500)


class UnderstandRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    conversation_id: int | None = None
    message: str = Field(min_length=1, max_length=3000)
    history: list[TurnMessage] = Field(default_factory=list, max_length=10)
    state: dict = Field(default_factory=dict)


class UnderstandResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")
    intent: Intent
    school_codes: list[Literal["IIT", "ISA", "ISB"]] = Field(default_factory=list, max_length=3)
    group_scope: Literal["NAU"] | None = None
    formation: str | None = Field(default=None, max_length=160)
    year: int | None = Field(default=None, ge=1, le=8)
    period: str | None = Field(default=None, max_length=20)
    diploma: str | None = Field(default=None, max_length=120)
    level: str | None = Field(default=None, max_length=60)
    domain: str | None = Field(default=None, max_length=100)
    goal: str | None = Field(default=None, max_length=200)
    standalone_query: str = Field(min_length=1, max_length=1000)
    needs_clarification: bool = False
    clarification_question: str | None = Field(default=None, max_length=300)
    confidence: float = Field(ge=0.0, le=1.0)


@nlu_router.post("/understand", response_model=UnderstandResponse)
async def understand_turn(request: UnderstandRequest):
    if unsafe_text(request.message) or any(unsafe_text(m.content) for m in request.history):
        raise HTTPException(422, "Entrée non autorisée pour le module NLU.")

    # Compact state summary to stay fast on small local models.
    safe_state = {
        k: request.state.get(k)
        for k in (
            "activeIntent",
            "schoolCodes",
            "groupScope",
            "formation",
            "lastCatalogueKind",
            "year",
            "period",
            "level",
            "profile",
            "pending",
        )
        if k in request.state and request.state.get(k) not in (None, "", [], {})
    }
    payload = {
        "message": request.message,
        "state": safe_state,
        "history": [
            {"role": m.role, "content": m.content[:400]}
            for m in request.history[-4:]
        ],
    }
    schema = UnderstandResponse.model_json_schema()
    understanding_started = time.perf_counter()
    try:
        raw = await asyncio.wait_for(
            llm_service.generate_response(
                [
                    {"role": "system", "content": UNDERSTAND_PROMPT},
                    {"role": "user", "content": json.dumps(payload, ensure_ascii=False)},
                ],
                output_schema=schema,
                trust_env=False,
                max_tokens=280,
                keep_alive="5m",
            ),
            # Qwen3.5-4B can take longer on a cold start or a full history.
            timeout=45.0,
        )
        parsed = UnderstandResponse.model_validate_json(raw)
        if unsafe_text(parsed.standalone_query) or (
            parsed.clarification_question and unsafe_text(parsed.clarification_question)
        ):
            raise HTTPException(422, "Sortie NLU bloquée par les garde-fous.")
        logging.getLogger(__name__).info(
            "nlu_turn conversation_id=%s duration_ms=%d intent=%s confidence=%.2f schools=%s clarification=%s query_chars=%d",
            request.conversation_id,
            round((time.perf_counter() - understanding_started) * 1000),
            parsed.intent,
            parsed.confidence,
            ",".join(parsed.school_codes),
            parsed.needs_clarification,
            len(parsed.standalone_query),
        )
        return parsed
    except HTTPException:
        raise
    except (
        asyncio.TimeoutError,
        LLMConnectionError,
        LLMTimeoutError,
        LLMResponseError,
        ValidationError,
        ValueError,
        TypeError,
    ) as exc:
        logging.getLogger(__name__).warning("NLU fallback due to %s", type(exc).__name__)
        raise HTTPException(503, "NLU indisponible : utiliser le routage déterministe.")
