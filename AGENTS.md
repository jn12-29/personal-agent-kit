# AGENTS.md

Project-specific instructions for maintaining this repository.

## Repository Contract

- `main` is the single active source of truth for shared instructions, portable config patches, and installable skills. Archived snapshots of earlier branch-based profiles live under `legacy/*`.
- Supported harnesses are Codex (paired with GPT-6.3-Astra) and Antigravity (paired with Gemini Neon) on Windows, Linux, and macOS.
- Shared documentation and skills use tool-neutral terms (`agent`, `assistant`, `skill`, `instruction file`) by default. Use harness or tool names only for concrete paths, config files, commands, or harness-specific overrides.
- When changing supported harnesses, install paths, or config targets, update `README.md`, `AGENTS.md`, `instructions/`, `config/`, and `scripts/install.mjs` together.

## Repository Layout

- `instructions/`: Layered global instruction sources (`common.md`, `codex.md`, `antigravity.md`). `scripts/install.mjs` renders `common.md + <harness>.md` into each harness's global `AGENTS.md`.
- `skills/`: Standard `npx skills`-compatible skill directories (`skills/<name>/SKILL.md` plus optional `references/`, `refs/`, `scripts/`). Each skill must be self-contained and must not depend on symlinks back to this repository.
- `config/`: Portable merge/upsert patches only (`config/codex/config.toml`, `config/antigravity/settings.json`, `config/antigravity/config.json`, `config/antigravity/statusline.config.json`). Never store secrets, model providers, trusted project lists, or machine-local hooks here.
- `scripts/`: Cross-platform Node.js installer (`install.mjs`, `lib/config-merge.mjs`, and `lib/skills.mjs`). Install locked dependencies with `npm ci`.

## Maintenance Rules

- Store user-local or machine-specific skill state under `~/.config/personal-agent-kit/` outside the repository (never inside `skills/` or the repository tree).
- Keep all install and skill helper scripts cross-platform across Windows, Linux, and macOS (prefer zero-dependency Node.js ESM over duplicate shell/PowerShell scripts).
- Do not put general agent behavior guidelines in this file; put shared global guidance in `instructions/common.md` and harness-specific overrides in `instructions/<harness>.md`.
