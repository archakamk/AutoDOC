import type { NormalizedStructure } from '../parser/parserFactory.js';
/** Generates structured prompts for Claude based on doc type and code structure */
export declare class TemplateEngine {
    /**
     * Generates a prompt for file overview documentation.
     * Produces a 2-3 sentence summary of the file's purpose and key exports.
     */
    fileOverviewPrompt(filePath: string, structure: NormalizedStructure, sourceCode: string): string;
    /**
     * Generates a prompt for detailed function/class documentation.
     * Documents each exported function/class with params, return values, and examples.
     */
    functionDocPrompt(filePath: string, structure: NormalizedStructure, sourceCode: string, generateExamples: boolean): string;
    /**
     * Generates a prompt for module relationship documentation.
     * Describes how the file fits into the broader codebase.
     */
    relationshipDocPrompt(filePath: string, structure: NormalizedStructure, dependsOn: string[], dependedBy: string[]): string;
    /**
     * Generates a prompt for a project-level architecture overview.
     */
    architectureOverviewPrompt(files: Array<{
        path: string;
        language: string;
        exports: string[];
    }>, depEdges: Array<{
        source: string;
        target: string;
    }>): string;
    /**
     * Generates a prompt for a module index.
     */
    moduleIndexPrompt(files: Array<{
        path: string;
        language: string;
        exports: string[];
    }>): string;
}
//# sourceMappingURL=templateEngine.d.ts.map