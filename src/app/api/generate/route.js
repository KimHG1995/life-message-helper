import { CAUTION_TEXT } from "../../../lib/scenarios.js";
import {
  buildPrompt,
  getScenario,
  normalizeDetails,
  normalizeRecipient,
  polishKoreanMessage,
} from "../../../lib/message-generator.js";

const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";
const DEFAULT_MODEL = "gpt-5.4-nano";
const GEMINI_OPENAI_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/openai";
const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const DEFAULT_GEMINI_FALLBACK_MODEL = "gemini-3.1-flash-lite";
const DEFAULT_OPENROUTER_FALLBACK_MODEL = "openrouter/free";
const FALLBACK_OPENAI_STATUSES = new Set([429]);
const MAX_RECIPIENT_LENGTH = 80;
const MAX_TONE_LENGTH = 40;
const MAX_DETAIL_LENGTH = 180;
const MAX_TOTAL_DETAIL_LENGTH = 720;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 12;
const rateLimitBuckets = new Map();
const SYSTEM_PROMPT =
  "You write natural Korean everyday request messages. Return only valid JSON.";
const JSON_RESPONSE_INSTRUCTION = `Return JSON with this exact shape:
{
  "short": "바로 보내기 좋은 짧은 버전",
  "detailed": "조금 더 자세하고 정중한 버전"
}`;

export async function POST(request) {
  let payload;

  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "요청 형식이 올바르지 않습니다." }, { status: 400 });
  }

  const scenario = getScenario(payload?.scenarioId);

  if (!scenario) {
    return Response.json({ error: "지원하지 않는 상황입니다." }, { status: 400 });
  }

  if (!isPayloadSizeAllowed(payload, scenario)) {
    return Response.json({ error: "입력값이 너무 깁니다." }, { status: 400 });
  }

  const primaryProvider = getPrimaryProvider();
  const fallbackProvider = getFallbackProvider();

  if (!primaryProvider && !fallbackProvider) {
    return Response.json(
      { error: "LLM API 키가 설정되어 있지 않습니다." },
      { status: 503 },
    );
  }

  const rateLimitResult = checkRateLimit(request);

  if (!rateLimitResult.allowed) {
    return Response.json(
      { error: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimitResult.retryAfterSeconds),
        },
      },
    );
  }

  try {
    const context = createGenerationContext({ payload, scenario });

    if (primaryProvider) {
      try {
        return Response.json(await generateWithOpenAI({ context, primaryProvider }));
      } catch (error) {
        if (!shouldUseFallback(error) || !fallbackProvider) {
          throw error;
        }
      }
    }

    return Response.json(
      await generateWithOpenAICompatibleFallback({ context, fallbackProvider }),
    );
  } catch {
    return Response.json(
      { error: "AI 응답을 생성하지 못했습니다." },
      { status: 502 },
    );
  }
}

function isPayloadSizeAllowed(payload, scenario) {
  const recipientLength = getTextLength(payload?.recipient);
  const toneLength = getTextLength(payload?.tone);
  const detailValues = scenario.fields.map((field) => payload?.details?.[field.name]);
  const hasLongDetail = detailValues.some(
    (value) => getTextLength(value) > MAX_DETAIL_LENGTH,
  );
  const totalDetailLength = detailValues.reduce(
    (total, value) => total + getTextLength(value),
    0,
  );

  return (
    recipientLength <= MAX_RECIPIENT_LENGTH &&
    toneLength <= MAX_TONE_LENGTH &&
    !hasLongDetail &&
    totalDetailLength <= MAX_TOTAL_DETAIL_LENGTH
  );
}

function getTextLength(value) {
  return typeof value === "string" ? value.trim().length : 0;
}

function checkRateLimit(request) {
  const now = Date.now();
  const clientId = getClientId(request);
  const bucket = rateLimitBuckets.get(clientId);

  if (!bucket || now >= bucket.resetAt) {
    rateLimitBuckets.set(clientId, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });

    pruneExpiredRateLimitBuckets(now);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (bucket.count >= RATE_LIMIT_MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

function getClientId(request) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (
    request.headers.get("cf-connecting-ip")?.trim() ||
    forwardedFor ||
    request.headers.get("x-real-ip")?.trim() ||
    "anonymous"
  );
}

function pruneExpiredRateLimitBuckets(now) {
  if (rateLimitBuckets.size < 500) {
    return;
  }

  for (const [clientId, bucket] of rateLimitBuckets) {
    if (now >= bucket.resetAt) {
      rateLimitBuckets.delete(clientId);
    }
  }
}

function getPrimaryProvider() {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  return {
    source: "openai",
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
  };
}

function getFallbackProvider() {
  if (process.env.LLM_FALLBACK_API_KEY) {
    return {
      source: process.env.LLM_FALLBACK_PROVIDER?.trim() || "fallback",
      apiKey: process.env.LLM_FALLBACK_API_KEY,
      baseUrl: process.env.LLM_FALLBACK_BASE_URL || GEMINI_OPENAI_BASE_URL,
      model: process.env.LLM_FALLBACK_MODEL || DEFAULT_GEMINI_FALLBACK_MODEL,
    };
  }

  if (process.env.GEMINI_API_KEY) {
    return {
      source: "gemini",
      apiKey: process.env.GEMINI_API_KEY,
      baseUrl: process.env.LLM_FALLBACK_BASE_URL || GEMINI_OPENAI_BASE_URL,
      model: process.env.LLM_FALLBACK_MODEL || DEFAULT_GEMINI_FALLBACK_MODEL,
    };
  }

  if (process.env.OPENROUTER_API_KEY) {
    return {
      source: "openrouter",
      apiKey: process.env.OPENROUTER_API_KEY,
      baseUrl: process.env.LLM_FALLBACK_BASE_URL || OPENROUTER_BASE_URL,
      model: process.env.LLM_FALLBACK_MODEL || DEFAULT_OPENROUTER_FALLBACK_MODEL,
    };
  }

  return null;
}

function createGenerationContext({ payload, scenario }) {
  const originalRecipient =
    typeof payload.recipient === "string" ? payload.recipient.trim() : "";
  const safeRecipient = normalizeRecipient(scenario, originalRecipient);
  const safeTone = payload.tone?.trim() || "정중하게";
  const normalizedDetails = normalizeDetails(scenario, payload.details);
  const prompt = buildPrompt({
    scenario,
    recipient: safeRecipient,
    tone: safeTone,
    details: normalizedDetails,
  });

  return {
    scenario,
    originalRecipient,
    recipient: safeRecipient,
    tone: safeTone,
    prompt,
  };
}

async function generateWithOpenAI({ context, primaryProvider }) {
  const response = await fetch(OPENAI_RESPONSES_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${primaryProvider.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: primaryProvider.model,
      max_output_tokens: 420,
      input: [
        {
          role: "system",
          content: SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: `${context.prompt}\n\n${JSON_RESPONSE_INSTRUCTION}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new ProviderError("openai", response.status);
  }

  const data = await response.json();
  const parsed = parseOpenAIMessage(data);

  if (!parsed.short || !parsed.detailed) {
    throw new Error("OpenAI response did not include both message versions");
  }

  return formatGenerationResult({
    context,
    source: primaryProvider.source,
    parsed,
  });
}

async function generateWithOpenAICompatibleFallback({ context, fallbackProvider }) {
  const response = await fetch(
    `${fallbackProvider.baseUrl.replace(/\/+$/, "")}/chat/completions`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${fallbackProvider.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: fallbackProvider.model,
        max_tokens: 420,
        messages: [
          {
            role: "system",
            content: SYSTEM_PROMPT,
          },
          {
            role: "user",
            content: `${context.prompt}\n\n${JSON_RESPONSE_INSTRUCTION}`,
          },
        ],
      }),
    },
  );

  if (!response.ok) {
    throw new ProviderError(fallbackProvider.source, response.status);
  }

  const data = await response.json();
  const parsed = parseOpenAICompatibleMessage(data);

  if (!parsed.short || !parsed.detailed) {
    throw new Error("Fallback response did not include both message versions");
  }

  return formatGenerationResult({
    context,
    source: fallbackProvider.source,
    parsed,
  });
}

function shouldUseFallback(error) {
  return (
    error instanceof ProviderError &&
    error.source === "openai" &&
    FALLBACK_OPENAI_STATUSES.has(error.status)
  );
}

class ProviderError extends Error {
  constructor(source, status) {
    super(`${source} request failed: ${status}`);
    this.source = source;
    this.status = status;
  }
}

function formatGenerationResult({ context, source, parsed }) {
  const { scenario } = context;
  const recipientReplacements =
    context.originalRecipient && context.originalRecipient !== context.recipient
      ? { [context.originalRecipient]: context.recipient }
      : {};

  return {
    source,
    scenario: {
      id: scenario.id,
      title: scenario.title,
      intent: scenario.intent,
    },
    tone: context.tone,
    recipient: context.recipient,
    prompt: context.prompt,
    versions: [
      {
        id: "short",
        label: "짧은 버전",
        message: polishKoreanMessage(parsed.short, recipientReplacements),
      },
      {
        id: "detailed",
        label: "자세한 버전",
        message: polishKoreanMessage(parsed.detailed, recipientReplacements),
      },
    ],
    checklist: scenario.checklist,
    caution: CAUTION_TEXT,
  };
}

function parseOpenAIMessage(data) {
  const text = data?.output_text ?? findOutputText(data?.output);

  return parseMessageText(text);
}

function parseOpenAICompatibleMessage(data) {
  const text =
    data?.choices?.[0]?.message?.content ??
    data?.choices?.[0]?.delta?.content ??
    data?.output_text;

  return parseMessageText(text);
}

function parseMessageText(text) {
  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    return jsonMatch ? JSON.parse(jsonMatch[0]) : {};
  }
}

function findOutputText(output) {
  if (!Array.isArray(output)) {
    return "";
  }

  return output
    .flatMap((item) => item?.content ?? [])
    .filter((content) => content?.type === "output_text" || content?.type === "text")
    .map((content) => content.text)
    .filter(Boolean)
    .join("\n")
    .trim();
}
