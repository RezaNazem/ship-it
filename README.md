# shipit CLI

A TypeScript CLI tool that copies files from a source folder to destination folders based on YAML configuration files.

## Project Structure

```
shipit/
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
│   │   └── shipit.ts     # Main shipit command logic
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
npm start -- --help
# or
node --experimental-strip-types src/index.ts --help

# Show version
npm start -- --version

# Run for mms config with w53 environment
npm start -- mms -e w53

# Run for mms config with i53 environment
npm start -- mms -e i53
```

## Dynamic Commands

Every `.yml` or `.yaml` file in the `config/` folder becomes a sub-command automatically:

| Config file | Command | Available environments |
|-------------|---------|----------------------|
| `config/mms.yml` | `shipit mms` | `-e w53`, `-e i53` |
| `config/sepanta.yaml` | `shipit sepanta` | `-e w53`, `-e i53` |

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

When you run `shipit mms -e w53`:

1. Reads `config/mms.yml`
2. Finds the `env` entry where `arg: w53` and gets its `hostDesc`
3. **UI files**: For each entry in `pattern.ui`, uses `fast-glob` to find files matching `include` (excluding `exclude`) under `path.source`, copies them to `path.uiDesc`
4. **Host files**: For each entry in `pattern.host`, uses `fast-glob` to find files under `path.source`, copies them to the selected environment's `hostDesc`
5. Missing source folders are created automatically

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm start` | Run the CLI |
| `npm run dev` | Run with auto-reload (watch mode) |
| `npm run setup:config` | Create config folder and copy template |

## Requirements

- Node.js >= 22.6.0 (for native TypeScript support)
- Dependencies: `commander`, `fast-glob`, `js-yaml`

## Example: Multiple Config Files

```
config/
├── mms.yml        → shipit mms -e w53
├── sepanta.yaml   → shipit sepanta -e i53
└── webapp.yml     → shipit webapp -e production
```
