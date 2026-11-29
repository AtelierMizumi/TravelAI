import { apiBaseUrl, notifySessionExpired, operationKey, sessionToken } from "./api";
import { operationAttempt, type OperationAttempt } from "./attempt";
import { appendImagePart } from "./recognitionForm";

export interface RecognitionResult {
  success: boolean;
  landmarkCode?: string | null;
  province?: string | null;
  confidence?: number | null;
  displayName: string;
  name: string | null;
  recognitionStatus: "identified" | "predicted" | "unknown";
  description: string;
  reason: string;
  engine: string;
  labels: string[];
  objects: string[];
  objectBounds?: {
    name: string;
    score: number;
    vertices: { x: number; y: number }[];
  }[];
  knowledgeUrl?: string;
  knowledgeSource?: string;
  coordinates?: { latitude: number; longitude: number };
  ocrText?: string;
  catalogCandidates?: { code: string; name: string; province: string; score: number }[];
}

// Read-only encyclopedia metadata; recognition uploads always use the backend.
export function recognitionApiUrl() {
  return `${apiBaseUrl().replace(/\/api$/, "")}/ai`;
}

export async function recognizeImage(
  uri: string,
  signal: AbortSignal,
  key = operationKey(),
): Promise<RecognitionResult> {
  const token = sessionToken();
  if (!token) throw new Error("Vui lòng đăng nhập để nhận diện ảnh theo hạn mức AI của bạn.");
  const body = new FormData();
  await appendImagePart(body, uri, signal);
  body.append("consent", "true");
  const response = await fetch(`${apiBaseUrl()}/vision/recognize`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": key },
    body,
    signal,
  });
  if (response.status === 401) notifySessionExpired();
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      data?.detail || `AI Service trả lỗi HTTP ${response.status}.`,
    );
  if (
    !data ||
    typeof data.success !== "boolean" ||
    typeof data.description !== "string"
  ) {
    throw new Error("AI Service trả kết quả không hợp lệ.");
  }
  return data;
}

/** Keep an unknown upload outcome retryable without a second provider dispatch. */
export function createRecognitionSession() {
  let attempt: OperationAttempt | null = null;
  return {
    reset() { attempt = null; },
    async recognize(uri: string, signal: AbortSignal) {
      attempt = operationAttempt(attempt, { uri }, operationKey);
      const result = await recognizeImage(uri, signal, attempt.key);
      attempt = null;
      return result;
    },
  };
}
