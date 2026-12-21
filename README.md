# befres CLI

A TypeScript CLI tool that copies files from a source folder to destination folders based on YAML configuration files.

## Project Structure

```
befres/
├── package.json          # Project config (commander, fast-glob, js-yaml)
├── tsconfig.json         # Strict TypeScript config
├── .gitignore            # Ignores node_modules, dist, config/*.yml
├── prepare/
│   └── template.yml      # YAML template — copy to config/ and fill in values
├── config/               # User YAML config files (mms.yml, sepanta.yaml, etc.)
│   └── (created by user)
├── src/
│   ├── index.ts          # Entry point
│   ├── cli.ts            # Commander setup + dynamic command registration
│   ├── commands/
│   │   ├── base.ts       # BaseCommand abstract class
│   │   └── befres.ts     # Main befres command logic
│   ├── config/
│   │   ├── yaml-loader.ts  # Loads YAML configs from config/ folder
│   │   └── index.ts
│   ├── services/
│   │   ├── file-copier.ts  # fast-glob matching + file copy
│   │   └── index.ts
│   ├── utils/
│   │   └── logger.ts     # Colored console logger
│   └── types/
│       └── index.ts      # TypeScript interfaces
└── dist/                 # Compiled output
```

## Quick Start

### 1. Install dependencies (requires internet)

```bash
npm install
```

### 2. Create config folder and copy template

```bash
npm run setup:config
# or manually:
mkdir config
copy prepare\template.yml config\mms.yml
```

### 3. Edit your YAML file

Open `config\mms.yml` and replace `{source}`, `{uiDesc}`, `{hostDesc}` with real paths:

```yaml
path:
  source: C:\Build\Output
  uiDesc: C:\Deploy\UI
pattern:
  ui:
    - include: "**/*test*.exe"
      exclude: ""
    - include: "**/*test*.dll"
      exclude: ""
  host:
    - include: "Report/*.mrt"
      exclude: "Report/Rpt001.mrt"
    - include: "pdb/*test*.pdb"
      exclude: "pdb/test.dll"
env:
  - arg: w53
    hostDesc: C:\Deploy\Host\w53
    description: "windows service 4053"
  - arg: i53
    hostDesc: C:\Deploy\Host\i53
    description: "IIS 4053"
```

### 4. Run

```bash
# Show help
befres --help
# or
node --experimental-strip-types src/index.ts --help

# Show version
befres --version

# Run for mms config with w53 environment
befres mms -e w53

# Run for mms config with i53 environment
befres mms -e i53
```

## Dynamic Commands

Every `.yml` or `.yaml` file in the `config/` folder becomes a sub-command automatically:

| Config file | Command | Available environments |
|-------------|---------|----------------------|
| `config/mms.yml` | `befres mms` | `-e w53`, `-e i53` |
| `config/sepanta.yaml` | `befres sepanta` | `-e w53`, `-e i53` |

Each environment's `arg` value becomes an available `-e` option, dynamically read from the YAML.

## YAML Template

The template in `prepare/template.yml` uses placeholders:

| Placeholder | Meaning |
|-------------|---------|
| `{source}` | Source root folder where files are found |
| `{uiDesc}` | Destination folder for UI pattern matches |
| `{hostDesc}` | Destination folder for host pattern matches (per environment) |

Copy `prepare/template.yml` to `config/` with a new name (e.g., `mms.yml`) and replace the placeholders with actual paths.

## Copy Logic

When you run `befres mms -e w53`:

1. Reads `config/mms.yml`
2. Finds the `env` entry where `arg: w53` and gets its `hostDesc`
3. **UI files**: For each entry in `pattern.ui`, uses `fast-glob` to find files matching `include` (excluding `exclude`) under `path.source`, copies them to `path.uiDesc`
4. **Host files**: For each entry in `pattern.host`, uses `fast-glob` to find files under `path.source`, copies them to the selected environment's `hostDesc`
5. Missing source folders are created automatically

## Creating Executable App

### Build the output (for development)

```bash
npm run build
# or
npm run package
```

This creates a `dist/` folder with:
- `befres.bat` — Windows launcher script
- `install-path.bat` — Adds `dist/befres-{version}/` to Windows USER PATH
- `install-path.ps1` — PowerShell version
- `src/` — TypeScript source files
- `prepare/` — YAML config template

### Publish as Global CLI (for production)

To install befres globally on any machine:

```bash
npm publish  # or share the package manually
# Then on any machine:
npm install -g befres
```

After installation, befres is available from any terminal:

```bash
befres --help
befres --version
befres mms -e w53
```

Or, for local testing without publishing:

1. Link the package globally: `npm link`
2. Or copy the `bin/befres.cjs` to a directory in your PATH

### Local Testing (without npm publish)

```bash
# Create a global link (run from package root)
npm link

# Now befres is available globally:
befres --help
befres mms -e w53
```
- `befres.bat` — Windows launcher script
- `install-path.bat` — Adds `dist/befres-{version}/` to Windows USER PATH (no Administrator needed)
- `install-path.ps1` — PowerShell version of install-path.bat
- `src/` — TypeScript source files
- `prepare/` — YAML config template
- `README.md` — Dist folder documentation

### Add befres to Windows PATH

Run (no Administrator needed — User PATH scope):

**Command Prompt:**
```cmd
dist\befres-1.0.0\install-path.bat
```

**PowerShell:**
```powershell
.\dist\befres-1.0.0\install-path.ps1
```

Then **restart your terminal** (cmd.exe or PowerShell) for the PATH change to take effect.

### Use befres from anywhere

After restart, run from any folder:
```cmd
befres --help
befres befres --help
befres mms -e w53
```

### Manual usage (without PATH)

```cmd
dist\befres.bat --help
dist\befres.bat befres --help
```

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm start` | Run the CLI |
| `npm run dev` | Run with auto-reload (watch mode) |
| `npm run setup:config` | Create config folder and copy template |
| `npm run build` | Build executable output to `dist/` folder |
| `npm run package` | Same as `npm run build` |

## Requirements

- Node.js >= 22.6.0 (for native TypeScript support)
- Dependencies: `commander`, `fast-glob`, `js-yaml`

## Example: Multiple Config Files

```
config/
├── mms.yml        → befres mms -e w53
├── sepanta.yaml   → befres sepanta -e i53
└── webapp.yml     → befres webapp -e production
```
