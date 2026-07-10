import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";

const ENV_KEYS = [
  "OPENAI_API_KEY",
  "OPENAI_MODEL",
  "GEMINI_API_KEY",
  "OPENROUTER_API_KEY",
  "LLM_FALLBACK_API_KEY",
  "LLM_FALLBACK_BASE_URL",
  "LLM_FALLBACK_MODEL",
  "LLM_FALLBACK_PROVIDER",
];

function snapshotEnv() {
  return Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
}

function restoreEnv(previous) {
  for (const key of ENV_KEYS) {
    if (previous[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = previous[key];
    }
  }
}

describe("generate route", () => {
  it("returns a configuration error when no LLM provider key is configured", async () => {
    const previousEnv = snapshotEnv();
    delete process.env.OPENAI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.LLM_FALLBACK_API_KEY;

    const { POST } = await import("../src/app/api/generate/route.js");
    const response = await POST(
      new Request("http://localhost/api/generate", {
        method: "POST",
        body: JSON.stringify({
          scenarioId: "hospital-reschedule",
          recipient: "병원",
          tone: "정중하게",
          details: {
            currentDate: "6월 20일 오전 10시",
            preferredDate: "6월 25일 오후",
            department: "내과",
            patientName: "김민수",
          },
        }),
      }),
    );
    const body = await response.json();

    assert.equal(response.status, 503);
    assert.equal(body.error, "LLM API 키가 설정되어 있지 않습니다.");

    restoreEnv(previousEnv);
  });

  it("returns 400 for unsupported scenarios", async () => {
    const { POST } = await import("../src/app/api/generate/route.js");
    const response = await POST(
      new Request("http://localhost/api/generate", {
        method: "POST",
        body: JSON.stringify({
          scenarioId: "not-supported",
          recipient: "기타",
          tone: "정중하게",
          details: {},
        }),
      }),
    );
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error, "지원하지 않는 상황입니다.");
  });

  it("rejects oversized input before calling an LLM provider", async () => {
    const previousEnv = snapshotEnv();
    process.env.OPENAI_API_KEY = "test-key";

    const fetchMock = mock.method(globalThis, "fetch", async () => {
      throw new Error("fetch should not be called for invalid input");
    });

    const { POST } = await import("../src/app/api/generate/route.js");
    const response = await POST(
      new Request("http://localhost/api/generate", {
        method: "POST",
        body: JSON.stringify({
          scenarioId: "rental-repair",
          recipient: "집주인",
          tone: "정중하게",
          details: {
            brokenPart: "주방".repeat(200),
            issueSince: "최근",
            requestedAction: "점검",
            availability: "주말",
          },
        }),
      }),
    );
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error, "입력값이 너무 깁니다.");
    assert.equal(fetchMock.mock.callCount(), 0);

    fetchMock.mock.restore();
    restoreEnv(previousEnv);
  });

  it("returns OpenAI output using the cheapest configured GPT model", async () => {
    const previousEnv = snapshotEnv();
    process.env.OPENAI_API_KEY = "test-key";
    delete process.env.OPENAI_MODEL;
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.LLM_FALLBACK_API_KEY;
    let capturedRequestBody;

    const fetchMock = mock.method(globalThis, "fetch", async (_url, options) => {
      capturedRequestBody = JSON.parse(options.body);
      return new Response(
        JSON.stringify({
          output_text: JSON.stringify({
            short: "짧은 AI 메시지",
            detailed: "자세한 AI 메시지",
          }),
        }),
        { status: 200 },
      );
    });

    const { POST } = await import("../src/app/api/generate/route.js");
    const response = await POST(
      new Request("http://localhost/api/generate", {
        method: "POST",
        body: JSON.stringify({
          scenarioId: "refund-request",
          recipient: "고객센터",
          tone: "단호하게",
          details: {
            itemName: "무선 이어폰",
            purchaseDate: "6월 10일",
            refundReason: "초기 불량",
            orderNumber: "ORD-123",
          },
        }),
      }),
    );
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.source, "openai");
    assert.equal(capturedRequestBody.model, "gpt-5.4-nano");
    assert.equal(body.versions[0].message, "짧은 AI 메시지");
    assert.equal(body.versions[1].message, "자세한 AI 메시지");
    assert.match(body.prompt, /무선 이어폰/);
    assert.ok(body.checklist.length >= 4);
    assert.equal(fetchMock.mock.callCount(), 1);

    fetchMock.mock.restore();
    restoreEnv(previousEnv);
  });

  it("falls back to Gemini when OpenAI returns 429", async () => {
    const previousEnv = snapshotEnv();
    process.env.OPENAI_API_KEY = "test-openai-key";
    process.env.GEMINI_API_KEY = "test-gemini-key";
    delete process.env.OPENAI_MODEL;
    delete process.env.LLM_FALLBACK_API_KEY;
    delete process.env.LLM_FALLBACK_BASE_URL;
    delete process.env.LLM_FALLBACK_MODEL;
    delete process.env.LLM_FALLBACK_PROVIDER;
    const requests = [];

    const fetchMock = mock.method(globalThis, "fetch", async (url, options) => {
      requests.push({
        url,
        headers: options.headers,
        body: JSON.parse(options.body),
      });

      if (requests.length === 1) {
        return new Response(JSON.stringify({ error: "insufficient_quota" }), {
          status: 429,
        });
      }

      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  short: "무료 대체 짧은 메시지",
                  detailed: "무료 대체 자세한 메시지",
                }),
              },
            },
          ],
        }),
        { status: 200 },
      );
    });

    const { POST } = await import("../src/app/api/generate/route.js");
    const response = await POST(
      new Request("http://localhost/api/generate", {
        method: "POST",
        body: JSON.stringify({
          scenarioId: "refund-request",
          recipient: "고객센터",
          tone: "단호하게",
          details: {
            itemName: "무선 이어폰",
            purchaseDate: "6월 10일",
            refundReason: "초기 불량",
            orderNumber: "ORD-123",
          },
        }),
      }),
    );
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.source, "gemini");
    assert.equal(body.versions[0].message, "무료 대체 짧은 메시지");
    assert.equal(body.versions[1].message, "무료 대체 자세한 메시지");
    assert.equal(fetchMock.mock.callCount(), 2);
    assert.equal(requests[0].url, "https://api.openai.com/v1/responses");
    assert.equal(
      requests[1].url,
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    );
    assert.equal(requests[1].body.model, "gemini-3.1-flash-lite");
    assert.equal(requests[1].headers.Authorization, "Bearer test-gemini-key");

    fetchMock.mock.restore();
    restoreEnv(previousEnv);
  });

  it("returns polished LLM output for generic recipients and particle mistakes", async () => {
    const previousEnv = snapshotEnv();
    process.env.OPENAI_API_KEY = "test-key";
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.LLM_FALLBACK_API_KEY;

    const fetchMock = mock.method(globalThis, "fetch", async () => {
      return new Response(
        JSON.stringify({
          output_text: JSON.stringify({
            short:
              "기타님, 주방 문제가 최근부터부터 계속되어 점검 또는 수리을 부탁드립니다.",
            detailed:
              "기타님, 거주 중인 집의 주방 관련해서 문의드립니다. 최근부터부터 문제가 확인되어 점검 또는 수리을 진행해주실 수 있을지 확인 부탁드립니다.",
          }),
        }),
        { status: 200 },
      );
    });

    const { POST } = await import("../src/app/api/generate/route.js");
    const response = await POST(
      new Request("http://localhost/api/generate", {
        method: "POST",
        body: JSON.stringify({
          scenarioId: "rental-repair",
          recipient: "기타",
          tone: "부드럽게",
          details: {
            brokenPart: "주방",
            issueSince: "최근부터",
            requestedAction: "점검 또는 수리",
            availability: "주말 저녁 10시",
          },
        }),
      }),
    );
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.recipient, "집주인");
    assert.equal(
      body.versions[0].message,
      "집주인님, 주방 문제가 최근부터 계속되어 점검 또는 수리를 부탁드립니다.",
    );
    assert.equal(
      body.versions[1].message,
      "집주인님, 거주 중인 집의 주방 관련해서 문의드립니다. 최근부터 문제가 확인되어 점검 또는 수리를 진행해주실 수 있을지 확인 부탁드립니다.",
    );

    fetchMock.mock.restore();
    restoreEnv(previousEnv);
  });

  it("returns an upstream error instead of fallback content for non-429 failures", async () => {
    const previousEnv = snapshotEnv();
    process.env.OPENAI_API_KEY = "test-key";
    process.env.GEMINI_API_KEY = "test-gemini-key";

    const fetchMock = mock.method(globalThis, "fetch", async () => {
      return new Response(JSON.stringify({ error: "upstream" }), {
        status: 500,
      });
    });

    const { POST } = await import("../src/app/api/generate/route.js");
    const response = await POST(
      new Request("http://localhost/api/generate", {
        method: "POST",
        body: JSON.stringify({
          scenarioId: "refund-request",
          recipient: "고객센터",
          tone: "단호하게",
          details: {
            itemName: "무선 이어폰",
            purchaseDate: "6월 10일",
            refundReason: "초기 불량",
            orderNumber: "ORD-123",
          },
        }),
      }),
    );
    const body = await response.json();

    assert.equal(response.status, 502);
    assert.equal(body.error, "AI 응답을 생성하지 못했습니다.");
    assert.equal(fetchMock.mock.callCount(), 1);

    fetchMock.mock.restore();
    restoreEnv(previousEnv);
  });

  it("rate limits repeated generation requests from one client", async () => {
    const previousEnv = snapshotEnv();
    process.env.OPENAI_API_KEY = "test-key";
    const clientIp = "198.51.100.77";

    const fetchMock = mock.method(globalThis, "fetch", async () => {
      return new Response(
        JSON.stringify({
          output_text: JSON.stringify({
            short: "짧은 메시지",
            detailed: "자세한 메시지",
          }),
        }),
        { status: 200 },
      );
    });

    const { POST } = await import("../src/app/api/generate/route.js");
    const requestBody = JSON.stringify({
      scenarioId: "refund-request",
      recipient: "고객센터",
      tone: "정중하게",
      details: {
        itemName: "무선 이어폰",
        purchaseDate: "6월 10일",
        refundReason: "초기 불량",
        orderNumber: "ORD-123",
      },
    });
    let lastResponse;

    for (let index = 0; index < 13; index += 1) {
      lastResponse = await POST(
        new Request("http://localhost/api/generate", {
          method: "POST",
          headers: {
            "x-forwarded-for": clientIp,
          },
          body: requestBody,
        }),
      );
    }

    const body = await lastResponse.json();

    assert.equal(lastResponse.status, 429);
    assert.equal(body.error, "요청이 너무 많습니다. 잠시 후 다시 시도해주세요.");
    assert.equal(fetchMock.mock.callCount(), 12);

    fetchMock.mock.restore();
    restoreEnv(previousEnv);
  });
});
