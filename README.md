# personal-agent-kit

Cross-platform instructions, portable configuration patches, and on-demand skills for **Codex** (GPT-6.3-Astra) and **Antigravity** (Gemini Neon) on Windows, Linux, and macOS.

Requires Node.js 18+.

## Install Individual Skills via `npx skills`

Install only the skills you need without cloning this repository:

```bash
# List available skills
npx skills add jn12-29/personal-agent-kit -l

# Install globally for specific harness(es)
npx skills add jn12-29/personal-agent-kit -s work-with-files -s run-experiments -a codex -a antigravity -g

# Install into the current project directory (.agents/skills)
npx skills add jn12-29/personal-agent-kit -s pjlab-kubebrain -p
```

## Full Interactive Setup

Clone the repository and run the cross-platform installer to sync global `AGENTS.md`, merge portable config patches, set up Antigravity's `agy-powerline` statusline, and install multiple skills at once:

```bash
git clone https://github.com/jn12-29/personal-agent-kit.git
cd personal-agent-kit
node scripts/install.mjs
```

Use `node scripts/install.mjs --help` for non-interactive flags and `--dry-run`.

## Managed Targets

Existing files are backed up as `.bak.<timestamp>` before modification; config files are merged in place so machine-local entries (such as trusted workspaces, providers, and hooks) are preserved.

- **Codex global instructions**: `${CODEX_HOME:-~/.codex}/AGENTS.md` (`instructions/common.md` + `instructions/codex.md`)
- **Antigravity global instructions**: `~/.gemini/config/AGENTS.md` (`instructions/common.md` + `instructions/antigravity.md`)
- **Codex config patch**: `${CODEX_HOME:-~/.codex}/config.toml` (YOLO policy + `[tui]` status line)
- **Antigravity config patches**: `~/.gemini/antigravity-cli/settings.json`, `~/.gemini/config/config.json`, and `~/.agy-powerline/statusline.config.json` (via `npx agy-powerline init`)
- **User-local skill state** (outside this repo): `~/.config/personal-agent-kit/` (for `notify` topic URL and `pjlab-kubebrain` environment/project records)
