import { mkdirSync, copyFileSync, existsSync, readdirSync, statSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const DIST = join(ROOT, "dist");

// Read version from package.json
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf-8"));
const APP_VERSION = pkg.version ?? "1.0.0";
const VERSIONED_DIR = join(DIST, `shipit-${APP_VERSION}`);

function copyDirRecursive(src: string, dest: string): void {
  if (!existsSync(dest)) {
    mkdirSync(dest, { recursive: true });
  }

  const entries = readdirSync(src);

  for (const entry of entries) {
    const srcPath = join(src, entry);
    const destPath = join(dest, entry);

    if (statSync(srcPath).isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      copyFileSync(srcPath, destPath);
    }
  }
}

function writeFile(filePath: string, content: string): void {
  const dir = join(filePath, "..");
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(filePath, content);
}

function main(): void {
  console.log("Building shipit executable...");

  // Clean dist (best effort)
  if (existsSync(DIST)) {
    try {
      rmSync(DIST, { recursive: true, force: true });
    } catch {
      console.log("Note: Could not remove old dist folder (may be in use). Overwriting files...");
    }
  }

  // Create versioned directory: dist/shipit-{version}/
  if (!existsSync(VERSIONED_DIR)) {
    mkdirSync(VERSIONED_DIR, { recursive: true });
  }
  console.log(`Created versioned folder: ${VERSIONED_DIR}`);

  // Copy source files into versioned dir
  copyDirRecursive(join(ROOT, "src"), join(VERSIONED_DIR, "src"));
  console.log(`Copied source files to ${join(VERSIONED_DIR, "src")}`);

  // Copy config template into versioned dir
  if (existsSync(join(ROOT, "prepare"))) {
    copyDirRecursive(join(ROOT, "prepare"), join(VERSIONED_DIR, "prepare"));
    console.log(`Copied template files to ${join(VERSIONED_DIR, "prepare")}`);
  }

  // Create shipit.bat launcher inside versioned dir
  const shipitBat =
    `@echo off\n` +
    `rem shipit CLI launcher v${APP_VERSION}\n` +
    `rem Usage: shipit [command] [options]\n` +
    `setlocal\n` +
    `set SCRIPT_DIR=%~dp0\n` +
    `node --experimental-strip-types "%SCRIPT_DIR%src\\\\index.ts" %*\n`;

  writeFile(join(VERSIONED_DIR, "shipit.bat"), shipitBat);
  console.log(`Created ${join(VERSIONED_DIR, "shipit.bat")}`);

  // Create install-path.bat (adds versioned dir to Windows PATH)
  const installPathBat =
    `@echo off\n` +
    `rem Add shipit v${APP_VERSION} to Windows PATH\n` +
    `setlocal\n` +
    `set DIST_DIR=%~dp0\n` +
    `echo Adding %DIST_DIR% to Windows USER PATH...\n` +
    `setx PATH "%PATH%;%DIST_DIR%"\n` +
    `if %ERRORLEVEL% equ 0 (\n` +
    `    echo.\n` +
    `    echo SUCCESS: shipit v${APP_VERSION} has been added to your Windows USER PATH.\n` +
    `    echo.\n` +
    `    echo IMPORTANT: Please restart your command prompt (cmd.exe or PowerShell)\n` +
    `    echo for the PATH change to take effect.\n` +
    `    echo.\n` +
    `    echo After restart, you can run: shipit --help\n` +
    `    echo              shipit shipit --help\n` +
    `) else (\n` +
    `    echo ERROR: Failed to update PATH.\n` +
    `)\n` +
    `pause\n`;

  writeFile(join(VERSIONED_DIR, "install-path.bat"), installPathBat);
  console.log(`Created ${join(VERSIONED_DIR, "install-path.bat")}`);

  // Create install-path.ps1 (PowerShell alternative)
  const installPathPs1 =
    `# Add shipit v${APP_VERSION} to Windows USER PATH (PowerShell)\n` +
    `$distDir = Split-Path -Parent $MyInvocation.MyCommand.Definition -Resolve\n` +
    `$currentPath = [Environment]::GetEnvironmentVariable("PATH", [EnvironmentVariableTarget]::User)\n` +
    `$newPath = if ($currentPath -like "*$distDir*") { $currentPath } else { "$currentPath;$distDir" }\n` +
    `[Environment]::SetEnvironmentVariable("PATH", $newPath, [EnvironmentVariableTarget]::User)\n` +
    `\n` +
    `Write-Host "SUCCESS: shipit v${APP_VERSION} has been added to your Windows USER PATH." -ForegroundColor Green\n` +
    `Write-Host ""\n` +
    `Write-Host "NOTE: No Administrator required (User PATH scope)." -ForegroundColor Green\n` +
    `Write-Host "IMPORTANT: Please restart your command prompt (cmd.exe or PowerShell)" -ForegroundColor Yellow\n` +
    `Write-Host "for the PATH change to take effect." -ForegroundColor Yellow\n` +
    `Write-Host ""\n` +
    `Write-Host "After restart, you can run: shipit --help" -ForegroundColor Cyan\n` +
    `Write-Host "              shipit shipit --help" -ForegroundColor Cyan\n`;

  writeFile(join(VERSIONED_DIR, "install-path.ps1"), installPathPs1);
  console.log(`Created ${join(VERSIONED_DIR, "install-path.ps1")}`);

  // Create README for dist
  const relPath = `dist\\\\shipit-${APP_VERSION}`;
  const distReadme =
    `# shipit - Installed CLI v${APP_VERSION}\n` +
    `\n` +
    `## Quick Start\n` +
    `\n` +
    `### 1. Add shipit to Windows PATH\n` +
    `\n` +
    `Run one of the following as Administrator:\n` +
    `\n` +
    `**Command Prompt:**\n` +
    `> ${relPath}\\\\install-path.bat\n` +
    `\n` +
    `**PowerShell:**\n` +
    `> .\\\\${relPath}\\\\install-path.ps1\n` +
    `\n` +
    `### 2. Restart your terminal\n` +
    `\n` +
    `Close and reopen your command prompt or PowerShell.\n` +
    `\n` +
    `### 3. Use shipit\n` +
    `\n` +
    `> shipit --help\n` +
    `> shipit shipit --help\n` +
    `> shipit mms -e w53\n` +
    `\n` +
    `## Files\n` +
    `\n` +
    `- shipit.bat      - Launcher script (run this directly or add to PATH)\n` +
    `- install-path.bat - Adds this folder to Windows PATH (Machine level)\n` +
    `- install-path.ps1 - PowerShell version of install-path.bat\n` +
    `- src/            - TypeScript source files\n` +
    `- prepare/        - YAML config template\n` +
    `\n` +
    `## Manual Usage (without PATH)\n` +
    `\n` +
    `> ${relPath}\\\\shipit.bat --help\n` +
    `> ${relPath}\\\\shipit.bat shipit --help\n` +
    `\n` +
    `## Copy to New Environment\n` +
    `\n` +
    `Copy the entire shipit-${APP_VERSION} folder to another machine,\n` +
    `run install-path.bat as Administrator, and restart your terminal.\n`;

  writeFile(join(VERSIONED_DIR, "README.md"), distReadme);
  console.log(`Created ${join(VERSIONED_DIR, "README.md")}`);

  console.log("\nBuild complete! Output folder:");
  console.log(`  ${VERSIONED_DIR}`);
  console.log("\nNext steps:");
  console.log(`  1. Run: ${VERSIONED_DIR}\\install-path.bat (as Administrator)`);
  console.log("  2. Restart your terminal");
  console.log("  3. Run: shipit --help");
}

main();
