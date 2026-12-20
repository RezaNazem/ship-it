import { copyFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import glob from "fast-glob";
import type { PatternEntry, CopyResult, AppLogger } from "../types/index.ts";

export class FileCopier {
  readonly logger: AppLogger;

  constructor(logger: AppLogger) {
    this.logger = logger;
  }

  copyPattern(
    sourceRoot: string,
    destinationRoot: string,
    pattern: PatternEntry
  ): CopyResult {
    const result: CopyResult = {
      pattern: pattern.include,
      matched: [],
      copied: [],
      skipped: [],
      errors: [],
    };

    const includeGlob = pattern.include;
    const excludeGlob = pattern.exclude || "";

    try {
      const matchedFiles = glob.sync(includeGlob, {
        cwd: sourceRoot,
        dot: true,
        ...(excludeGlob ? { ignore: [excludeGlob] } : {}),
      });

      result.matched = matchedFiles;

      for (const file of matchedFiles) {
        const sourcePath = join(sourceRoot, file);
        const destPath = join(destinationRoot, file);

        try {
          if (!existsSync(sourcePath)) {
            result.skipped.push(file);
            this.logger.warn(`Source file not found: ${sourcePath}`);
            continue;
          }

          const destDir = dirname(destPath);
          if (!existsSync(destDir)) {
            mkdirSync(destDir, { recursive: true });
          }

          copyFileSync(sourcePath, destPath);
          result.copied.push(file);
          this.logger.info(`Copied: ${relative(process.cwd(), destPath)}`);
        } catch (err) {
          result.errors.push({
            file,
            message: err instanceof Error ? err.message : String(err),
          });
          this.logger.error(`Failed to copy ${file}: ${result.errors[result.errors.length - 1]?.message}`);
        }
      }

      if (result.copied.length > 0) {
        this.logger.success(`Copied ${result.copied.length} file(s) for pattern "${pattern.include}"`);
      } else if (result.matched.length === 0) {
        this.logger.warn(`No files matched pattern: ${pattern.include}`);
      }
    } catch (err) {
      result.errors.push({
        file: pattern.include,
        message: err instanceof Error ? err.message : String(err),
      });
      this.logger.error(`Glob error for pattern "${pattern.include}": ${result.errors[result.errors.length - 1]?.message}`);
    }

    return result;
  }
}
