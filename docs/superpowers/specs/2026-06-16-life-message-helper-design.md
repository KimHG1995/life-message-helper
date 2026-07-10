# Life Message Helper Design

## Goal

Build a Sites-ready Next.js web app for "생활대신말해줌" that helps users generate polite Korean messages for everyday requests, complaints, inquiries, and schedule changes. The app must remain useful without an API key by falling back to deterministic mock generation.

## Recommended Approach

Use a standalone `life-message-helper` project with Next.js App Router. Keep the app source ASCII-friendly while Korean service text lives in UI/data files. Use a server route for generation so `OPENAI_API_KEY` is never exposed to the browser. If the key is missing, return mock messages from the same route.

## Alternatives Considered

1. Static-only client app: simplest to host, but it cannot safely use an AI API key.
2. Full database-backed app: easier to add history later, but MVP explicitly excludes persistence.
3. Next.js app with server route: best fit because it supports secure API calls, mock fallback, and a clear path to Sites saved versions.

## Architecture

`src/lib/scenarios.js` owns scenario metadata, detail-field definitions, checklists, and default values. `src/lib/message-generator.js` owns deterministic prompt shaping and mock message generation. `src/app/api/generate/route.js` validates POST bodies, calls OpenAI via server-side `fetch` when configured, and falls back to mock generation. `src/app/page.jsx` provides a mobile-first single-page flow with situation, recipient, tone, details, result, checklist, copy, and regenerate controls.

## Data Flow

The browser submits selected `scenarioId`, `recipient`, `tone`, and `details` to `/api/generate`. The route checks server environment variables only. The response contains two message versions, checklist items, caution text, and a `source` marker of `openai` or `mock`. The app stores no generated history.

## Error Handling

Invalid or missing scenario IDs return HTTP 400. OpenAI request failures are caught and return mock output with no secret leakage. Empty detail fields are normalized with scenario-specific defaults.

## Access And Sites

The project includes `.openai/hosting.json` as a Sites starter marker without committed secrets. Initial Sites access should be owner/admin only (`admins_only`). Because the Sites plugin is not callable in this session, the local project will be prepared and build-verified, but production deployment will not be attempted.

## Testing

Use Node's built-in test runner for the pure message-generation module. Use `next build` for framework and production-build verification.

## Expansion Points

Recent generation history, favorites, and saved templates can be added later behind a repository/storage interface without changing the generator route contract. Additional scenarios can be added by extending `src/lib/scenarios.js`.
