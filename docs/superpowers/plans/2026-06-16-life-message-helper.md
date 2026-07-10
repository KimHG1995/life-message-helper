# Life Message Helper Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Sites-ready Next.js MVP for "생활대신말해줌" with secure server-side OpenAI generation, optional OpenAI-compatible fallback for OpenAI 429 responses, and explicit failure handling.

**Architecture:** A standalone Next.js App Router project. Scenario metadata and prompt generation are pure modules, the API route uses OpenAI server-side as primary and can fall back to Gemini/OpenRouter/OpenAI-compatible providers on OpenAI 429, and the client page implements the mobile-first flow without persistent storage.

**Tech Stack:** Next.js 16, React 19, Node built-in test runner, global CSS, server-side `fetch` for OpenAI Responses API and OpenAI-compatible chat completions fallback, vinext, Sites Cloudflare Worker build.

---

### Task 1: Project Shell

**Files:**
- Create: `package.json`
- Create: `next.config.mjs`
- Create: `tsconfig.json`
- Create: `jsconfig.json`
- Create: `.gitignore`
- Create: `.env.example`
- Create: `.openai/hosting.json`

- [x] Create a standalone Next.js package with build, dev, lint, and test scripts.
- [x] Add environment-variable examples for `OPENAI_API_KEY`, `OPENAI_MODEL`, and optional fallback provider keys.
- [x] Add a Sites starter metadata file without secrets.

### Task 2: Message Core

**Files:**
- Create: `tests/message-generator.test.mjs`
- Create: `src/lib/scenarios.js`
- Create: `src/lib/message-generator.js`

- [x] Write failing tests for two message versions, default detail fallback, checklist lookup, and caution text.
- [x] Implement scenario metadata and prompt generation.
- [x] Verify tests pass.

### Task 3: Server Route

**Files:**
- Create: `src/app/api/generate/route.js`

- [x] Implement POST parsing with `request.json()`.
- [x] Read `OPENAI_API_KEY` only on the server.
- [x] Use OpenAI when configured.
- [x] Fall back to a configured OpenAI-compatible provider only when OpenAI returns 429.
- [x] Return explicit errors when configuration is missing or upstream generation fails.

### Task 4: UI

**Files:**
- Create: `src/app/layout.jsx`
- Create: `src/app/page.jsx`
- Create: `src/app/globals.css`

- [x] Build the main screen, generation form, result boxes, copy controls, checklist, and caution panel.
- [x] Keep the layout mobile-first and card-based.
- [x] Avoid persistence and client-side secrets.

### Task 5: Verification And Saved-Version Readiness

**Files:**
- Create: `README.md`

- [x] Document source structure, generation logic, environment variables, Sites saved-version handoff, and expansion points.
- [x] Run `pnpm test`.
- [x] Run `pnpm lint`.
- [x] Run `pnpm build`.
- [x] Run `pnpm test:worker`.
- [x] Do not deploy to production.
