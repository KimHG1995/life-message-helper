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

test("built worker serves the generation API with mock fallback", async () => {
  const previousKey = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;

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

  assert.equal(response.status, 200);
  assert.equal(body.source, "mock");
  assert.match(body.versions[0].message, /7월 15일 하루/);

  if (previousKey) {
    process.env.OPENAI_API_KEY = previousKey;
  }
});
