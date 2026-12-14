# Claude instructions

Read [AGENTS.md](AGENTS.md) before any change. It is the operating contract for this repository.
The app lives in the repository root. Its local docs are in `docs/`, and the status of what is
built is in [PROJECT_CONTEXT](docs/PROJECT_CONTEXT.md).

Use Node `24.16.0` and npm `11.13.0` (see `.nvmrc` and `package.json` engines). `npm ci` installs
from the lockfile; do not run `npm install` for a routine task.

Before you report a change, run `npm run check`, `npm run docs:check`, and `npm run test:rules`
when rules or Firebase config changed.
