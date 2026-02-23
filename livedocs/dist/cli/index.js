#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import path from 'node:path';
import fs from 'node:fs';
import { loadConfig, writeDefaultConfig, ensureLiveDocsDir, findConfigPath } from '../utils/config.js';
import { createLogger, setLogLevel, LogLevel } from '../utils/logger.js';
import { DocStore } from '../store/docStore.js';
import { CodebaseSnapshot } from '../store/codebaseSnapshot.js';
import { FileWatcher } from '../watcher/fileWatcher.js';
import { ParserFactory } from '../parser/parserFactory.js';
import { CodeStructureAnalyzer } from '../analyzer/codeStructureAnalyzer.js';
import { DependencyGraph } from '../analyzer/dependencyGraph.js';
import { ChangeImpactAnalyzer } from '../analyzer/changeImpactAnalyzer.js';
import { DocGenerator } from '../generator/docGenerator.js';
import { createApp } from '../server/app.js';
import { WebSocketServer as LiveDocsWSServer } from '../server/websocket.js';
import open from 'open';
const log = createLogger('cli');
const program = new Command();
program
    .name('livedocs')
    .description('Live Documentation Tool — auto-generates and updates docs as code changes')
    .version('1.0.0')
    .option('-v, --verbose', 'Enable verbose logging')
    .hook('preAction', (thisCommand) => {
    if (thisCommand.opts().verbose) {
        setLogLevel(LogLevel.DEBUG);
    }
});
program
    .command('init')
    .description('Initialize LiveDocs in the current project')
    .option('-d, --dir <path>', 'Project root directory', process.cwd())
    .action(async (opts) => {
    const projectRoot = path.resolve(opts.dir);
    log.info('Initializing LiveDocs', { projectRoot });
    // Write config if it doesn't exist
    const existingConfig = findConfigPath(projectRoot);
    if (!existingConfig) {
        const configPath = writeDefaultConfig(projectRoot);
        log.info(`Created config file: ${configPath}`);
    }
    else {
        log.info('Config file already exists, using existing');
    }
    // Ensure .livedocs directory
    ensureLiveDocsDir(projectRoot);
    const config = loadConfig(projectRoot);
    const store = new DocStore(projectRoot);
    store.initialize();
    // Initial scan
    console.log(chalk.bold('\nScanning codebase...\n'));
    const snapshot = new CodebaseSnapshot(projectRoot, config);
    const files = await snapshot.scan();
    console.log(chalk.gray(`  Found ${files.length} source files`));
    // Parse all files
    const parserFactory = new ParserFactory(config);
    const structureAnalyzer = new CodeStructureAnalyzer(parserFactory);
    const depGraph = new DependencyGraph();
    let parsedCount = 0;
    for (const filePath of files) {
        try {
            const structure = structureAnalyzer.analyze(filePath, projectRoot);
            const hash = snapshot.computeHash(filePath);
            store.upsertFile(filePath, hash, structure.language);
            depGraph.addFile(filePath, structure.imports);
            parsedCount++;
        }
        catch (err) {
            log.warn(`Failed to parse ${filePath}`, { error: String(err) });
        }
    }
    // Persist dependency graph
    store.syncDependencies(depGraph.getAllEdges());
    console.log(chalk.gray(`  Parsed ${parsedCount} files`));
    console.log(chalk.gray(`  Built dependency graph with ${depGraph.nodeCount} nodes, ${depGraph.edgeCount} edges`));
    // Generate documentation via Claude API
    console.log(chalk.bold('\nGenerating documentation...\n'));
    const generator = new DocGenerator(config, store, depGraph);
    const stats = await generator.generateAll(files, projectRoot);
    console.log(chalk.green('\nInitialization complete!\n'));
    console.log(`  ${chalk.bold(String(files.length))} files scanned`);
    console.log(`  ${chalk.bold(String(stats.documented))} files documented`);
    console.log(`  ${chalk.bold(String(stats.apiCalls))} API calls made`);
    console.log(`  ${chalk.bold(String(stats.totalTokens))} tokens used`);
    console.log(`\n  Run ${chalk.cyan('livedocs watch')} to start monitoring for changes.`);
});
program
    .command('watch')
    .description('Start file watcher and web dashboard')
    .option('-d, --dir <path>', 'Project root directory', process.cwd())
    .option('-p, --port <number>', 'Dashboard port')
    .action(async (opts) => {
    const projectRoot = path.resolve(opts.dir);
    const config = loadConfig(projectRoot);
    if (opts.port)
        config.server.port = parseInt(opts.port, 10);
    const store = new DocStore(projectRoot);
    store.initialize();
    const snapshot = new CodebaseSnapshot(projectRoot, config);
    const parserFactory = new ParserFactory(config);
    const structureAnalyzer = new CodeStructureAnalyzer(parserFactory);
    const depGraph = new DependencyGraph();
    const changeImpactAnalyzer = new ChangeImpactAnalyzer(depGraph);
    const generator = new DocGenerator(config, store, depGraph);
    // Rebuild dependency graph from stored data
    depGraph.loadFromEdges(store.getAllDependencies());
    // Start web server
    const app = createApp(store, depGraph, projectRoot);
    const server = app.listen(config.server.port, () => {
        log.info(`Dashboard running at http://localhost:${config.server.port}`);
    });
    // Start WebSocket
    const wsServer = new LiveDocsWSServer(server);
    // Start file watcher
    const watcher = new FileWatcher(projectRoot, config, async (changes) => {
        log.info(`Processing ${changes.length} file change(s)`);
        const affectedFiles = new Set();
        for (const change of changes) {
            if (change.type === 'delete') {
                store.deleteFile(change.path);
                depGraph.removeFile(change.path);
                continue;
            }
            try {
                const structure = structureAnalyzer.analyze(change.path, projectRoot);
                const hash = snapshot.computeHash(change.path);
                store.upsertFile(change.path, hash, structure.language);
                depGraph.addFile(change.path, structure.imports);
                affectedFiles.add(change.path);
                // Find impacted files
                const impacted = changeImpactAnalyzer.getImpactedFiles(change.path);
                for (const f of impacted)
                    affectedFiles.add(f);
            }
            catch (err) {
                log.warn(`Failed to process ${change.path}`, { error: String(err) });
            }
        }
        if (affectedFiles.size > 0) {
            // Regenerate docs for affected files
            const stats = await generator.generateAll([...affectedFiles], projectRoot);
            // Update dependencies
            store.syncDependencies(depGraph.getAllEdges());
            // Generate changelog entry
            const changedPaths = changes.map((c) => c.path);
            store.addChangelogEntry(changedPaths, `Updated docs for ${affectedFiles.size} file(s)`);
            // Push update via WebSocket
            wsServer.broadcast({
                type: 'docs-updated',
                files: [...affectedFiles],
                timestamp: new Date().toISOString(),
                stats,
            });
            log.info(`Documentation updated`, {
                filesChanged: changes.length,
                docsRegenerated: affectedFiles.size,
                apiCalls: stats.apiCalls,
            });
        }
    });
    watcher.start();
    log.info('File watcher started');
    if (config.server.openBrowserOnStart) {
        await open(`http://localhost:${config.server.port}`);
    }
    console.log(chalk.green(`\nLiveDocs is running!`));
    console.log(chalk.gray(`  Dashboard: http://localhost:${config.server.port}`));
    console.log(chalk.gray(`  Watching for changes...`));
    console.log(chalk.gray(`  Press Ctrl+C to stop.\n`));
    // Graceful shutdown
    const shutdown = () => {
        console.log(chalk.yellow('\nShutting down...'));
        watcher.stop();
        wsServer.close();
        server.close();
        store.close();
        process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
});
program
    .command('generate [path]')
    .description('Generate documentation for a specific file or directory')
    .option('-d, --dir <path>', 'Project root directory', process.cwd())
    .action(async (targetPath, opts) => {
    const projectRoot = path.resolve(opts.dir);
    const config = loadConfig(projectRoot);
    const store = new DocStore(projectRoot);
    store.initialize();
    const snapshot = new CodebaseSnapshot(projectRoot, config);
    const parserFactory = new ParserFactory(config);
    const structureAnalyzer = new CodeStructureAnalyzer(parserFactory);
    const depGraph = new DependencyGraph();
    depGraph.loadFromEdges(store.getAllDependencies());
    const generator = new DocGenerator(config, store, depGraph);
    let files;
    if (targetPath) {
        const resolved = path.resolve(projectRoot, targetPath);
        if (fs.statSync(resolved).isDirectory()) {
            const subSnapshot = new CodebaseSnapshot(resolved, config);
            files = await subSnapshot.scan();
        }
        else {
            files = [resolved];
        }
    }
    else {
        files = await snapshot.scan();
    }
    // Parse and analyze
    for (const filePath of files) {
        try {
            const structure = structureAnalyzer.analyze(filePath, projectRoot);
            const hash = snapshot.computeHash(filePath);
            store.upsertFile(filePath, hash, structure.language);
            depGraph.addFile(filePath, structure.imports);
        }
        catch (err) {
            log.warn(`Failed to parse ${filePath}`, { error: String(err) });
        }
    }
    console.log(chalk.bold(`Generating docs for ${files.length} file(s)...\n`));
    const stats = await generator.generateAll(files, projectRoot);
    console.log(chalk.green('\nDone!'));
    console.log(`  ${chalk.bold(String(stats.documented))} files documented`);
    console.log(`  ${chalk.bold(String(stats.apiCalls))} API calls made`);
    store.close();
});
program
    .command('serve')
    .description('Start the web dashboard (no watcher)')
    .option('-d, --dir <path>', 'Project root directory', process.cwd())
    .option('-p, --port <number>', 'Dashboard port')
    .action(async (opts) => {
    const projectRoot = path.resolve(opts.dir);
    const config = loadConfig(projectRoot);
    if (opts.port)
        config.server.port = parseInt(opts.port, 10);
    const store = new DocStore(projectRoot);
    store.initialize();
    const depGraph = new DependencyGraph();
    depGraph.loadFromEdges(store.getAllDependencies());
    const app = createApp(store, depGraph, projectRoot);
    const server = app.listen(config.server.port, () => {
        console.log(chalk.green(`Dashboard running at http://localhost:${config.server.port}`));
    });
    if (config.server.openBrowserOnStart) {
        await open(`http://localhost:${config.server.port}`);
    }
    const shutdown = () => {
        server.close();
        store.close();
        process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
});
program
    .command('status')
    .description('Show documentation coverage statistics')
    .option('-d, --dir <path>', 'Project root directory', process.cwd())
    .action((opts) => {
    const projectRoot = path.resolve(opts.dir);
    const store = new DocStore(projectRoot);
    store.initialize();
    const stats = store.getStats();
    console.log(chalk.bold('\nLiveDocs Status\n'));
    console.log(`  Total files:       ${chalk.bold(String(stats.totalFiles))}`);
    console.log(`  Documented files:  ${chalk.bold(chalk.green(String(stats.documentedFiles)))}`);
    console.log(`  Stale docs:        ${chalk.bold(chalk.yellow(String(stats.staleFiles)))}`);
    console.log(`  Undocumented:      ${chalk.bold(chalk.red(String(stats.undocumentedFiles)))}`);
    console.log(`  Coverage:          ${chalk.bold(stats.coveragePercent.toFixed(1) + '%')}`);
    console.log(`  Last update:       ${chalk.gray(stats.lastUpdate || 'Never')}`);
    console.log();
    store.close();
});
program
    .command('search <query>')
    .description('Search across all generated documentation')
    .option('-d, --dir <path>', 'Project root directory', process.cwd())
    .option('-l, --limit <number>', 'Max results', '20')
    .action((query, opts) => {
    const projectRoot = path.resolve(opts.dir);
    const store = new DocStore(projectRoot);
    store.initialize();
    const results = store.search(query, parseInt(opts.limit, 10));
    if (results.length === 0) {
        console.log(chalk.yellow(`\nNo results found for "${query}"\n`));
    }
    else {
        console.log(chalk.bold(`\nFound ${results.length} result(s) for "${query}":\n`));
        for (const result of results) {
            console.log(chalk.cyan(`  ${result.filePath}`));
            console.log(chalk.gray(`    Type: ${result.docType} | Score: ${result.score.toFixed(2)}`));
            console.log(chalk.white(`    ${result.snippet}`));
            console.log();
        }
    }
    store.close();
});
program.parse();
//# sourceMappingURL=index.js.map