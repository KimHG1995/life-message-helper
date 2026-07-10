# 생활대신말해줌

말하기 어려운 일상 요청, 문의, 민원 상황을 정중하고 자연스러운 메시지로 정리해주는 Next.js 웹앱입니다. MVP에서는 회원가입, 영구 저장, 생성 이력을 제외하고 현재 입력값만 사용합니다.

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
```

`OPENAI_API_KEY`는 서버 라우트에서만 읽습니다. 값이 없으면 `/api/generate`가 설정 오류를 반환하며, 실제 메시지 생성은 OpenAI Responses API가 성공했을 때만 반환합니다. 실제 secret은 `.env.local` 또는 Sites의 hosted environment values에만 설정하고 저장소에는 커밋하지 않습니다.

기본 모델은 `gpt-5.4-nano`입니다. OpenAI 공식 가격표 기준으로 현재 이 프로젝트에서 접근 가능한 GPT 텍스트 모델 중 가장 낮은 비용으로 설정했습니다.

## Source Structure

- `src/app/page.jsx`: 모바일 우선 단일 페이지 UI. 상황 선택, 상대 선택, 톤 선택, 세부 정보 입력, 결과, 복사 버튼, 체크리스트를 포함합니다.
- `src/app/api/generate/route.js`: 서버 전용 생성 라우트. OpenAI Responses API가 설정되어 있으면 호출하고, 키가 없거나 upstream 오류가 나면 에러를 반환합니다.
- `src/lib/scenarios.js`: 상황 목록, 입력 필드, 기본값, 체크리스트, 템플릿 데이터입니다.
- `src/lib/message-generator.js`: 입력 보완과 prompt 구성 로직입니다.
- `vite.config.ts`, `worker/index.ts`, `build/sites-vite-plugin.ts`: Sites 배포용 Cloudflare Worker 빌드와 패키징 메타데이터를 구성합니다.
- `tests/*.test.mjs`: Node built-in test runner 기반 생성 로직과 API route 테스트입니다.
- `tests/worker-build.test.mjs`: `pnpm build` 이후 생성된 Worker가 페이지와 API를 제공하는지 확인합니다.
- `.openai/hosting.json`: Sites 프로젝트 연결을 위한 starter metadata입니다. secret은 저장하지 않습니다.

## Message Generation Logic

1. 사용자가 `scenarioId`, `recipient`, `tone`, `details`를 제출합니다.
2. 서버 라우트가 상황 ID를 검증합니다.
3. 세부 정보가 비어 있으면 상황별 fallback 문구로 보완합니다.
4. `OPENAI_API_KEY`가 있으면 OpenAI Responses API에 짧은 버전과 자세한 버전을 JSON으로 요청합니다.
5. API 키가 없거나 호출에 실패하면 생성 실패 에러를 반환합니다.
6. 성공 응답에는 `versions`, `checklist`, `caution`, `source`가 포함됩니다.

## Sites Saved-Version Handoff

이 프로젝트는 `vinext` 기반 Worker 빌드로 `dist/server/index.js`를 생성하며, Sites 패키징 헬퍼가 요구하는 `dist/.openai/hosting.json`도 함께 생성합니다. saved version을 만들기 전에는 다음 순서로 확인합니다.

```bash
pnpm test
pnpm lint
pnpm build
pnpm test:worker
```

Sites 문서 기준으로 saved version은 production URL을 공개하는 deploy와 별도 단계입니다. production deploy는 명시적으로 요청받았을 때만 진행하고, 접근 권한은 owner/admin만 가능한 상태로 유지합니다. `OPENAI_API_KEY`는 소스에 커밋하지 말고 Sites 환경변수로만 설정합니다.

## Expansion Points

- 최근 생성 기록: `/api/generate` 응답을 local-only store 또는 Sites D1 저장소에 연결하는 repository를 추가합니다.
- 즐겨찾기: 메시지 버전 ID와 사용자가 수정한 본문을 저장하는 saved template 모델을 추가합니다.
- 템플릿 저장: `src/lib/scenarios.js`의 scenario schema를 유지하고 사용자 템플릿만 별도 저장소에 분리합니다.
- 상황 추가: `SCENARIOS` 배열에 fields와 checklist를 추가하면 UI와 prompt 구성이 자동 반영됩니다.
