import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const templatePath = join(process.cwd(), "prepare", "template.yml");
const configDir = join(process.cwd(), "config");

if (!existsSync(configDir)) {
  mkdirSync(configDir, { recursive: true });
  console.log(`Created config folder: ${configDir}`);
}

const targetPath = join(configDir, "template.yml");
if (!existsSync(targetPath)) {
  copyFileSync(templatePath, targetPath);
  console.log(`Copied template to: ${targetPath}`);
  console.log("Edit config/template.yml and replace {source}, {uiDesc}, {hostDesc} with your paths.");
} else {
  console.log("config/template.yml already exists. Skipping copy.");
}
