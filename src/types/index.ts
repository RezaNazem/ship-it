export interface PatternEntry {
  include: string;
  exclude: string;
}

export interface PathConfig {
  source: string;
  uiDesc: string;
}

export interface PatternConfig {
  ui: PatternEntry[];
  host: PatternEntry[];
}

export interface EnvEntry {
  arg: string;
  hostDesc: string;
  description: string;
}

export interface ShipitConfig {
  path: PathConfig;
  pattern: PatternConfig;
  env: EnvEntry[];
}

export interface CopyResult {
  pattern: string;
  matched: string[];
  copied: string[];
  skipped: string[];
  errors: Array<{ file: string; message: string }>;
}

export interface AppLogger {
  info: (message: string, ...args: unknown[]) => void;
  error: (message: string, ...args: unknown[]) => void;
  warn: (message: string, ...args: unknown[]) => void;
  success: (message: string, ...args: unknown[]) => void;
}

export interface CommandContext {
  logger: AppLogger;
  cwd: string;
  configDir: string;
}
