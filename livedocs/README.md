# LiveDocs

A CLI + local web dashboard that automatically monitors a codebase in real-time, generates and updates documentation as code changes, and serves it through an interactive local web UI.

## Quick Start

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Initialize LiveDocs on a project
npx tsx src/cli/index.ts init --dir /path/to/your/project

# Start watching + dashboard
npx tsx src/cli/index.ts watch --dir /path/to/your/project
```

The dashboard will open at `http://localhost:4040`.

## Requirements

- Node.js 18+
- An `ANTHROPIC_API_KEY` environment variable for doc generation

## CLI Commands

| Command | Description |
|---------|-------------|
| `livedocs init` | Scan codebase, generate baseline docs, store in `.livedocs/` |
| `livedocs watch` | Start file watcher + web dashboard |
| `livedocs generate [path]` | One-shot generation for a file or directory |
| `livedocs serve` | Start dashboard only (no watcher) |
| `livedocs status` | Show doc coverage stats |
| `livedocs search <query>` | Search across all generated docs |

## Architecture

```
src/
  cli/          Commander.js CLI entry point
  watcher/      chokidar-based file system watcher with debouncing
  parser/       Code parsing (TypeScript AST, Python regex, generic fallback)
  analyzer/     Dependency graph, change impact analysis, code structure
  generator/    Claude API doc generation with rate limiting and batching
  store/        SQLite (better-sqlite3) storage with FTS5 search
  server/       Express REST API + WebSocket for real-time updates
  dashboard/    React + Vite + TailwindCSS web dashboard
  utils/        Config, logging, rate limiting
```

## Dashboard Features

- **File tree sidebar** with color-coded documentation status
- **Markdown doc viewer** with syntax highlighting
- **Interactive dependency graph** (D3.js force-directed)
- **Full-text search** powered by SQLite FTS5
- **Change timeline** showing doc update history
- **Coverage report** with per-directory breakdown
- **Live indicator** with WebSocket real-time updates

## Configuration

Edit `livedocs.config.json` in your project root:

```json
{
  "watch": {
    "include": ["src/**/*"],
    "exclude": ["node_modules", "dist", ".livedocs"],
    "debounceMs": 300
  },
  "generation": {
    "model": "claude-sonnet-4-20250514",
    "maxApiCallsPerMinute": 10,
    "batchSize": 5,
    "generateExamples": true,
    "docTypes": ["overview", "functions", "relationships"]
  },
  "server": {
    "port": 4040,
    "openBrowserOnStart": true
  }
}
```

## Supported Languages

| Language | Parser | Capabilities |
|----------|--------|-------------|
| TypeScript/JavaScript | TypeScript Compiler API | Full AST: functions, classes, interfaces, types, imports |
| Python | Regex-based | Functions, classes, imports, docstrings |
| Go, Rust, Java, Ruby, C/C++ | Generic regex | Functions, classes/structs, imports |
