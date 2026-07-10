import { CAUTION_TEXT } from "../../../lib/scenarios.js";
import {
  buildPrompt,
  getScenario,
  normalizeDetails,
} from "../../../lib/message-generator.js";

const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";
const DEFAULT_MODEL = "gpt-5.4-nano";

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

  if (!process.env.OPENAI_API_KEY) {
    return Response.json(
      { error: "OpenAI API 키가 설정되어 있지 않습니다." },
      { status: 503 },
    );
  }

  try {
    const aiResult = await generateWithOpenAI({ payload, scenario });
    return Response.json(aiResult);
  } catch {
    return Response.json(
      { error: "OpenAI 응답을 생성하지 못했습니다." },
      { status: 502 },
    );
  }
}

async function generateWithOpenAI({ payload, scenario }) {
  const safeRecipient = payload.recipient?.trim() || "담당자";
  const safeTone = payload.tone?.trim() || "정중하게";
  const normalizedDetails = normalizeDetails(scenario, payload.details);
  const prompt = buildPrompt({
    scenario,
    recipient: safeRecipient,
    tone: safeTone,
    details: normalizedDetails,
  });

  const response = await fetch(OPENAI_RESPONSES_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
      input: [
        {
          role: "system",
          content:
            "You write natural Korean everyday request messages. Return only valid JSON.",
        },
        {
          role: "user",
          content: `${prompt}

Return JSON with this exact shape:
{
  "short": "바로 보내기 좋은 짧은 버전",
  "detailed": "조금 더 자세하고 정중한 버전"
}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI request failed: ${response.status}`);
  }

  const data = await response.json();
  const parsed = parseOpenAIMessage(data);

  if (!parsed.short || !parsed.detailed) {
    throw new Error("OpenAI response did not include both message versions");
  }

  return {
    source: "openai",
    scenario: {
      id: scenario.id,
      title: scenario.title,
      intent: scenario.intent,
    },
    tone: safeTone,
    recipient: safeRecipient,
    prompt,
    versions: [
      {
        id: "short",
        label: "짧은 버전",
        message: parsed.short,
      },
      {
        id: "detailed",
        label: "자세한 버전",
        message: parsed.detailed,
      },
    ],
    checklist: scenario.checklist,
    caution: CAUTION_TEXT,
  };
}

function parseOpenAIMessage(data) {
  const text = data?.output_text ?? findOutputText(data?.output);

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
