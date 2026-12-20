import type { CommandContext } from "../types/index.ts";

export abstract class BaseCommand {
  abstract readonly name: string;
  abstract readonly description: string;

  abstract run(context: CommandContext, options: Record<string, unknown>): Promise<void> | void;

  help(): string {
    return `${this.name.padEnd(20)} - ${this.description}`;
  }
}
