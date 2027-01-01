#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createInterface } from "node:readline/promises";

const configDir = path.join(os.homedir(), ".config", "personal-agent-kit");
const urlFile = path.join(configDir, "notify-url");

let topicUrl = (process.argv[2] || "").trim();
if (!topicUrl) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    topicUrl = (await rl.question("ntfy topic URL: ")).trim();
  } finally {
    rl.close();
  }
}

if (!topicUrl) {
  console.error("A topic URL is required.");
  process.exit(1);
}

let parsed;
try {
  parsed = new URL(topicUrl);
} catch {
  console.error(`Invalid URL: ${topicUrl}`);
  process.exit(1);
}

if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
  console.error(`Unsupported protocol: ${parsed.protocol}`);
  process.exit(1);
}

fs.mkdirSync(configDir, { recursive: true });
fs.writeFileSync(urlFile, `${topicUrl}\n`, { encoding: "utf8", mode: 0o600 });
if (process.platform !== "win32") {
  fs.chmodSync(urlFile, 0o600);
}

console.log(`Notification URL saved to ${urlFile}`);
