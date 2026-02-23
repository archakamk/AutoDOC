import Anthropic from '@anthropic-ai/sdk';
import { createLogger } from '../utils/logger.js';
import { RateLimiter } from '../utils/rateLimiter.js';
import type { LiveDocsConfig } from '../utils/config.js';
import { DocStore } from '../store/docStore.js';
import type { FileChange } from '../watcher/changeDetector.js';

const log = createLogger('changelog-gen');

/**
 * Auto-generates changelog entries from detected file changes.
 * Uses Claude to summarize what changed and why.
 */
export class ChangelogGenerator {
  private client: Anthropic;
  private rateLimiter: RateLimiter;

  constructor(
    private config: LiveDocsConfig,
    private store: DocStore
  ) {
    this.client = new Anthropic();
    this.rateLimiter = new RateLimiter(config.generation.maxApiCallsPerMinute);
  }

  /** Generates a changelog entry for a batch of file changes */
  async generateEntry(
    changes: FileChange[],
    affectedDocs: string[]
  ): Promise<{ summary: string; description: string }> {
    const changeList = changes
      .map((c) => `- ${c.type}: \`${c.path}\`${c.oldPath ? ` (renamed from \`${c.oldPath}\`)` : ''}`)
      .join('\n');

    const docList = affectedDocs.slice(0, 20).join(', ');

    // For small changes, generate a simple summary without API call
    if (changes.length <= 2 && affectedDocs.length <= 3) {
      const summary = this.generateSimpleSummary(changes);
      const description = `Files changed: ${changes.map((c) => c.path).join(', ')}. Documentation updated for: ${docList}`;

      this.store.addChangelogEntry(
        changes.map((c) => c.path),
        summary,
        description
      );

      return { summary, description };
    }

    // For larger changes, use Claude to generate a meaningful summary
    try {
      const prompt = `Summarize these code changes in one concise sentence for a changelog entry:

**Changes:**
${changeList}

**Documentation updated for:** ${docList}

Write a single-sentence summary that captures the essence of these changes. Be specific, not generic. Do not include markdown formatting.`;

      const response = await this.rateLimiter.execute(async () => {
        const result = await this.client.messages.create({
          model: this.config.generation.model,
          max_tokens: 200,
          messages: [{ role: 'user', content: prompt }],
        });
        return result.content
          .filter((block): block is Anthropic.TextBlock => block.type === 'text')
          .map((block) => block.text)
          .join('');
      });

      const summary = response.trim();
      const description = `${changeList}\n\nDocs updated: ${docList}`;

      this.store.addChangelogEntry(
        changes.map((c) => c.path),
        summary,
        description
      );

      return { summary, description };
    } catch (err) {
      log.warn('Failed to generate AI changelog, using simple summary', {
        error: String(err),
      });
      const summary = this.generateSimpleSummary(changes);
      this.store.addChangelogEntry(
        changes.map((c) => c.path),
        summary,
        ''
      );
      return { summary, description: '' };
    }
  }

  private generateSimpleSummary(changes: FileChange[]): string {
    const added = changes.filter((c) => c.type === 'add').length;
    const modified = changes.filter((c) => c.type === 'modify').length;
    const deleted = changes.filter((c) => c.type === 'delete').length;
    const renamed = changes.filter((c) => c.type === 'rename').length;

    const parts: string[] = [];
    if (added) parts.push(`${added} file(s) added`);
    if (modified) parts.push(`${modified} file(s) modified`);
    if (deleted) parts.push(`${deleted} file(s) deleted`);
    if (renamed) parts.push(`${renamed} file(s) renamed`);

    return parts.join(', ') || 'Documentation updated';
  }
}
