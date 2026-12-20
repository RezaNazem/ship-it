import { Command } from "commander";
import { existsSync, mkdirSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { loadConfig, listConfigNames } from "../config/index.js";
import { FileCopier } from "../services/index.js";
import { logger } from "../utils/logger.js";
import type { CommandContext, ShipitConfig, EnvEntry } from "../types/index.js";

export class ShipitCommand {
  private readonly configDir: string;

  constructor(configDir: string) {
    this.configDir = configDir;
  }

  register(program: Command): void {
    const shipit = new Command("shipit");
    shipit.description("Copy files from source to destination based on YAML configuration");

    shipit
      .option("-v, --version", "Show version information")
      .option("-h, --help", "Show help information");

    // Dynamically add sub-commands from YAML config files
    const configNames = listConfigNames(this.configDir);

    for (const name of configNames) {
      const subCommand = shipit.command(name);
      subCommand.description(`Run shipit for ${name} configuration`);

      // Load config to get dynamic env options
      let config: ShipitConfig | null = null;
      try {
        config = loadConfig(this.configDir, name);
      } catch {
        // Config will be validated at runtime
      }

      const envArgs = config?.env.map((e) => e.arg) ?? [];
      const envDescriptions = config?.env.reduce((acc, e) => { acc[e.arg] = e.description; return acc; }, {} as Record<string, string>) ?? {};

      subCommand
        .option("-e, --environment <arg>", `Select environment. Available: ${envArgs.join(", ")}`)
        .action(async (options: { environment?: string }) => {
          await this.runShipit(name, options.environment, config);
        });
    }

    program.addCommand(shipit);

    // If no command is given, show help
    if (!process.argv.slice(2).length) {
      program.outputHelp();
      process.exit(0);
    }
  }

  private async runShipit(configName: string, environmentArg: string | undefined, preloadedConfig: ShipitConfig | null): Promise<void> {
    const config = preloadedConfig ?? loadConfig(this.configDir, configName);

    if (!config) {
      logger.error(`Configuration "${configName}" not found in ${this.configDir}`);
      process.exit(1);
    }

    // Find the selected environment
    let selectedEnv: EnvEntry | null = null;
    if (environmentArg) {
      selectedEnv = config.env.find((e) => e.arg === environmentArg) ?? null;
      if (!selectedEnv) {
        logger.error(`Environment "${environmentArg}" not found in "${configName}". Available: ${config.env.map((e) => e.arg).join(", ")}`);
        process.exit(1);
      }
    } else {
      // If no environment specified, use the first one or show error
      if (config.env.length === 0) {
        logger.error(`No environments defined in "${configName}"`);
        process.exit(1);
      }
      selectedEnv = config.env[0];
      logger.warn(`No environment specified, using default: ${selectedEnv.arg} (${selectedEnv.description})`);
    }

    const context: CommandContext = {
      logger,
      cwd: process.cwd(),
      configDir: this.configDir,
    };

    const copier = new FileCopier(logger);

    // Resolve placeholders in paths
    const sourceRoot = this.resolvePath(config.path.source);
    const uiDestination = this.resolvePath(config.path.uiDesc);
    const hostDestination = this.resolvePath(selectedEnv.hostDesc);

    logger.info(`Running shipit for "${configName}" with environment "${selectedEnv.arg}"`);
    logger.info(`Source: ${sourceRoot}`);
    logger.info(`Environment: ${selectedEnv.arg} - ${selectedEnv.description}`);

    // 1. Copy UI files
    logger.info("\n--- Copying UI files ---");
    if (!existsSync(sourceRoot)) {
      logger.warn(`Source folder does not exist: ${sourceRoot}`);
      mkdirSync(sourceRoot, { recursive: true });
      logger.info(`Created source folder: ${sourceRoot}`);
    }

    if (!existsSync(uiDestination)) {
      mkdirSync(uiDestination, { recursive: true });
      logger.info(`Created UI destination folder: ${uiDestination}`);
    }

    const uiResults: Array<CopyResult> = [];
    for (const pattern of config.pattern.ui) {
      uiResults.push(copier.copyPattern(sourceRoot, uiDestination, pattern));
    }

    // 2. Copy Host files
    logger.info("\n--- Copying Host files ---");
    if (!existsSync(hostDestination)) {
      mkdirSync(hostDestination, { recursive: true });
      logger.info(`Created host destination folder: ${hostDestination}`);
    }

    const hostResults: Array<CopyResult> = [];
    for (const pattern of config.pattern.host) {
      hostResults.push(copier.copyPattern(sourceRoot, hostDestination, pattern));
    }

    // Summary
    const totalCopied = [...uiResults, ...hostResults].reduce((sum, r) => sum + r.copied.length, 0);
    const totalMatched = [...uiResults, ...hostResults].reduce((sum, r) => sum + r.matched.length, 0);

    logger.info("\n--- Summary ---");
    logger.success(`Shipit completed: ${totalCopied}/${totalMatched} files copied`);
  }

  private resolvePath(pathWithPlaceholder: string): string {
    // Replace common placeholders if they exist
    return pathWithPlaceholder
      .replace(/\{source\}/g, process.env.SHIPIT_SOURCE || "{source}")
      .replace(/\{uiDesc\}/g, process.env.SHIPIT_UIDesc || "{uiDesc}")
      .replace(/\{hostDesc\}/g, process.env.SHIPIT_HOSTDesc || "{hostDesc}");
  }
}
