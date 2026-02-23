import Anthropic from '@anthropic-ai/sdk';
import path from 'node:path';
import { createLogger } from '../utils/logger.js';
import { RateLimiter } from '../utils/rateLimiter.js';
import type { LiveDocsConfig } from '../utils/config.js';
import { DocStore } from '../store/docStore.js';
import { DependencyGraph } from '../analyzer/dependencyGraph.js';
import { TemplateEngine } from './templateEngine.js';

const log = createLogger('summary-gen');

/**
 * Generates project-level and module-level summary documentation.
 * Produces architecture overviews and module indices.
 */
export class SummaryGenerator {
  private client: Anthropic;
  private rateLimiter: RateLimiter;
  private templateEngine = new TemplateEngine();

  constructor(
    private config: LiveDocsConfig,
    private store: DocStore,
    private depGraph: DependencyGraph
  ) {
    this.client = new Anthropic();
    this.rateLimiter = new RateLimiter(config.generation.maxApiCallsPerMinute);
  }

  /** Generates the project architecture overview */
  async generateArchitectureOverview(projectRoot: string): Promise<string | null> {
    const allFiles = this.store.getAllFiles();
    const fileData = allFiles.map((f) => ({
      path: f.path,
      language: f.language,
      exports: [] as string[],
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
    } catch (err) {
      log.error('Failed to generate architecture overview', { error: String(err) });
      return null;
    }
  }

  /** Generates the module index */
  async generateModuleIndex(): Promise<string | null> {
    const allFiles = this.store.getAllFiles();
    const fileData = allFiles.map((f) => ({
      path: f.path,
      language: f.language,
      exports: [] as string[],
    }));

    const prompt = this.templateEngine.moduleIndexPrompt(fileData);

    try {
      const content = await this.callClaude(prompt);
      if (content) {
        log.info('Generated module index');
      }
      return content;
    } catch (err) {
      log.error('Failed to generate module index', { error: String(err) });
      return null;
    }
  }

  /** Generates a summary for a specific directory */
  async generateDirectorySummary(
    dirPath: string,
    files: Array<{ path: string; language: string }>
  ): Promise<string | null> {
    const prompt = `Generate a brief summary (3-5 sentences) for this module/directory.

**Directory:** \`${dirPath}\`
**Files:**
${files.map((f) => `- \`${f.path}\` (${f.language})`).join('\n')}

Describe the directory's purpose and what it contains. Use Markdown.`;

    try {
      return await this.callClaude(prompt);
    } catch (err) {
      log.error(`Failed to generate summary for ${dirPath}`, { error: String(err) });
      return null;
    }
  }

  private async callClaude(prompt: string): Promise<string | null> {
    try {
      return await this.rateLimiter.execute(async () => {
        const response = await this.client.messages.create({
          model: this.config.generation.model,
          max_tokens: 4096,
          messages: [{ role: 'user', content: prompt }],
        });

        return response.content
          .filter((block): block is Anthropic.TextBlock => block.type === 'text')
          .map((block) => block.text)
          .join('\n');
      });
    } catch (err) {
      log.error('Claude API call failed', { error: String(err) });
      return null;
    }
  }
}
