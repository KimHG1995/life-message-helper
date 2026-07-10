import { SCENARIOS } from "./scenarios.js";

const TONE_GUIDES = {
  정중하게: "예의를 갖추되 요청 사항은 분명히 전달하는 표현",
  단호하게: "불필요한 완곡어를 줄이고 원하는 조치를 명확히 말하는 표현",
  부드럽게: "상대가 부담을 덜 느끼도록 완만하게 시작하는 표현",
  "짧고 간결하게": "핵심 정보와 요청만 남기는 짧은 표현",
  "조금 더 공식적으로": "업무 메일이나 기관 문의에 어울리는 격식 있는 표현",
  "부담스럽지 않게": "상대가 쉽게 답할 수 있도록 선택지를 열어두는 표현",
};

const GENERIC_RECIPIENTS = new Set(["", "기타", "직접 입력", "상대", "담당자"]);

export function getScenario(scenarioId) {
  return SCENARIOS.find((scenario) => scenario.id === scenarioId);
}

export function normalizeRecipient(scenario, recipient) {
  const trimmedRecipient = typeof recipient === "string" ? recipient.trim() : "";

  if (!trimmedRecipient || GENERIC_RECIPIENTS.has(trimmedRecipient)) {
    return scenario?.defaultRecipient ?? "담당자";
  }

  return trimmedRecipient;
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
    `작성 기준: ${scenario.writingGuide}`,
    `상대: ${recipient}`,
    `톤: ${tone} (${TONE_GUIDES[tone] ?? "정중하고 자연스러운 표현"})`,
    "필수 결과: 짧은 버전 1개, 자세한 버전 1개",
    "문장 규칙: 입력값을 그대로 붙여 어색한 조사를 만들지 말고, 한국어 조사를 자연스럽게 고쳐 쓴다.",
    "금지 표현 예시: 기타님, 최근부터부터, 수리을, 문장이 중간에 끊긴 미완성 답변.",
    "주의: 공격적 표현, 법률 자문처럼 보이는 단정, 과장된 압박 표현은 피한다.",
    "세부 정보:",
    detailLines,
  ].join("\n");
}

export function polishKoreanMessage(message, replacements = {}) {
  let polished = String(message ?? "").trim();

  for (const [from, to] of Object.entries(replacements)) {
    if (!from || !to || from === to) {
      continue;
    }

    polished = polished
      .replaceAll(`${from}님`, `${to}님`)
      .replaceAll(`${from} 님`, `${to}님`);
  }

  return [
    [/부터부터/g, "부터"],
    [/까지까지/g, "까지"],
    [/부터부터는/g, "부터는"],
    [/이후부터/g, "이후"],
  ].reduce(
    (current, [pattern, replacement]) =>
      fixJosa(current.replace(pattern, replacement)),
    polished,
  );
}

function fixJosa(text) {
  return text
    .replace(/([가-힣A-Za-z0-9]+)(을|를)(?=[\s.,!?]|$)/g, (_match, word) =>
      `${word}${hasFinalConsonant(word) ? "을" : "를"}`,
    )
    .replace(/([가-힣A-Za-z0-9]+)(은|는)(?=[\s.,!?]|$)/g, (_match, word) =>
      `${word}${hasFinalConsonant(word) ? "은" : "는"}`,
    )
    .replace(/([가-힣A-Za-z0-9]+)(이|가)(?=[\s.,!?]|$)/g, (_match, word) =>
      `${word}${hasFinalConsonant(word) ? "이" : "가"}`,
    );
}

function hasFinalConsonant(word) {
  const hangul = [...word].reverse().find((char) => {
    const code = char.charCodeAt(0);
    return code >= 0xac00 && code <= 0xd7a3;
  });

  if (!hangul) {
    return true;
  }

  return (hangul.charCodeAt(0) - 0xac00) % 28 !== 0;
}
