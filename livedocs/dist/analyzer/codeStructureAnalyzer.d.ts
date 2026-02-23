import { ParserFactory, type NormalizedStructure } from '../parser/parserFactory.js';
/** Enriched code structure with resolved import paths */
export interface AnalyzedStructure extends NormalizedStructure {
    filePath: string;
    relativePath: string;
    resolvedImports: Array<{
        source: string;
        resolvedPath: string;
        specifiers: string[];
    }>;
    exportCount: number;
    complexity: 'low' | 'medium' | 'high';
}
/**
 * Analyzes code structure by parsing files and resolving import paths
 * to absolute file system paths.
 */
export declare class CodeStructureAnalyzer {
    private parserFactory;
    constructor(parserFactory: ParserFactory);
    /** Analyzes a single file and returns enriched structure */
    analyze(filePath: string, projectRoot: string): AnalyzedStructure;
    /**
     * Resolves a relative import path to an absolute file path.
     * Returns empty string for external packages.
     */
    private resolveImportPath;
}
//# sourceMappingURL=codeStructureAnalyzer.d.ts.map