# 생활대신말해줌

말하기 어려운 일상 요청, 문의, 민원 상황을 정중하고 자연스러운 메시지로 정리해주는 Next.js 웹앱입니다. 현재 입력한 상황과 상대, 세부 정보를 기반으로 바로 보낼 수 있는 문장을 생성합니다.

## Live URL

Production은 Sites로 배포합니다. 공개 README에는 계정 또는 workspace slug가 포함된 기본 Sites URL을 노출하지 않고, 실제 서비스 공유용 URL은 소유한 custom domain을 연결한 뒤 기재합니다.

예시:

```text
https://message.example.com
```

custom domain을 연결하면 DNS 검증 레코드와 라우팅 레코드를 Sites에서 발급받아 도메인 관리 화면에 설정합니다. 기본 Sites URL은 배포 확인용으로만 사용합니다.

## Run

```bash
pnpm install
pnpm dev
```

```bash
pnpm test
pnpm lint
pnpm build
pnpm test:worker
```

## Environment

```bash
OPENAI_API_KEY=
OPENAI_MODEL=gpt-5.4-nano
GEMINI_API_KEY=
LLM_FALLBACK_MODEL=gemini-3.1-flash-lite
```

`OPENAI_API_KEY`와 fallback provider key는 서버 라우트에서만 읽습니다. 실제 secret은 `.env.local` 또는 Sites의 hosted environment values에만 설정하고 저장소에는 커밋하지 않습니다.

기본 모델은 `gpt-5.4-nano`입니다. 현재 배포 환경에서는 비용을 낮추기 위해 nano 계열 GPT 텍스트 모델을 기본값으로 둡니다.

OpenAI가 quota 또는 rate-limit 계열 429를 반환하면 fallback provider가 설정되어 있을 때만 두 번째 LLM 호출을 시도합니다. 기본 fallback은 Google Gemini의 OpenAI-compatible endpoint이며, 기본 모델은 Google 공식 가격표에서 free tier 입력/출력이 제공되는 `gemini-3.1-flash-lite`입니다. Gemini key는 Google AI Studio에서 직접 발급해야 하며, 이 저장소에는 값을 두지 않습니다.

Generic OpenAI-compatible fallback을 쓰려면 아래 변수를 추가로 설정합니다.

```bash
LLM_FALLBACK_API_KEY=
LLM_FALLBACK_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
LLM_FALLBACK_PROVIDER=gemini
```

`OPENROUTER_API_KEY`만 설정하면 OpenRouter의 `openrouter/free` router를 fallback으로 사용할 수 있습니다. OpenRouter free model은 공식 FAQ 기준으로 낮은 rate limit이 있어 production의 주 provider로는 적합하지 않고, 429 완충용으로만 보는 편이 안전합니다.

참고:

- Google Gemini API pricing: https://ai.google.dev/gemini-api/docs/pricing
- Google Gemini API key security: https://ai.google.dev/gemini-api/docs/api-key
- OpenRouter free model FAQ: https://openrouter.ai/docs/faq

## Source Structure

- `src/app/page.jsx`: 모바일 우선 단일 페이지 UI. 상황 선택, 상대 선택, 톤 선택, 세부 정보 입력, 결과, 복사 버튼, 체크리스트를 포함합니다.
- `src/app/api/generate/route.js`: 서버 전용 생성 라우트. OpenAI Responses API를 primary로 호출하고, OpenAI 429에는 설정된 OpenAI-compatible fallback provider로 한 번 대체 호출합니다.
- `src/lib/scenarios.js`: 상황 목록, 입력 필드, 기본 상대, 기본값, 체크리스트 데이터입니다.
- `src/lib/message-generator.js`: 입력 보완, 상대 정규화, prompt 구성, 한국어 문장 보정 로직입니다.
- `vite.config.ts`, `worker/index.ts`, `build/sites-vite-plugin.ts`: Sites 배포용 Cloudflare Worker 빌드와 패키징 메타데이터를 구성합니다.
- `tests/*.test.mjs`: Node built-in test runner 기반 생성 로직과 API route 테스트입니다.
- `tests/worker-build.test.mjs`: `pnpm build` 이후 생성된 Worker가 페이지와 API를 제공하는지 확인합니다.
- `.openai/hosting.json`: Sites 프로젝트 연결을 위한 starter metadata입니다. secret은 저장하지 않습니다.

## Message Generation Logic

1. 사용자가 `scenarioId`, `recipient`, `tone`, `details`를 제출합니다.
2. 서버 라우트가 상황 ID를 검증합니다.
3. 세부 정보가 비어 있으면 상황별 fallback 문구로 보완합니다.
4. `OPENAI_API_KEY`가 있으면 OpenAI Responses API에 짧은 버전과 자세한 버전을 JSON으로 요청합니다.
5. OpenAI가 429를 반환하고 `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, 또는 `LLM_FALLBACK_API_KEY`가 있으면 fallback provider의 `/chat/completions` 호환 endpoint로 한 번 재시도합니다.
6. API 키가 하나도 없거나 호출에 실패하면 생성 실패 에러를 반환합니다. 예시 문구를 대신 반환하지 않습니다.
7. 성공 응답에는 `versions`, `checklist`, `caution`, `source`가 포함됩니다. `source`는 `openai`, `gemini`, `openrouter`, 또는 `LLM_FALLBACK_PROVIDER` 값입니다.

## Public Operation Notes

이 저장소는 public GitHub repository로 열어도 secret이 포함되지 않도록 구성했습니다. `.env.local`, `.wrangler`, `dist`, `node_modules`는 `.gitignore`에 포함되어 있고, 실제 API key는 로컬 `.env.local` 또는 Sites hosted environment secret으로만 설정합니다.

공개 배포 환경에서는 `/api/generate`가 외부 사용자에게 호출될 수 있으므로 최소 보호 장치를 둡니다.

- 입력값 길이를 서버에서 제한합니다.
- 같은 클라이언트 IP의 반복 요청을 1분당 12회로 제한합니다.
- LLM 응답 토큰 상한을 둬서 한 번의 호출 비용이 과도하게 커지지 않게 합니다.
- mock 또는 예시 문구 fallback은 반환하지 않고, LLM 설정이나 호출 실패 시 사용자에게 에러를 반환합니다.

이 제한은 앱 레벨의 기본 보호입니다. 트래픽이 늘면 Cloudflare/Sites edge rate limiting, Turnstile, 로그인, 또는 abuse monitoring을 추가하는 편이 안전합니다.

## Stack And Development Method

이 프로젝트는 Next.js 16 App Router, React 19, plain CSS, server-only route handler, OpenAI Responses API, optional OpenAI-compatible fallback API, `vinext`, Cloudflare Worker-compatible Sites build, Node built-in test runner, ESLint, pnpm 기반으로 개발했습니다.

개발 방식은 SDD(Spec-Driven Development)에 가깝게 진행했습니다. 먼저 `docs/superpowers/specs/2026-06-16-life-message-helper-design.md`에 목표, 아키텍처, 데이터 흐름, 에러 처리 기준을 작성했고, `docs/superpowers/plans/2026-06-16-life-message-helper.md`에 구현 단계를 체크리스트로 나눴습니다. 이후 각 기능을 코드로 옮길 때 route와 generator 단위 테스트를 먼저 두고, 실패를 확인한 뒤 구현하고, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm test:worker`로 검증했습니다.

vibe coding 관점에서는 Codex와 대화하면서 제품 방향, UI 문구, Sites 배포 구조, secret 관리, fallback 정책을 빠르게 잡았지만, 최종 산출물은 prompt-only 결과물이 아니라 spec, plan, 테스트, 빌드 검증, saved version 절차로 고정했습니다. 즉, 아이디어 전개와 구현 속도는 agent-assisted vibe coding을 활용했고, 운영 배포 가능한 품질선은 SDD/TDD 검증으로 묶었습니다.

## Sites Saved-Version Handoff

이 프로젝트는 `vinext` 기반 Worker 빌드로 `dist/server/index.js`를 생성하며, Sites 패키징 헬퍼가 요구하는 `dist/.openai/hosting.json`도 함께 생성합니다. saved version을 만들기 전에는 다음 순서로 확인합니다.

```bash
pnpm test
pnpm lint
pnpm build
pnpm test:worker
```

Sites 문서 기준으로 saved version은 production URL을 공개하는 deploy와 별도 단계입니다. 공개 서비스로 운영할 때는 Sites access mode를 public으로 전환하고 production deploy를 진행합니다. 기본 Sites URL에 개인 계정 또는 workspace slug가 포함될 수 있으므로 public README에는 custom domain만 기재합니다. `OPENAI_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `LLM_FALLBACK_API_KEY`는 소스에 커밋하지 말고 Sites 환경변수로만 설정합니다.

## Expansion Points

- 최근 생성 기록: `/api/generate` 응답을 local-only store 또는 Sites D1 저장소에 연결하는 repository를 추가합니다.
- 즐겨찾기: 메시지 버전 ID와 사용자가 수정한 본문을 저장하는 saved template 모델을 추가합니다.
- 템플릿 저장: `src/lib/scenarios.js`의 scenario schema를 유지하고 사용자 템플릿만 별도 저장소에 분리합니다.
- 상황 추가: `SCENARIOS` 배열에 fields와 checklist를 추가하면 UI와 prompt 구성이 자동 반영됩니다.
