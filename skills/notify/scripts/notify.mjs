#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const urlFile = path.join(os.homedir(), ".config", "personal-agent-kit", "notify-url");
const title = (process.argv[2] || "Agent").replace(/[\r\n]+/g, " ").trim();
const message = process.argv[3] || "Needs your attention";
const encodedTitle = /[^\x20-\x7E]/.test(title)
  ? `=?UTF-8?B?${Buffer.from(title, "utf8").toString("base64")}?=`
  : title;

if (!fs.existsSync(urlFile)) {
  console.error(`Notification URL not configured: ${urlFile}`);
  console.error("Run: node scripts/configure.mjs <ntfy-topic-url>");
  process.exit(1);
}

const topicUrl = fs.readFileSync(urlFile, "utf8").trim();
if (!topicUrl) {
  console.error(`Notification URL file is empty: ${urlFile}`);
  console.error("Run: node scripts/configure.mjs <ntfy-topic-url>");
  process.exit(1);
}

try {
  const response = await fetch(topicUrl, {
    method: "POST",
    headers: {
      Title: encodedTitle,
      Priority: "high",
      "Content-Type": "text/plain; charset=utf-8",
    },
    body: message,
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    console.error(`ntfy request failed (${response.status}): ${body.trim()}`);
    process.exit(1);
  }
} catch (err) {
  console.error(`Failed to send notification: ${err.message}`);
  process.exit(1);
}
