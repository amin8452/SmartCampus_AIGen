
import {
  Injectable,
  BadGatewayException,
  GatewayTimeoutException,
  ServiceUnavailableException,
} from "@nestjs/common";

import { HttpService } from "@nestjs/axios";
import { ConfigService } from "@nestjs/config";
import { firstValueFrom } from "rxjs";
import { validChatEvidence } from "./chat-response-contract.js";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiChatRequest {
  conversation_id: number;
  message: string;
  history: ChatMessage[];
  allow_general?: boolean;
  conversation_only?: boolean;
}

export interface AiChatResponse {
  response: string;
  model: string;
  status: "answered" | "insufficient_evidence";
  answer_mode?: "documentary" | "general";
  sources: {
    document_id: number;
    version_id: number;
    document_version: number;
    chunk_index: number;
    title: string;
    page: number | null;
    establishment: string | null;
    excerpt: string;
    score: number;
  }[];
}

@Injectable()
export class AiService {
  private readonly aiServiceUrl: string;
  private readonly timeoutMs: number;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.aiServiceUrl = (
      this.configService.get<string>("AI_SERVICE_URL") ??
      "http://localhost:8000"
    ).replace(/\/+$/, "");

    const configuredTimeout = Number(
      this.configService.get<string>("AI_SERVICE_TIMEOUT_MS") ??
      330000,
    );

    this.timeoutMs =
      Number.isFinite(configuredTimeout) && configuredTimeout > 0
        ? configuredTimeout
        : 330000;
  }

  async chooseAgentAction(input: import('../orchestration/agent-loop.js').DecisionInput): Promise<unknown> {
    // Allow local Qwen3.5-4B enough time on warm/cold calls before deterministic recovery.
    const result = await firstValueFrom(this.httpService.post<{action?:unknown}>(
      `${this.aiServiceUrl}/api/v1/agent/decision`, input, {timeout: 32_000},
    ));
    return result.data?.action;
  }

  async understandTurn(input: {
    conversationId: number;
    message: string;
    history: ChatMessage[];
    state: Record<string, unknown>;
  }): Promise<import('../orchestration/conversation-state.js').NluResult | null> {
    if (process.env.NLU_LLM_ROUTING === '0') return null;
    try {
      const result = await firstValueFrom(
        this.httpService.post<{
          intent?: string;
          school_codes?: string[];
          group_scope?: 'NAU' | null;
          formation?: string | null;
          year?: number | null;
          period?: string | null;
          diploma?: string | null;
          level?: string | null;
          domain?: string | null;
          goal?: string | null;
          standalone_query?: string;
          needs_clarification?: boolean;
          clarification_question?: string | null;
          confidence?: number;
        }>(
          `${this.aiServiceUrl}/api/v1/understand`,
          {
            conversation_id: input.conversationId,
            message: input.message.slice(0, 3000),
            history: input.history.slice(-4).map((m) => ({
              role: m.role,
              content: m.content.slice(0, 1500),
            })),
            state: input.state,
          },
          // Allow the local Qwen3.5-4B model to interpret and rewrite a full turn.
          { timeout: 50_000 },
        ),
      );
      const d = result.data;
      if (!d || typeof d.intent !== 'string' || typeof d.standalone_query !== 'string' || !d.standalone_query.trim()) {
        return null;
      }
      return {
        intent: d.intent as import('../orchestration/conversation-state.js').ChatIntent,
        schoolCodes: Array.isArray(d.school_codes) ? d.school_codes.filter((c) => ['IIT', 'ISA', 'ISB'].includes(c)) : [],
        groupScope: d.group_scope === 'NAU' ? 'NAU' : null,
        formation: typeof d.formation === 'string' && d.formation.trim() ? d.formation.trim() : null,
        year: typeof d.year === 'number' && Number.isInteger(d.year) ? d.year : null,
        period: typeof d.period === 'string' && d.period.trim() ? d.period.trim() : null,
        diploma: typeof d.diploma === 'string' && d.diploma.trim() ? d.diploma.trim() : null,
        level: typeof d.level === 'string' && d.level.trim() ? d.level.trim() : null,
        domain: typeof d.domain === 'string' && d.domain.trim() ? d.domain.trim() : null,
        goal: typeof d.goal === 'string' && d.goal.trim() ? d.goal.trim() : null,
        standaloneQuery: d.standalone_query.trim(),
        needsClarification: Boolean(d.needs_clarification),
        clarificationQuestion: typeof d.clarification_question === 'string' && d.clarification_question.trim() ? d.clarification_question.trim() : null,
        confidence: typeof d.confidence === 'number' && Number.isFinite(d.confidence) ? d.confidence : 0,
      };
    } catch (error: unknown) {
      // NLU is an enhancement layer; deterministic routing stays available on timeout/outage.
      const reason = error instanceof Error ? error.message : 'unknown error';
      console.warn(`AiService.understandTurn fallback: ${reason}`);
      return null;
    }
  }

  async generateResponse(
    request: AiChatRequest,
  ): Promise<AiChatResponse> {

    let data: AiChatResponse;

    try {
      const result = await firstValueFrom(
        this.httpService.post<AiChatResponse>(
          `${this.aiServiceUrl}/api/v1/chat`,
          request,
          {
            timeout: this.timeoutMs,
          },
        ),
      );

      data = result.data;

    } catch (error: unknown) {

      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "ECONNABORTED"
      ) {
        throw new GatewayTimeoutException(
          "AI service response timed out.",
        );
      }

      if (
        typeof error === "object" &&
        error !== null &&
        "response" in error
      ) {
        throw new BadGatewayException(
          "AI service returned an error.",
        );
      }

      throw new ServiceUnavailableException(
        "Cannot connect to AI service.",
      );
    }

    if (
      !data ||
      typeof data.response !== "string" ||
      data.response.trim().length === 0
    ) {
      throw new BadGatewayException(
        "AI service returned an empty response.",
      );
    }

    if (
      typeof data.model !== "string" ||
      data.model.trim().length === 0
    ) {
      throw new BadGatewayException(
        "AI service returned an invalid model identifier.",
      );
    }

    if (!validChatEvidence(data, request.allow_general !== false)) {
      throw new BadGatewayException('AI service returned invalid evidence.');
    }
    return {
      response: data.response.trim(),
      model: data.model,
      status: data.status,
      answer_mode: data.answer_mode ?? "documentary",
      sources: data.sources ?? [],
    };
  }

  async processDocument(
    documentId: number,
    versionId: number,
    filename: string,
    fileBuffer: Buffer,
    mimetype: string,
  ): Promise<Record<string, unknown>> {
    const formData = new FormData();

    const fileBlob = new Blob(
      [new Uint8Array(fileBuffer)],
      { type: mimetype },
    );

    formData.append("file", fileBlob, filename);
    formData.append("document_id", String(documentId));
    formData.append("version_id", String(versionId));

    try {
      const result = await firstValueFrom(
        this.httpService.post<Record<string, unknown>>(
          `${this.aiServiceUrl}/api/v1/documents/process`,
          formData,
          {
            timeout: this.timeoutMs,
            maxBodyLength: Infinity,
            maxContentLength: Infinity,
          },
        ),
      );

      return result.data;

    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "ECONNABORTED"
      ) {
        throw new GatewayTimeoutException(
          "Document processing timed out.",
        );
      }

      if (
        typeof error === "object" &&
        error !== null &&
        "response" in error
      ) {
        throw new BadGatewayException(
          "AI service failed to process the document.",
        );
      }

      throw new ServiceUnavailableException(
        "Cannot connect to AI service for document processing.",
      );
    }
  }

}
