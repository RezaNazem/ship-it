import type { AppLogger } from "../types/index.ts";

const colors = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
} as const;

function colorize(color: keyof typeof colors, text: string): string {
  return process.stdout.isTTY ? `${colors[color]}${text}${colors.reset}` : text;
}

export const logger: AppLogger = {
  info: (message, ...params) => {
    console.log(colorize("blue", `[INFO] ${message}`), ...params);
  },
  error: (message, ...params) => {
    console.error(colorize("red", `[ERROR] ${message}`), ...params);
  },
  warn: (message, ...params) => {
    console.warn(colorize("yellow", `[WARN] ${message}`), ...params);
  },
  success: (message, ...params) => {
    console.log(colorize("green", `[SUCCESS] ${message}`), ...params);
  },
};
