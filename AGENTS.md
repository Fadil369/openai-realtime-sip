# Repository Guidelines

## Project Structure & Module Organization
- `src/` hosts TypeScript code: `config/` (env + SIP defaults), `services/` (OpenAI/SIP clients), `workflows/` (call orchestration), `pipelines/` (Arabic corpora automation), with helpers under `utils/`.
- Documentation lives in `docs/`, `README*.md`, and `TWILIO_SETUP.md`; extend those instead of adding ad-hoc notes.
- Generated assets belong in `dist/`, transient logs in `logs/`, and large corpora under `data/processed/`; never edit or commit them.

## Build, Test, and Development Commands
- Install runtimes with `npm install` plus `pip install -r requirements.txt` for the corpora tooling; copy `.env.example` to `.env`.
- `npm run dev` launches the hot-reloading server, while `npm run build && npm start` compiles via `tsc` and runs the production Express/WebSocket stack.
- `npm test` executes Jest unit suites; `npm run test:integration` targets SIP/OpenAI flows configured in `jest.integration.config.js`.
- Quality gates: `npm run lint`, `npm run format`, and `npm run pipeline` (invokes `python src/pipelines/pipeline_arabic_corpora.py`) must succeed before review.

## Coding Style & Naming Conventions
- Strict TypeScript + ES2020, 2-space indentation, `camelCase` functions, `PascalCase` classes/types, kebab-case filenames (`realtime-manager.ts`).
- Keep modules cohesive by isolating adapters in `services/` and exposing pure helpers in `utils/`; inject shared clients (`OpenAI`, `Redis`, loggers) for testability.
- Rely on ESLint/Prettier; document any lint disable with context.

## Testing Guidelines
- Co-locate specs as `<module>.test.ts`; place SIP contract suites inside `tests/integration/`.
- Mock outbound HTTP/WebSocket calls (e.g., with `nock`) to keep PHI out of fixtures and to simulate retries.
- Cover success, retry, and failure branches for each workflow and aim for ≥80 % statement coverage; run tests with `LOG_LEVEL=test` to suppress noise.

## Commit & Pull Request Guidelines
- Follow the established log style `<type>: <summary>` (e.g., `chore: stabilize analytics typings`) or write explicit remediation messages for security fixes.
- Keep commits tightly scoped with ticket or alert IDs referenced in the body; avoid mixing feature and refactor work.
- PRs must include context, test evidence (`npm test`, `npm run test:integration`, pipeline output if touched), config changes, and sanitized SIP/log screenshots; highlight PDPL/NPHIES implications whenever PHI code changes.

## Security & Configuration Tips
- Keep secrets out of git, rotate OpenAI/SIP credentials every 90 days, and restrict `.env` files to local machines.
- Redact phone numbers, call IDs, and PHI before logging; sensitive payloads must stay in encrypted stores configured inside `config/security`.
- Store raw call recordings outside the repo and document retention/erasure plans in `docs/compliance/` for audit readiness.
