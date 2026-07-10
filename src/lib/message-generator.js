import { CAUTION_TEXT, SCENARIOS } from "./scenarios.js";

const TONE_GUIDES = {
  정중하게: "예의를 갖추되 요청 사항은 분명히 전달하는 표현",
  단호하게: "불필요한 완곡어를 줄이고 원하는 조치를 명확히 말하는 표현",
  부드럽게: "상대가 부담을 덜 느끼도록 완만하게 시작하는 표현",
  "짧고 간결하게": "핵심 정보와 요청만 남기는 짧은 표현",
  "조금 더 공식적으로": "업무 메일이나 기관 문의에 어울리는 격식 있는 표현",
  "부담스럽지 않게": "상대가 쉽게 답할 수 있도록 선택지를 열어두는 표현",
};

export function getScenario(scenarioId) {
  return SCENARIOS.find((scenario) => scenario.id === scenarioId);
}

export function normalizeDetails(scenario, details = {}) {
  return Object.fromEntries(
    scenario.fields.map((field) => {
      const rawValue = details[field.name];
      const value =
        typeof rawValue === "string" && rawValue.trim().length > 0
          ? rawValue.trim()
          : field.fallback;

      return [field.name, value];
    }),
  );
}

export function interpolate(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
}

export function buildPrompt({ scenario, recipient, tone, details }) {
  const normalizedDetails = normalizeDetails(scenario, details);
  const detailLines = scenario.fields
    .map((field) => `- ${field.label}: ${normalizedDetails[field.name]}`)
    .join("\n");

  return [
    "한국어로 일상 상황에서 상대방에게 보낼 메시지를 작성한다.",
    `상황: ${scenario.title}`,
    `상대: ${recipient}`,
    `톤: ${tone} (${TONE_GUIDES[tone] ?? "정중하고 자연스러운 표현"})`,
    "필수 결과: 짧은 버전 1개, 자세한 버전 1개",
    "주의: 공격적 표현, 법률 자문처럼 보이는 단정, 과장된 압박 표현은 피한다.",
    "세부 정보:",
    detailLines,
  ].join("\n");
}

export function generateMockMessages({ scenarioId, recipient, tone, details }) {
  const scenario = getScenario(scenarioId);

  if (!scenario) {
    throw new Error(`Unsupported scenario: ${scenarioId}`);
  }

  const safeRecipient = recipient?.trim() || "담당자";
  const safeTone = tone?.trim() || "정중하게";
  const normalizedDetails = normalizeDetails(scenario, details);
  const values = {
    ...normalizedDetails,
    recipient: safeRecipient,
  };

  const shortMessage = applyTone(
    interpolate(scenario.templates.short, values),
    safeTone,
    "short",
  );
  const detailedMessage = applyTone(
    interpolate(scenario.templates.detailed, values),
    safeTone,
    "detailed",
  );

  return {
    source: "mock",
    scenario: {
      id: scenario.id,
      title: scenario.title,
      intent: scenario.intent,
    },
    tone: safeTone,
    recipient: safeRecipient,
    prompt: buildPrompt({
      scenario,
      recipient: safeRecipient,
      tone: safeTone,
      details: normalizedDetails,
    }),
    versions: [
      {
        id: "short",
        label: "짧은 버전",
        message: shortMessage,
      },
      {
        id: "detailed",
        label: "자세한 버전",
        message: detailedMessage,
      },
    ],
    checklist: scenario.checklist,
    caution: CAUTION_TEXT,
  };
}

function applyTone(message, tone, length) {
  if (tone === "단호하게") {
    return message
      .replaceAll("부탁드립니다", "요청드립니다")
      .replaceAll("감사하겠습니다", "확인 부탁드립니다");
  }

  if (tone === "부드럽게") {
    return length === "short"
      ? `번거로우시겠지만 ${message}`
      : `${message} 바쁘시겠지만 편하실 때 확인해주시면 감사하겠습니다.`;
  }

  if (tone === "짧고 간결하게") {
    return message
      .replaceAll("확인 후 가능한 일정 알려주시면 감사하겠습니다.", "확인 부탁드립니다.")
      .replaceAll("가능하시다면 ", "")
      .replaceAll("가능하다면 ", "");
  }

  if (tone === "조금 더 공식적으로") {
    return `${message} 관련 절차에 따라 검토 후 회신 부탁드립니다.`;
  }

  if (tone === "부담스럽지 않게") {
    return `${message} 어려우시면 가능한 범위나 대안도 편하게 알려주세요.`;
  }

  return message;
}
