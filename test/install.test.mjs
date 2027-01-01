import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { parse } from "@decimalturn/toml-patch";
import { mergeTomlPatch, writeFileWithBackup } from "../scripts/lib/config-merge.mjs";

const root = path.resolve(import.meta.dirname, "..");
const changes = fs.readFileSync(path.join(root, "config/codex/config.toml"), "utf8");

function sandbox(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "kit test-"));
  t.after(() => fs.rmSync(home, { force: true, recursive: true }));
  const file = (...parts) => path.join(home, ...parts);
  const env = {
    ...process.env, HOME: home, USERPROFILE: home, CODEX_HOME: file(".codex"),
    AGY_POWERLINE_HOME: file("powerline"), XDG_CONFIG_HOME: file(".config"),
    XDG_STATE_HOME: file(".state"), DISABLE_TELEMETRY: "1", CI: "1",
  };
  function run(args, success = true) {
    const r = spawnSync(process.execPath, [path.join(root, "scripts/install.mjs"), ...args], {
      env, cwd: home, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
    });
    assert.equal(r.status, success ? 0 : 1, r.stderr + r.stdout);
    return r.stdout;
  }
  return { file, run };
}

test("TOML replaces granular policy and preserves unrelated sections and comments", () => {
  for (const tui of [
    'tui.status_line = ["old"]\ntui.keep = true',
    'tui = { status_line = ["old"], keep = true }',
    '["tui"]\n"status_line" = [\n  "old", # ]\n]\nkeep = true',
  ]) {
    const old = '# local\n"approvals_reviewer" = "user"\n' + tui +
      '\n[approval_policy.granular]\nsandbox_approval = true\n[projects."a.b"]\ntrust_level = "trusted"\n';
    const text = mergeTomlPatch(old, changes);
    const data = parse(text);
    assert.match(text, /# local/);
    assert.equal(data.approval_policy, "never");
    assert.equal(data.approvals_reviewer, "auto_review");
    assert.deepEqual(data.tui.status_line, parse(changes).tui.status_line);
    assert.equal(data.tui.keep, true);
    assert.equal(data.projects["a.b"].trust_level, "trusted");
    assert.equal(mergeTomlPatch(text, changes), text);
  }
});

test("invalid options and dry runs never write", (t) => {
  const { file, run } = sandbox(t);
  for (const args of [
    ["--project-dir", "--dry-run"], ["--scope", "other"], ["--harness", "unknown"],
    ["--skills"], ["--skills", ""], ["--harness", "--dry-run"], ["--scope", "--dry-run"],
  ]) run(["--config", ...args], false);
  run(["--all", "--dry-run"]);
  assert.deepEqual(fs.readdirSync(file()), []);
});

test("a malformed last config prevents earlier writes", (t) => {
  const { file, run } = sandbox(t);
  fs.mkdirSync(file("powerline"));
  fs.writeFileSync(file("powerline/statusline.config.json"), "{");
  run(["--all"], false);
  assert.deepEqual(fs.readdirSync(file()), ["powerline"]);
});

test("successive writes retain both backups and private permissions", (t) => {
  const { file } = sandbox(t);
  fs.writeFileSync(file("config"), "first", { mode: 0o600 });
  writeFileWithBackup(file("config"), "second");
  writeFileWithBackup(file("config"), "third");
  const backups = fs.readdirSync(file()).filter((f) => f.startsWith("config.bak."));
  assert.deepEqual(backups.map((f) => fs.readFileSync(file(f), "utf8")).sort(), ["first", "second"]);
  if (process.platform !== "win32") assert.equal(fs.statSync(file("config")).mode & 0o777, 0o600);
});

test("non-interactive appearance setup merges settings on repeated installs", (t) => {
  const { file, run } = sandbox(t);
  fs.mkdirSync(file("powerline"));
  fs.mkdirSync(file(".gemini/antigravity-cli"), { recursive: true });
  const settings = file(".gemini/antigravity-cli/settings.json");
  const status = file("powerline/statusline.config.json");
  fs.writeFileSync(settings, '{"local":true,"statusLine":{"command":"old"}}');
  fs.writeFileSync(status, '{"theme":"other","clock":{"local":true}}');
  const args = ["--harness", "antigravity", "--config", "--appearance"];
  run(args);
  run(args);
  const config = JSON.parse(fs.readFileSync(status));
  assert.equal(config.clock.local, true);
  assert.equal(config.theme, "dark-aurora");
  const cli = JSON.parse(fs.readFileSync(settings));
  assert.equal(cli.local, true);
  assert.match(cli.statusLine.command, /statusline/);
});

test("legacy migration preserves unselected skills and detaches the source", (t) => {
  const { file, run } = sandbox(t);
  fs.mkdirSync(file(".agents"));
  fs.mkdirSync(file("legacy/scripts"), { recursive: true });
  fs.writeFileSync(file("legacy/scripts/install-custom-skills-and-instruction.sh"), "");
  fs.mkdirSync(file("legacy/skills/other"), { recursive: true });
  fs.writeFileSync(file("legacy/skills/other/SKILL.md"), "local");
  fs.symlinkSync(file("legacy/skills"), file(".agents/skills"), "junction");
  run(["--harness", "codex", "--skills", "notify"]);
  assert.equal(fs.readFileSync(file(".agents/skills/other/SKILL.md"), "utf8"), "local");
  assert.ok(fs.existsSync(file(".agents/skills/notify/SKILL.md")));
  assert.ok(!fs.existsSync(file("legacy/skills/notify")));
});

test("failed install restores the original directory link", (t) => {
  const { file, run } = sandbox(t);
  fs.mkdirSync(file(".agents"));
  fs.mkdirSync(file("legacy/scripts"), { recursive: true });
  fs.writeFileSync(file("legacy/scripts/install-custom-skills-and-instruction.ps1"), "");
  // The CLI refuses to overwrite a category containing a nested skill.
  fs.mkdirSync(file("legacy/skills/notify/child"), { recursive: true });
  fs.writeFileSync(file("legacy/skills/notify/child/SKILL.md"), "local");
  fs.symlinkSync(file("legacy/skills"), file(".agents/skills"), "junction");
  run(["--skills", "notify,run-experiments"], false);
  assert.ok(!fs.existsSync(file(".state/skills/.skill-lock.json")));
  assert.equal(fs.lstatSync(file(".gemini/config/skills/run-experiments"), { throwIfNoEntry: false }), undefined);
  assert.ok(fs.lstatSync(file(".agents/skills")).isSymbolicLink());
  assert.equal(fs.realpathSync(file(".agents/skills")), fs.realpathSync(file("legacy/skills")));
  assert.equal(fs.readFileSync(file(".agents/skills/notify/child/SKILL.md"), "utf8"), "local");
});
