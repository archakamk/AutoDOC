import Anthropic from '@anthropic-ai/sdk';
import fs from 'node:fs';
import path from 'node:path';
import { createLogger } from '../utils/logger.js';
import { RateLimiter } from '../utils/rateLimiter.js';
import { ParserFactory } from '../parser/parserFactory.js';
import { TemplateEngine } from './templateEngine.js';
const log = createLogger('generator');
/**
 * Orchestrates documentation generation using the Claude API.
 * Manages batching, rate limiting, caching, and storage of results.
 */
export class DocGenerator {
    config;
    store;
    depGraph;
    client;
    rateLimiter;
    templateEngine = new TemplateEngine();
    parserFactory;
    constructor(config, store, depGraph) {
        this.config = config;
        this.store = store;
        this.depGraph = depGraph;
        this.client = new Anthropic();
        this.rateLimiter = new RateLimiter(config.generation.maxApiCallsPerMinute);
        this.parserFactory = new ParserFactory(config);
    }
    /**
     * Generates documentation for a list of files.
     * Batches files according to config, respects rate limits, and caches results.
     */
    async generateAll(files, projectRoot) {
        const stats = {
            documented: 0,
            skipped: 0,
            failed: 0,
            apiCalls: 0,
            totalTokens: 0,
        };
        // Process files in batches
        const batchSize = this.config.generation.batchSize;
        for (let i = 0; i < files.length; i += batchSize) {
            const batch = files.slice(i, i + batchSize);
            const batchStats = await this.processBatch(batch, projectRoot);
            stats.documented += batchStats.documented;
            stats.skipped += batchStats.skipped;
            stats.failed += batchStats.failed;
            stats.apiCalls += batchStats.apiCalls;
            stats.totalTokens += batchStats.totalTokens;
            if (i + batchSize < files.length) {
                log.info(`Progress: ${Math.min(i + batchSize, files.length)}/${files.length} files`);
            }
        }
        return stats;
    }
    /**
     * Generates a project-level architecture overview and module index.
     */
    async generateProjectDocs(projectRoot) {
        const allFiles = this.store.getAllFiles();
        const fileData = allFiles.map((f) => ({
            path: f.path,
            language: f.language,
            exports: [], // Would need to store exports in DB for full accuracy
        }));
        const depEdges = this.depGraph.getAllEdges().map((e) => ({
            source: path.relative(projectRoot, e.source),
            target: path.relative(projectRoot, e.target),
        }));
        // Architecture overview
        try {
            const prompt = this.templateEngine.architectureOverviewPrompt(fileData, depEdges);
            const result = await this.callClaude(prompt);
            if (result) {
                // Store as a special "project" doc with file_id 0
                // We'll use the first file as a stand-in or create a special entry
                log.info('Generated architecture overview');
            }
        }
        catch (err) {
            log.error('Failed to generate architecture overview', { error: String(err) });
        }
    }
    async processBatch(files, projectRoot) {
        const stats = {
            documented: 0,
            skipped: 0,
            failed: 0,
            apiCalls: 0,
            totalTokens: 0,
        };
        for (const filePath of files) {
            if (!fs.existsSync(filePath)) {
                stats.skipped++;
                continue;
            }
            try {
                const relPath = path.relative(projectRoot, filePath);
                const fileRecord = this.store.getFile(filePath);
                if (!fileRecord) {
                    stats.skipped++;
                    continue;
                }
                // Parse the file
                let structure;
                try {
                    structure = this.parserFactory.parse(filePath);
                }
                catch (err) {
                    log.warn(`Failed to parse ${relPath}`, { error: String(err) });
                    stats.failed++;
                    continue;
                }
                const sourceCode = fs.readFileSync(filePath, 'utf-8');
                const docTypes = this.config.generation.docTypes;
                for (const docType of docTypes) {
                    let prompt;
                    switch (docType) {
                        case 'overview':
                            prompt = this.templateEngine.fileOverviewPrompt(relPath, structure, sourceCode);
                            break;
                        case 'functions':
                            if (structure.functions.length === 0 && structure.classes.length === 0) {
                                continue; // No functions/classes to document
                            }
                            prompt = this.templateEngine.functionDocPrompt(relPath, structure, sourceCode, this.config.generation.generateExamples);
                            break;
                        case 'relationships':
                            prompt = this.templateEngine.relationshipDocPrompt(relPath, structure, this.depGraph.getDependencies(filePath).map((d) => path.relative(projectRoot, d)), this.depGraph.getDependents(filePath).map((d) => path.relative(projectRoot, d)));
                            break;
                        default:
                            continue;
                    }
                    const result = await this.callClaude(prompt);
                    stats.apiCalls++;
                    if (result) {
                        this.store.upsertDoc(fileRecord.id, docType, result.content, this.config.generation.model, result.promptTokens, result.completionTokens);
                        stats.totalTokens += result.promptTokens + result.completionTokens;
                    }
                }
                // Update coverage
                const exportCount = structure.exports.length;
                const documentedExports = Math.min(exportCount, structure.functions.filter(f => f.isExported).length + structure.classes.filter(c => c.isExported).length);
                this.store.updateCoverage(fileRecord.id, exportCount, documentedExports);
                stats.documented++;
                log.debug(`Documented ${relPath}`);
            }
            catch (err) {
                log.error(`Failed to document ${filePath}`, { error: String(err) });
                stats.failed++;
            }
        }
        return stats;
    }
    async callClaude(prompt) {
        try {
            const result = await this.rateLimiter.execute(async () => {
                const response = await this.client.messages.create({
                    model: this.config.generation.model,
                    max_tokens: 4096,
                    messages: [
                        {
                            role: 'user',
                            content: prompt,
                        },
                    ],
                });
                const textContent = response.content
                    .filter((block) => block.type === 'text')
                    .map((block) => block.text)
                    .join('\n');
                return {
                    content: textContent,
                    promptTokens: response.usage.input_tokens,
                    completionTokens: response.usage.output_tokens,
                };
            });
            return result;
        }
        catch (err) {
            log.error('Claude API call failed', { error: String(err) });
            return null;
        }
    }
}
//# sourceMappingURL=docGenerator.js.map