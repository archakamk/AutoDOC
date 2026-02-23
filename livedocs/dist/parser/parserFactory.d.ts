import type { LiveDocsConfig } from '../utils/config.js';
import { type TypeScriptFileStructure } from './typescriptParser.js';
import { type PythonFileStructure } from './pythonParser.js';
import { type GenericFileStructure } from './genericParser.js';
/** Union type of all parser results */
export type ParseResult = TypeScriptFileStructure | PythonFileStructure | GenericFileStructure;
/** Normalized code structure used by the rest of the system */
export interface NormalizedStructure {
    language: string;
    functions: Array<{
        name: string;
        isExported: boolean;
        signature: string;
        docComment: string;
        lineStart: number;
        lineEnd: number;
    }>;
    classes: Array<{
        name: string;
        isExported: boolean;
        methods: string[];
        docComment: string;
        lineStart: number;
        lineEnd: number;
    }>;
    types: Array<{
        name: string;
        kind: string;
        definition: string;
    }>;
    imports: Array<{
        source: string;
        specifiers: string[];
    }>;
    exports: string[];
}
/**
 * Factory that returns the appropriate parser based on file extension
 * and configuration settings. Also normalizes results into a common format.
 */
export declare class ParserFactory {
    private config;
    private tsParser;
    private pyParser;
    private genericParser;
    constructor(config: LiveDocsConfig);
    /** Parses a file and returns a normalized structure */
    parse(filePath: string): NormalizedStructure;
    private getParserType;
    private normalizeTypeScript;
    private normalizePython;
    private normalizeGeneric;
}
//# sourceMappingURL=parserFactory.d.ts.map