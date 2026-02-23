import path from 'node:path';
import fs from 'node:fs';
import { ParserFactory, type NormalizedStructure } from '../parser/parserFactory.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('structure-analyzer');

/** Enriched code structure with resolved import paths */
export interface AnalyzedStructure extends NormalizedStructure {
  filePath: string;
  relativePath: string;
  resolvedImports: Array<{ source: string; resolvedPath: string; specifiers: string[] }>;
  exportCount: number;
  complexity: 'low' | 'medium' | 'high';
}

/**
 * Analyzes code structure by parsing files and resolving import paths
 * to absolute file system paths.
 */
export class CodeStructureAnalyzer {
  constructor(private parserFactory: ParserFactory) {}

  /** Analyzes a single file and returns enriched structure */
  analyze(filePath: string, projectRoot: string): AnalyzedStructure {
    const structure = this.parserFactory.parse(filePath);
    const relativePath = path.relative(projectRoot, filePath);

    // Resolve import paths
    const resolvedImports = structure.imports
      .map((imp) => {
        const resolvedPath = this.resolveImportPath(imp.source, filePath, projectRoot);
        return {
          source: imp.source,
          resolvedPath,
          specifiers: imp.specifiers,
        };
      })
      .filter((imp) => imp.resolvedPath !== ''); // Filter out external packages

    // Compute complexity estimate
    const totalItems = structure.functions.length + structure.classes.length + structure.types.length;
    const complexity: AnalyzedStructure['complexity'] =
      totalItems > 15 ? 'high' : totalItems > 5 ? 'medium' : 'low';

    return {
      ...structure,
      filePath,
      relativePath,
      resolvedImports,
      exportCount: structure.exports.length,
      complexity,
    };
  }

  /**
   * Resolves a relative import path to an absolute file path.
   * Returns empty string for external packages.
   */
  private resolveImportPath(importSource: string, fromFile: string, projectRoot: string): string {
    // Skip external packages
    if (!importSource.startsWith('.') && !importSource.startsWith('/')) {
      return '';
    }

    const dir = path.dirname(fromFile);
    let resolved = path.resolve(dir, importSource);

    // Try common extensions
    const extensions = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.py', ''];
    for (const ext of extensions) {
      const candidate = resolved + ext;
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return candidate;
      }
    }

    // Try index files
    for (const ext of extensions) {
      const candidate = path.join(resolved, `index${ext}`);
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }

    log.debug(`Could not resolve import: ${importSource} from ${fromFile}`);
    return '';
  }
}
