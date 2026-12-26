# personal-agent-kit

Branch-based instruction and skill profiles for Codex. `main` is the permanent zero profile, with no repository-provided global instructions or loadable skills. Install the links once, then switch branches to change profiles without changing tool paths.

## Install

On macOS and Linux:

```bash
git clone https://github.com/jn12-29/personal-agent-kit.git
cd personal-agent-kit
bash scripts/install-custom-skills-and-instruction.sh
```

On Windows PowerShell:

```powershell
git clone https://github.com/jn12-29/personal-agent-kit.git
Set-Location personal-agent-kit
powershell -ExecutionPolicy Bypass -File .\scripts\install-custom-skills-and-instruction.ps1
```

The global installers use `CODEX_HOME` as `<Codex home>` when it is set and otherwise fall back to `~/.codex`.
The installer skips links that already point to the expected source. It backs up other existing targets as `.bak.<timestamp>` before creating these links.

- `~/.agents/skills` -> `<repo>/skills`
- `<Codex home>/AGENTS.md` -> `<repo>/GLOBAL_AGENTS.md`
- `~/.local/bin/notify` -> `<repo>/scripts/notify` (PowerShell: `notify.ps1`)
- `~/.local/bin/configure-notify` -> `<repo>/scripts/configure-notify` (PowerShell: `configure-notify.ps1`)

Ensure `~/.local/bin` is on `PATH`. Run `configure-notify` (PowerShell: `configure-notify.ps1`)
and enter your full ntfy topic URL (for example, `https://ntfy.sh/<random-topic>`).
It saves the URL to `~/.config/personal-agent-kit/notify-url`; run it again to change the URL.
Then subscribe to that topic in the ntfy app.
Use `notify "Agent" "Needs your attention"`; priority is fixed to high. The active profile's
`GLOBAL_AGENTS.md` defines when the agent should notify you.

## Switch Profiles

```bash
git pull
git branch --all
git switch <branch>
```
