#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import {
  deepMergeJson,
  formatTimestamp,
  mergeTomlPatch,
  renderInstructions,
  writeFileWithBackup,
} from "./lib/config-merge.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_DIR = path.resolve(__dirname, "..");
const HOME_DIR = os.homedir();

function codexHome() {
  return process.env.CODEX_HOME || path.join(HOME_DIR, ".codex");
}

function antigravityConfigDir() {
  return path.join(HOME_DIR, ".gemini", "config");
}

function antigravityCliDir() {
  return path.join(HOME_DIR, ".gemini", "antigravity-cli");
}

function discoverSkills() {
  const skillsRoot = path.join(REPO_DIR, "skills");
  if (!fs.existsSync(skillsRoot)) return [];
  return fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(skillsRoot, entry.name, "SKILL.md")))
    .map((entry) => entry.name)
    .sort();
}

function parseArgs(argv) {
  const opts = {
    help: false,
    dryRun: false,
    all: false,
    harnesses: null,
    instructions: false,
    config: false,
    appearance: false,
    skills: null,
    scope: "global",
    projectDir: process.cwd(),
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") opts.help = true;
    else if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "--all") opts.all = true;
    else if (arg === "--instructions") opts.instructions = true;
    else if (arg === "--config") opts.config = true;
    else if (arg === "--appearance") opts.appearance = true;
    else if (arg === "--harness") opts.harnesses = argv[++i]?.split(",").map((s) => s.trim()).filter(Boolean) || [];
    else if (arg === "--skills") opts.skills = argv[++i]?.split(",").map((s) => s.trim()).filter(Boolean) || [];
    else if (arg === "--scope") opts.scope = argv[++i] || "global";
    else if (arg === "--project-dir") opts.projectDir = path.resolve(argv[++i] || process.cwd());
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return opts;
}

function printHelp() {
  console.log(`Usage: node scripts/install.mjs [options]

Without action flags, runs an interactive installer for Windows, Linux, and macOS.

Options:
  --harness <list>       Comma-separated: codex,antigravity (default: both)
  --skills <list|all>    Skills to install via npx skills
  --scope <mode>         Skill scope: global | project (default: global)
  --project-dir <path>   Target directory when --scope project (default: cwd)
  --instructions         Generate and install global AGENTS.md
  --config               Merge portable config patches (with .bak backups)
  --appearance           Install and configure agy-powerline (Antigravity)
  --all                  Run instructions, config, appearance, and all skills
  --dry-run              Show planned changes without modifying files
  -h, --help             Show this help`);
}

function logResult(label, res) {
  const bak = res.backupPath ? ` (backup: ${res.backupPath})` : "";
  console.log(`[${res.status}] ${label}: ${res.targetPath}${bak}`);
}

function runCommand(cmd, args, { cwd = REPO_DIR, dryRun = false } = {}) {
  // Only the Windows npx.cmd shim needs a shell. Quote its arguments for cmd.exe.
  const shell = process.platform === "win32" && cmd === "npx";
  const command = shell ? [cmd, ...args.map((arg) => `"${arg}"`)].join(" ") : cmd;
  console.log(`$ ${shell ? command : [cmd, ...args].join(" ")}`);
  if (dryRun) return 0;
  const result = spawnSync(command, shell ? [] : args, {
    cwd,
    stdio: "inherit",
    shell,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Command failed (${result.status}): ${cmd} ${args.join(" ")}`);
  }
  return result.status;
}

function installInstructions(harnesses, { dryRun }) {
  const common = fs.readFileSync(path.join(REPO_DIR, "instructions", "common.md"), "utf8");
  const targets = {
    codex: {
      source: path.join(REPO_DIR, "instructions", "codex.md"),
      dest: path.join(codexHome(), "AGENTS.md"),
    },
    antigravity: {
      source: path.join(REPO_DIR, "instructions", "antigravity.md"),
      dest: path.join(antigravityConfigDir(), "AGENTS.md"),
    },
  };

  for (const harness of harnesses) {
    const info = targets[harness];
    const extra = fs.existsSync(info.source) ? fs.readFileSync(info.source, "utf8") : "";
    const content = renderInstructions(common, extra, harness);
    logResult(`${harness} AGENTS.md`, writeFileWithBackup(info.dest, content, { dryRun }));
  }
}

function mergeJsonFile(patchPath, destPath, label, { dryRun }) {
  const patch = JSON.parse(fs.readFileSync(patchPath, "utf8"));
  let current = {};
  if (fs.existsSync(destPath)) {
    current = JSON.parse(fs.readFileSync(destPath, "utf8"));
  }
  const merged = `${JSON.stringify(deepMergeJson(current, patch), null, 2)}\n`;
  logResult(label, writeFileWithBackup(destPath, merged, { dryRun }));
}

function installConfigs(harnesses, { dryRun }) {
  if (harnesses.includes("codex")) {
    const patchText = fs.readFileSync(path.join(REPO_DIR, "config", "codex", "config.toml"), "utf8");
    const destPath = path.join(codexHome(), "config.toml");
    const existingText = fs.existsSync(destPath) ? fs.readFileSync(destPath, "utf8") : "";
    const merged = mergeTomlPatch(existingText, patchText);
    logResult("codex config.toml", writeFileWithBackup(destPath, merged, { dryRun }));
  }

  if (harnesses.includes("antigravity")) {
    mergeJsonFile(
      path.join(REPO_DIR, "config", "antigravity", "settings.json"),
      path.join(antigravityCliDir(), "settings.json"),
      "antigravity settings.json",
      { dryRun }
    );
    mergeJsonFile(
      path.join(REPO_DIR, "config", "antigravity", "config.json"),
      path.join(antigravityConfigDir(), "config.json"),
      "antigravity config.json",
      { dryRun }
    );
  }
}

function installAppearance({ dryRun }) {
  runCommand("npx", ["--yes", "agy-powerline", "init"], { dryRun });
  const src = path.join(REPO_DIR, "config", "antigravity", "statusline.config.json");
  const dest = path.join(HOME_DIR, ".agy-powerline", "statusline.config.json");
  const content = fs.readFileSync(src, "utf8");
  logResult("agy-powerline statusline.config.json", writeFileWithBackup(dest, content, { dryRun }));
}

function detachLegacySkillsSymlink(targetDir, { dryRun }) {
  if (!fs.lstatSync(targetDir, { throwIfNoEntry: false })?.isSymbolicLink()) return;
  const resolved = path.resolve(path.dirname(targetDir), fs.readlinkSync(targetDir));
  const root = path.dirname(resolved);
  // The original installer may have linked a different checkout of this kit.
  const isCurrent = path.relative(resolved, path.join(REPO_DIR, "skills")) === "";
  const isLegacy = path.basename(resolved) === "skills" &&
    fs.existsSync(path.join(root, "scripts", "install-custom-skills-and-instruction.ps1"));
  if (!isCurrent && !isLegacy) return;

  const backup = `${targetDir}.bak.${formatTimestamp()}`;
  if (dryRun) {
    console.log(`[would-detach] legacy directory symlink ${targetDir} -> ${backup}`);
    return;
  }
  fs.renameSync(targetDir, backup);
  console.log(`[detached] legacy directory symlink ${targetDir} -> ${backup}`);
}

function installSkills({ skills, harnesses, scope, projectDir, dryRun }) {
  if (!skills || skills.length === 0) return;
  if (scope === "global") {
    detachLegacySkillsSymlink(path.join(HOME_DIR, ".agents", "skills"), { dryRun });
  }
  const args = ["--yes", "skills", "add", REPO_DIR];
  for (const skill of skills) args.push("-s", skill);
  for (const harness of harnesses) args.push("-a", harness);
  args.push(scope === "global" ? "-g" : "-p", "-y");
  const cwd = scope === "project" ? projectDir : REPO_DIR;
  runCommand("npx", args, { cwd, dryRun });
}

async function askYesNo(rl, prompt, defaultYes = true) {
  const hint = defaultYes ? "[Y/n]" : "[y/N]";
  const answer = (await rl.question(`${prompt} ${hint}: `)).trim().toLowerCase();
  if (!answer) return defaultYes;
  return answer === "y" || answer === "yes";
}

function parseSelection(input, items) {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed || trimmed === "none") return [];
  if (trimmed === "all" || trimmed === "*") return [...items];
  const selected = [];
  for (const token of trimmed.split(/[,\s]+/).filter(Boolean)) {
    const idx = Number(token);
    if (Number.isInteger(idx) && idx >= 1 && idx <= items.length) {
      const name = items[idx - 1];
      if (!selected.includes(name)) selected.push(name);
    } else if (items.includes(token) && !selected.includes(token)) {
      selected.push(token);
    } else {
      throw new Error(`Invalid selection: ${token}`);
    }
  }
  return selected;
}

async function runInteractive(opts, availableSkills) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log("personal-agent-kit installer\n");
    const hChoice = (await rl.question("Target harnesses: 1) codex  2) antigravity  3) both [3]: ")).trim() || "3";
    const harnesses = hChoice === "1" ? ["codex"] : hChoice === "2" ? ["antigravity"] : ["codex", "antigravity"];

    const doInstructions = await askYesNo(rl, "Sync global AGENTS.md?", true);
    const doConfig = await askYesNo(rl, "Merge portable config patches?", true);
    const doAppearance = harnesses.includes("antigravity")
      ? await askYesNo(rl, "Install & configure agy-powerline statusline?", true)
      : false;

    console.log("\nAvailable skills:");
    availableSkills.forEach((name, idx) => console.log(`  ${idx + 1}) ${name}`));
    const skillInput = await rl.question("Select skills (e.g. 1,3,5 | all | Enter to skip): ");
    const skills = parseSelection(skillInput, availableSkills);

    let scope = "global";
    let projectDir = process.cwd();
    if (skills.length > 0) {
      const scopeChoice = (await rl.question("Skill scope: 1) global  2) project directory [1]: ")).trim() || "1";
      if (scopeChoice === "2") {
        scope = "project";
        const dirInput = (await rl.question(`Project directory [${projectDir}]: `)).trim();
        if (dirInput) projectDir = path.resolve(dirInput);
      }
    }

    const notifyUrlPath = path.join(HOME_DIR, ".config", "personal-agent-kit", "notify-url");
    const configureNotify =
      skills.includes("notify") && !fs.existsSync(notifyUrlPath)
        ? await askYesNo(rl, "Configure notify topic URL now?", false)
        : false;

    rl.close();

    if (doInstructions) installInstructions(harnesses, opts);
    if (doConfig) installConfigs(harnesses, opts);
    if (doAppearance) installAppearance(opts);
    if (skills.length > 0) installSkills({ skills, harnesses, scope, projectDir, dryRun: opts.dryRun });
    if (configureNotify) {
      runCommand(process.execPath, [path.join(REPO_DIR, "skills", "notify", "scripts", "configure.mjs")], {
        dryRun: opts.dryRun,
      });
    }
  } finally {
    rl.close();
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  const availableSkills = discoverSkills();
  const hasAction = opts.all || opts.instructions || opts.config || opts.appearance || opts.skills !== null;

  if (!hasAction) {
    await runInteractive(opts, availableSkills);
    return;
  }

  const harnesses = opts.harnesses?.length ? opts.harnesses : ["codex", "antigravity"];
  for (const h of harnesses) {
    if (h !== "codex" && h !== "antigravity") {
      throw new Error(`Unsupported harness: ${h} (expected codex or antigravity)`);
    }
  }

  const selectedSkills = opts.all
    ? availableSkills
    : opts.skills?.includes("all") || opts.skills?.includes("*")
      ? availableSkills
      : opts.skills || [];

  for (const s of selectedSkills) {
    if (!availableSkills.includes(s)) {
      throw new Error(`Unknown skill: ${s}. Available: ${availableSkills.join(", ")}`);
    }
  }

  if (opts.all || opts.instructions) installInstructions(harnesses, opts);
  if (opts.all || opts.config) installConfigs(harnesses, opts);
  if ((opts.all || opts.appearance) && harnesses.includes("antigravity")) installAppearance(opts);
  if (selectedSkills.length > 0) {
    installSkills({
      skills: selectedSkills,
      harnesses,
      scope: opts.scope,
      projectDir: opts.projectDir,
      dryRun: opts.dryRun,
    });
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
