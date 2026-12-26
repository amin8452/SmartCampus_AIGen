"""Separate read-only decision API, not a tool execution API."""
import asyncio
import json
from typing import Literal
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from app.services.guardrails import AGENT_POLICY, unsafe_text
from app.services.llm_service import llm_service, LLMConnectionError, LLMTimeoutError, LLMResponseError

agent_router=APIRouter(prefix="/api/v1",tags=["Agent decision"])

# Agent decision only: no tools execute here. The authenticated NestJS host owns the registry.
class AgentObservation(BaseModel):
    model_config = ConfigDict(extra="forbid")
    tool: Literal["catalogue", "rag"]
    status: Literal["answered", "insufficient_evidence", "error"]
    excerpt: str = Field(max_length=700)

class AgentDecisionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question: str = Field(min_length=1,max_length=3000)
    allowed: list[Literal["catalogue","rag"]] = Field(min_length=1,max_length=2)
    observations: list[AgentObservation] = Field(default_factory=list,max_length=2)
    canStop: bool = False

@agent_router.post("/agent/decision")
async def agent_decision(request: AgentDecisionRequest):
    if unsafe_text(request.question) or any(unsafe_text(o.excerpt) for o in request.observations):
        raise HTTPException(422, "Entrée non autorisée pour le routeur.")
    can_stop = request.canStop and any(o.status == "answered" for o in request.observations)
    allowed = list(dict.fromkeys(request.allowed)) + (["stop"] if can_stop else [])
    schema={"type":"object","properties":{"action":{"type":"string","enum":allowed}},
            "required":["action"],"additionalProperties":False}
    system = AGENT_POLICY
    try:
        raw=await asyncio.wait_for(llm_service.generate_response([
          {"role":"system","content":system},
          {"role":"user","content":json.dumps({**request.model_dump(), "canStop": can_stop},ensure_ascii=False)}
        ],output_schema=schema,trust_env=False,max_tokens=48,keep_alive="5m"),timeout=30.0)
        data=json.loads(raw)
        if not isinstance(data,dict) or set(data)!={"action"} or data["action"] not in allowed:
            raise ValueError("Invalid action")
        return data
    except (asyncio.TimeoutError, LLMConnectionError, LLMTimeoutError, LLMResponseError, ValueError, TypeError) as exc:
        import logging
        logging.getLogger(__name__).warning("Agent decision fallback due to %s", type(exc).__name__)
        raise HTTPException(503,"Décision indisponible : utiliser le routage déterministe.")
