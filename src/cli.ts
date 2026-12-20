import { Command } from "commander";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { ShipitCommand } from "./commands/shipit.ts";
import { logger } from "./utils/logger.ts";

const APP_NAME = "shipit";
const APP_VERSION = "1.0.0";

// Config folder where user YAML files live
const CONFIG_DIR = join(process.cwd(), "config");

function ensureConfigDir(): void {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true });
    logger.info(`Created config folder: ${CONFIG_DIR}`);
    logger.info("Copy your YAML files (e.g., mms.yml, sepanta.yaml) into this folder.");
  }
}

async function main(): Promise<void> {
  ensureConfigDir();

  const program = new Command();
  program
    .name(APP_NAME)
    .description("CLI tool to copy files from source to destination based on YAML configuration")
    .version(APP_VERSION, "-v, --version", "Show version information");

  const shipit = new ShipitCommand(CONFIG_DIR);
  shipit.register(program);

  program.parseAsync().catch((err: unknown) => {
    logger.error("An unexpected error occurred:", err);
    process.exit(1);
  });
}

void main();
