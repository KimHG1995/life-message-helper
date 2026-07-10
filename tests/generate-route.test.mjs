import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";

describe("generate route", () => {
  it("returns mock generation when OPENAI_API_KEY is missing", async () => {
    const previousKey = process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_API_KEY;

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

    assert.equal(response.status, 200);
    assert.equal(body.source, "mock");
    assert.match(body.versions[0].message, /김민수/);

    if (previousKey) {
      process.env.OPENAI_API_KEY = previousKey;
    }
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

  it("falls back to mock output when OpenAI returns an upstream error", async () => {
    const previousKey = process.env.OPENAI_API_KEY;
    process.env.OPENAI_API_KEY = "test-key";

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

    assert.equal(response.status, 200);
    assert.equal(body.source, "mock");
    assert.equal(fetchMock.mock.callCount(), 1);

    fetchMock.mock.restore();
    if (previousKey) {
      process.env.OPENAI_API_KEY = previousKey;
    } else {
      delete process.env.OPENAI_API_KEY;
    }
  });
});
