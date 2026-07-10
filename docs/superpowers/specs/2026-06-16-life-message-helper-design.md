# Life Message Helper Design

## Goal

Build a Sites-ready Next.js web app for "생활대신말해줌" that helps users generate polite Korean messages for everyday requests, complaints, inquiries, and schedule changes. The app must use the OpenAI API as the primary generator, optionally fall back to a configured OpenAI-compatible LLM when OpenAI returns 429, and report configuration or upstream failures clearly instead of returning placeholder content.

## Recommended Approach

Use a standalone `life-message-helper` project with Next.js App Router. Keep the app source ASCII-friendly while Korean service text lives in UI/data files. Use a server route for generation so `OPENAI_API_KEY` and fallback provider keys are never exposed to the browser. If no provider key is configured, return a configuration error from the route.

## Alternatives Considered

1. Static-only client app: simplest to host, but it cannot safely use an AI API key.
2. Full database-backed app: easier to add history later, but MVP explicitly excludes persistence.
3. Next.js app with server route: best fit because it supports secure API calls, explicit failure handling, and a clear path to Sites saved versions.

## Architecture

`src/lib/scenarios.js` owns scenario metadata, detail-field definitions, checklists, and default values. `src/lib/message-generator.js` owns deterministic prompt shaping. `src/app/api/generate/route.js` validates POST bodies, calls OpenAI via server-side `fetch` when configured, falls back once to an OpenAI-compatible provider on OpenAI 429 when configured, and returns explicit errors when generation cannot run. `src/app/page.jsx` provides a mobile-first single-page flow with situation, recipient, tone, details, result, checklist, copy, and regenerate controls.

## Data Flow

The browser submits selected `scenarioId`, `recipient`, `tone`, and `details` to `/api/generate`. The route checks server environment variables only. A successful response contains two message versions, checklist items, caution text, and a `source` marker such as `openai`, `gemini`, or `openrouter`. The app stores no generated history.

## Error Handling

Invalid or missing scenario IDs return HTTP 400. Missing LLM API configuration returns HTTP 503. OpenAI 429 can use a configured fallback provider; other upstream failures return HTTP 502 with no secret leakage. Empty detail fields are normalized with scenario-specific defaults.

## Access And Sites

The project includes `.openai/hosting.json` as a Sites starter marker without committed secrets. Sites access should remain owner/admin only unless the user explicitly asks to change it. Saved versions can be created after validation; production deployment is separate and should only happen when explicitly requested.

## Testing

Use Node's built-in test runner for the pure message-generation module and route behavior. Use `pnpm build` plus the Worker smoke test for framework and production-build verification.

## Expansion Points

Recent generation history, favorites, and saved templates can be added later behind a repository/storage interface without changing the generator route contract. Additional scenarios can be added by extending `src/lib/scenarios.js`.
