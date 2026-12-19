import { spawn } from "node:child_process";

const ttsProc = spawn(process.execPath, ["scripts/dev-tts.mjs"], {
  stdio: "inherit",
});

const nextCmd = process.platform === "win32" ? "npx.cmd" : "npx";
const nextProc = spawn(nextCmd, ["next", "dev"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

const shutdown = () => {
  ttsProc.kill();
  nextProc.kill();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
nextProc.on("exit", (code) => {
  ttsProc.kill();
  process.exit(code ?? 0);
});
