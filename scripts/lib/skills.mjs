import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { backupName } from "./config-merge.mjs";

function legacySource(target, repo, global) {
  if (!fs.lstatSync(target, { throwIfNoEntry: false })?.isSymbolicLink()) return;
  const source = fs.realpathSync(target);
  const root = path.dirname(source);
  const kit = path.relative(source, path.join(repo, "skills")) === "" ||
    (path.basename(source) === "skills" &&
      (fs.existsSync(path.join(root, "scripts", "install-custom-skills-and-instruction.ps1")) ||
       fs.existsSync(path.join(root, "scripts", "install-custom-skills-and-instruction.sh"))));
  if (!global || !kit) {
    throw new Error("Refusing to install through a linked skills directory: " + target + " -> " + source);
  }
  return source;
}

// A mixed CLI result can write the lock and agent links before reporting a failure.
function migrationOutputs(harnesses, skills) {
  const lockDir = process.env.XDG_STATE_HOME
    ? path.join(process.env.XDG_STATE_HOME, "skills")
    : path.join(os.homedir(), ".agents");
  const outputs = [path.join(lockDir, ".skill-lock.json")];
  if (harnesses.includes("antigravity")) {
    const dir = path.join(os.homedir(), ".gemini", "config", "skills");
    for (const name of skills) outputs.push(path.join(dir, name));
  }
  return outputs;
}

export function prepareSkillInstall(repo, { skills, harnesses, scope, projectDir, dryRun }) {
  const global = scope === "global";
  const cwd = global ? repo : projectDir;
  if (!fs.statSync(cwd).isDirectory()) throw new Error("Expected a project directory: " + cwd);
  const target = path.join(global ? os.homedir() : cwd, ".agents", "skills");
  const source = legacySource(target, repo, global);
  if (global && harnesses.includes("antigravity")) {
    const dir = path.join(os.homedir(), ".gemini", "config", "skills");
    if (fs.lstatSync(dir, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new Error("Refusing to install through a linked skills directory: " + dir);
    }
  }
  const cli = fileURLToPath(import.meta.resolve("skills/bin/cli.mjs"));
  // In human-readable mode the CLI can exit 0 after skipping a category conflict.
  const args = ["add", repo, "-s", ...skills, "-a", ...harnesses, global ? "-g" : "-p", "-y", "--json"];

  return (run) => {
    if (!source || dryRun) {
      if (source) console.log("[would-detach]", target);
      return run(cli, args, { cwd, dryRun });
    }

    // The CLI clears each selected destination. Never let it traverse the old repo link.
    const backup = backupName(target);
    const scratch = fs.mkdtempSync(path.join(path.dirname(target), ".migration-"));
    const outputs = migrationOutputs(harnesses, skills);
    const copyOptions = { recursive: true, verbatimSymlinks: true };
    try {
      for (const file of outputs) {
        if (fs.lstatSync(file, { throwIfNoEntry: false })) {
          fs.cpSync(file, path.join(scratch, path.basename(file)), copyOptions);
        }
      }
      fs.cpSync(source, path.join(scratch, "skills"), copyOptions);
      fs.renameSync(target, backup);
      try {
        fs.renameSync(path.join(scratch, "skills"), target);
        run(cli, args, { cwd, dryRun });
      } catch (error) {
        fs.rmSync(target, { recursive: true, force: true });
        fs.renameSync(backup, target);
        for (const file of outputs) {
          const saved = path.join(scratch, path.basename(file));
          fs.rmSync(file, { recursive: true, force: true });
          if (fs.lstatSync(saved, { throwIfNoEntry: false })) fs.cpSync(saved, file, copyOptions);
        }
        throw error;
      }
    } finally {
      fs.rmSync(scratch, { recursive: true, force: true });
    }
    console.log("[detached]", target, "(backup: " + backup + ")");
  };
}
