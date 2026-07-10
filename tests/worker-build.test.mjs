import assert from "node:assert/strict";
import test from "node:test";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);

async function render(request) {
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    request,
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("built worker serves the main page", async () => {
  const response = await render(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
  );

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>생활대신말해줌<\/title>/i);
  assert.match(html, /생활 문장 도우미/);
});

test("built worker reports missing LLM configuration", async () => {
  const previousKey = process.env.OPENAI_API_KEY;
  const previousGeminiKey = process.env.GEMINI_API_KEY;
  const previousOpenRouterKey = process.env.OPENROUTER_API_KEY;
  const previousFallbackKey = process.env.LLM_FALLBACK_API_KEY;
  delete process.env.OPENAI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.LLM_FALLBACK_API_KEY;

  const response = await render(
    new Request("http://localhost/api/generate", {
      method: "POST",
      body: JSON.stringify({
        scenarioId: "annual-leave",
        recipient: "회사 상사",
        tone: "정중하게",
        details: {
          leaveDate: "7월 15일 하루",
          reason: "개인 일정",
          handoff: "전날까지 주요 업무 공유 예정",
          urgentContact: "급한 건은 메신저 확인 가능",
        },
      }),
    }),
  );
  const body = await response.json();

  assert.equal(response.status, 503);
  assert.equal(body.error, "LLM API 키가 설정되어 있지 않습니다.");

  if (previousKey) {
    process.env.OPENAI_API_KEY = previousKey;
  }
  if (previousGeminiKey) {
    process.env.GEMINI_API_KEY = previousGeminiKey;
  }
  if (previousOpenRouterKey) {
    process.env.OPENROUTER_API_KEY = previousOpenRouterKey;
  }
  if (previousFallbackKey) {
    process.env.LLM_FALLBACK_API_KEY = previousFallbackKey;
  }
});
