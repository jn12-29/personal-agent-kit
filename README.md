# personal-agent-kit

Cross-platform instructions, portable configuration patches, and on-demand skills for **Codex** (GPT-6.3-Astra) and **Antigravity** (Gemini Neon) on Windows, Linux, and macOS.

Requires Node.js 22.20.0 or newer. The installer uses the versions of `skills`, `agy-powerline`, and `@decimalturn/toml-patch` pinned in the npm lockfile.

## Install Individual Skills via `npx skills`

**Upgrading from a linked installation?** If `~/.agents/skills` is a symlink or Windows junction to this kit, run the installer below with your selected global skills first. Direct `npx skills add` clears selected destination directories and can delete files in the linked repository. The same risk applies to a linked project skills directory.

For a regular skills directory, install only the skills you need without cloning this repository.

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
npm ci
node scripts/install.mjs
```

Use `node scripts/install.mjs --help` for non-interactive flags. For example, preview a Codex setup with two global skills, then remove `--dry-run` to apply it.

```bash
node scripts/install.mjs --harness codex --instructions --config --skills notify,work-with-files --dry-run
```

A global skill install replaces the kit's old directory link with an independent copy, including unselected skills. If the skills CLI fails during this step, the installer restores the link, skill lock and affected Antigravity entries. Other linked skill roots require manual resolution.

## Managed Targets

The installer parses the selected configs before writing. It backs up changed instruction and config files as `.bak.<timestamp>` with a suffix on collision and preserves existing POSIX permission bits. Config patches merge tables and objects recursively. Listed scalars and arrays replace prior values, including the full status line widget list. Unlisted settings such as providers, hooks and trusted workspaces remain local. A later external command failure does not roll back earlier config changes.

- **Codex global instructions**: `${CODEX_HOME:-~/.codex}/AGENTS.md` (`instructions/common.md` + `instructions/codex.md`)
- **Antigravity global instructions**: `~/.gemini/config/AGENTS.md` (`instructions/common.md` + `instructions/antigravity.md`)
- **Codex config patch**: `${CODEX_HOME:-~/.codex}/config.toml` (YOLO policy + `[tui]` status line)
- **Antigravity config patches**: `~/.gemini/antigravity-cli/settings.json` and `~/.gemini/config/config.json`
- **Antigravity appearance**: `--appearance` merges `${AGY_POWERLINE_HOME:-~/.agy-powerline}/statusline.config.json` and runs `agy-powerline init --yes`. This replaces an existing `statusLine` command without prompting. The tool keeps its own settings backups.
- **Skills**: [Codex](https://developers.openai.com/codex/skills/) and [Antigravity](https://antigravity.google/docs/skills/) discover `.agents/skills` in projects and `~/.agents/skills` globally. The [skills CLI](https://github.com/vercel-labs/skills/blob/main/docs/agents.md) also links `-a antigravity` installs into `~/.gemini/config/skills`, which takes precedence for Antigravity. The separate `-a antigravity-cli` target uses the shared directory.
- **User-local skill state** (outside this repo): `~/.config/personal-agent-kit/` (for `notify` topic URL and `pjlab-kubebrain` environment/project records)
