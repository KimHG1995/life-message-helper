import { SCENARIOS } from "./scenarios.js";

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
