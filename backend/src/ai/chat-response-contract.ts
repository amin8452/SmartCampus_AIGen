import type { AiChatResponse } from './ai.service.js';

/** Documentary responses still require validated evidence. Only labelled,
 * deliberately source-free general answers are accepted without citations. */
export function validChatEvidence(data: AiChatResponse, allowGeneral = true): boolean {
  const general = data.answer_mode === 'general';
  // Only the explicitly labelled, read-only general path may return an answer
  // without citations. Legacy/documentary answers still require evidence.
  return !((data.answer_mode !== undefined && !['general','documentary'].includes(data.answer_mode)) ||
      (general && (!allowGeneral || data.status !== 'answered' ||
        data.sources?.length !== 0)) ||
      !['answered','insufficient_evidence'].includes(data.status) ||
      !Array.isArray(data.sources) || data.sources.length > 5 ||
      data.sources.some(s => !s || !Number.isSafeInteger(s.document_id) || s.document_id < 1 ||
        !Number.isSafeInteger(s.version_id) || s.version_id < 1 ||
        !Number.isSafeInteger(s.document_version) || s.document_version < 1 ||
        !Number.isSafeInteger(s.chunk_index) || s.chunk_index < 0 ||
        typeof s.title !== 'string' || typeof s.excerpt !== 'string' ||
        (s.establishment !== null && typeof s.establishment !== 'string') ||
        (s.page !== null && (!Number.isSafeInteger(s.page) || s.page < 1)) ||
        !Number.isFinite(s.score) || s.score < -1 || s.score > 1) ||
      (data.status === 'answered' && data.sources.length === 0 && !general));
}
