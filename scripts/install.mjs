#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { isTable, mergeSettings, mergeTomlPatch, renderInstructions, writeFileWithBackup } from "./lib/config-merge.mjs";
import { prepareSkillInstall } from "./lib/skills.mjs";

const REPO_DIR = path.resolve(import.meta.dirname, "..");
const HOME_DIR = os.homedir();
const CODEX_HOME = process.env.CODEX_HOME || path.join(HOME_DIR, ".codex");
const AGY_CONFIG = path.join(HOME_DIR, ".gemini", "config");
const AGY_SETTINGS = path.join(HOME_DIR, ".gemini", "antigravity-cli", "settings.json");
const POWERLINE_HOME = process.env.AGY_POWERLINE_HOME || path.join(HOME_DIR, ".agy-powerline");
const HARNESSES = ["codex", "antigravity"];

function discoverSkills() {
  const skillsRoot = path.join(REPO_DIR, "skills");
  if (!fs.existsSync(skillsRoot)) return [];
  return fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(skillsRoot, entry.name, "SKILL.md")))
    .map((entry) => entry.name)
    .sort();
}

function parseOptions(availableSkills) {
  const { values } = parseArgs({
    options: {
      help: { type: "boolean", short: "h" },
      "dry-run": { type: "boolean" },
      all: { type: "boolean" },
      instructions: { type: "boolean" },
      config: { type: "boolean" },
      appearance: { type: "boolean" },
      harness: { type: "string" },
      skills: { type: "string" },
      scope: { type: "string" },
      "project-dir": { type: "string" },
    },
  });
  if (values.help) return { help: true };

  function selection(name, choices) {
    const items = values[name].split(",").map((item) => item.trim());
    for (const item of items) {
      if (!choices.includes(item)) throw new Error("Invalid --" + name + " value: " + JSON.stringify(item));
    }
    return [...new Set(items)];
  }

  const harnesses = values.harness === undefined ? HARNESSES : selection("harness", HARNESSES);
  const scope = values.scope ?? "global";
  if (!["global", "project"].includes(scope)) throw new Error("--scope must be global or project");
  if (values["project-dir"] !== undefined && (!values["project-dir"].trim() || scope !== "project")) {
    throw new Error("--project-dir requires a non-empty path and --scope project");
  }
  if (values.appearance && !harnesses.includes("antigravity")) {
    throw new Error("--appearance requires Antigravity");
  }
  if (values.all && values.skills !== undefined) throw new Error("Use --all or --skills, not both");
  if (!values.all && values.skills === undefined && values.scope !== undefined) {
    throw new Error("--scope requires --skills or --all");
  }
  const allSkills = values.all || ["all", "*"].includes(values.skills);
  const skills = allSkills ? availableSkills : values.skills === undefined ? [] : selection("skills", availableSkills);
  return {
    harnesses, skills, scope,
    projectDir: path.resolve(values["project-dir"] ?? process.cwd()),
    dryRun: values["dry-run"],
    instructions: values.all || values.instructions,
    config: values.all || values.config,
    appearance: harnesses.includes("antigravity") && (values.all || values.appearance),
    interactive: !values.all && !values.instructions && !values.config && !values.appearance && !skills.length,
  };
}

function printHelp() {
  console.log(`Usage: node scripts/install.mjs [options]

Without action flags, runs an interactive installer for Windows, Linux, and macOS.

Options:
  --harness <list>       Comma-separated: codex,antigravity (default: both)
  --skills <list|all>    Skills to install via the skills CLI
  --scope <mode>         Skill scope: global | project (default: global)
  --project-dir <path>   Target directory when --scope project (default: cwd)
  --instructions         Generate and install global AGENTS.md
  --config               Merge portable config patches (with .bak backups)
  --appearance           Install agy-powerline and replace Antigravity's statusLine command
  --all                  Run instructions, config, appearance, and all skills
  --dry-run              Show planned changes without modifying files
  -h, --help             Show this help`);
}

function read(file) {
  return fs.readFileSync(file, "utf8");
}

function readJson(file) {
  const data = JSON.parse(read(file));
  if (!isTable(data)) throw new Error("Expected a JSON object in " + file);
  return data;
}

function planFiles({ harnesses, instructions, config, appearance }) {
  const files = [];
  const source = (...parts) => path.join(REPO_DIR, ...parts);
  const codex = harnesses.includes("codex");
  const antigravity = harnesses.includes("antigravity");
  if (instructions) {
    const common = read(source("instructions", "common.md"));
    for (const name of harnesses) {
      const extra = read(source("instructions", name + ".md"));
      const dest = path.join(name === "codex" ? CODEX_HOME : AGY_CONFIG, "AGENTS.md");
      files.push([dest, renderInstructions(common, extra, name)]);
    }
  }

  function planConfig(dest, merge) {
    try {
      files.push([dest, merge(dest)]);
    } catch (error) {
      throw new Error(dest + ": " + error.message);
    }
  }

  function jsonPatch(file, patchName) {
    planConfig(file, (dest) => {
      const current = fs.existsSync(dest) ? readJson(dest) : {};
      const changes = readJson(source("config", "antigravity", patchName));
      return JSON.stringify(mergeSettings(current, changes), null, 2) + "\n";
    });
  }

  if (config && codex) {
    const changes = read(source("config", "codex", "config.toml"));
    planConfig(path.join(CODEX_HOME, "config.toml"), (dest) =>
      mergeTomlPatch(fs.existsSync(dest) ? read(dest) : "", changes));
  }
  if (config && antigravity) {
    jsonPatch(AGY_SETTINGS, "settings.json");
    jsonPatch(path.join(AGY_CONFIG, "config.json"), "config.json");
  }
  if (appearance) {
    if (!config && fs.existsSync(AGY_SETTINGS)) readJson(AGY_SETTINGS);
    jsonPatch(path.join(POWERLINE_HOME, "statusline.config.json"), "statusline.config.json");
  }
  for (const [dest] of files) {
    if (fs.statSync(dest, { throwIfNoEntry: false })?.isDirectory()) throw new Error("Expected a file: " + dest);
  }
  return files;
}

function run(script, args, { dryRun, cwd = REPO_DIR }) {
  console.log("$ node", script, ...args);
  if (dryRun) return;
  const result = spawnSync(process.execPath, [script, ...args], { cwd, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("Command failed (" + (result.signal || result.status) + "): " + script);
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
    let harnesses = opts.harnesses;
    if (harnesses === HARNESSES) {
      const choice = (await rl.question("Target harnesses: 1) codex  2) antigravity  3) both [3]: ")).trim() || "3";
      if (!["1", "2", "3"].includes(choice)) throw new Error("Invalid harness selection");
      if (choice !== "3") harnesses = [HARNESSES[Number(choice) - 1]];
    }

    const doInstructions = await askYesNo(rl, "Sync global AGENTS.md?", true);
    const doConfig = await askYesNo(rl, "Merge portable config patches?", true);
    const doAppearance = harnesses.includes("antigravity")
      ? await askYesNo(rl, "Install agy-powerline and replace the statusLine command?", true)
      : false;

    console.log("\nAvailable skills:");
    availableSkills.forEach((name, idx) => console.log(`  ${idx + 1}) ${name}`));
    const skillInput = await rl.question("Select skills (e.g. 1,3,5 | all | Enter to skip): ");
    const skills = parseSelection(skillInput, availableSkills);

    let scope = "global";
    let projectDir = process.cwd();
    if (skills.length > 0) {
      const scopeChoice = (await rl.question("Skill scope: 1) global  2) project directory [1]: ")).trim() || "1";
      if (!["1", "2"].includes(scopeChoice)) throw new Error("Invalid scope selection");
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

    return {
      ...opts, harnesses, skills, scope, projectDir, configureNotify,
      instructions: doInstructions, config: doConfig, appearance: doAppearance,
    };
  } finally {
    rl.close();
  }
}

async function main() {
  const availableSkills = discoverSkills();
  let opts = parseOptions(availableSkills);
  if (opts.help) return printHelp();
  if (opts.interactive) opts = await runInteractive(opts, availableSkills);

  const files = planFiles(opts);
  const installSkills = opts.skills.length ? prepareSkillInstall(REPO_DIR, opts) : null;
  let powerline;
  if (opts.appearance) {
    const pkg = fileURLToPath(import.meta.resolve("agy-powerline/package.json"));
    powerline = path.resolve(path.dirname(pkg), readJson(pkg).bin["agy-powerline"]);
  }
  for (const [dest, content] of files) writeFileWithBackup(dest, content, opts.dryRun);
  if (powerline) run(powerline, ["init", "--yes"], opts);
  installSkills?.(run);
  if (opts.configureNotify) run(path.join(REPO_DIR, "skills", "notify", "scripts", "configure.mjs"), [], opts);
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
