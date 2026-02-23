import Anthropic from '@anthropic-ai/sdk';
import path from 'node:path';
import { createLogger } from '../utils/logger.js';
import { RateLimiter } from '../utils/rateLimiter.js';
import { TemplateEngine } from './templateEngine.js';
const log = createLogger('summary-gen');
/**
 * Generates project-level and module-level summary documentation.
 * Produces architecture overviews and module indices.
 */
export class SummaryGenerator {
    config;
    store;
    depGraph;
    client;
    rateLimiter;
    templateEngine = new TemplateEngine();
    constructor(config, store, depGraph) {
        this.config = config;
        this.store = store;
        this.depGraph = depGraph;
        this.client = new Anthropic();
        this.rateLimiter = new RateLimiter(config.generation.maxApiCallsPerMinute);
    }
    /** Generates the project architecture overview */
    async generateArchitectureOverview(projectRoot) {
        const allFiles = this.store.getAllFiles();
        const fileData = allFiles.map((f) => ({
            path: f.path,
            language: f.language,
            exports: [],
        }));
        const depEdges = this.depGraph.getAllEdges().map((e) => ({
            source: path.relative(projectRoot, e.source),
            target: path.relative(projectRoot, e.target),
        }));
        const prompt = this.templateEngine.architectureOverviewPrompt(fileData, depEdges);
        try {
            const content = await this.callClaude(prompt);
            if (content) {
                log.info('Generated architecture overview');
            }
            return content;
        }
        catch (err) {
            log.error('Failed to generate architecture overview', { error: String(err) });
            return null;
        }
    }
    /** Generates the module index */
    async generateModuleIndex() {
        const allFiles = this.store.getAllFiles();
        const fileData = allFiles.map((f) => ({
            path: f.path,
            language: f.language,
            exports: [],
        }));
        const prompt = this.templateEngine.moduleIndexPrompt(fileData);
        try {
            const content = await this.callClaude(prompt);
            if (content) {
                log.info('Generated module index');
            }
            return content;
        }
        catch (err) {
            log.error('Failed to generate module index', { error: String(err) });
            return null;
        }
    }
    /** Generates a summary for a specific directory */
    async generateDirectorySummary(dirPath, files) {
        const prompt = `Generate a brief summary (3-5 sentences) for this module/directory.

**Directory:** \`${dirPath}\`
**Files:**
${files.map((f) => `- \`${f.path}\` (${f.language})`).join('\n')}

Describe the directory's purpose and what it contains. Use Markdown.`;
        try {
            return await this.callClaude(prompt);
        }
        catch (err) {
            log.error(`Failed to generate summary for ${dirPath}`, { error: String(err) });
            return null;
        }
    }
    async callClaude(prompt) {
        try {
            return await this.rateLimiter.execute(async () => {
                const response = await this.client.messages.create({
                    model: this.config.generation.model,
                    max_tokens: 4096,
                    messages: [{ role: 'user', content: prompt }],
                });
                return response.content
                    .filter((block) => block.type === 'text')
                    .map((block) => block.text)
                    .join('\n');
            });
        }
        catch (err) {
            log.error('Claude API call failed', { error: String(err) });
            return null;
        }
    }
}
//# sourceMappingURL=summaryGenerator.js.map