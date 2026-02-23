import path from 'node:path';
import type { LiveDocsConfig } from '../utils/config.js';
import { TypeScriptParser, type TypeScriptFileStructure } from './typescriptParser.js';
import { PythonParser, type PythonFileStructure } from './pythonParser.js';
import { GenericParser, type GenericFileStructure } from './genericParser.js';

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
export class ParserFactory {
  private tsParser = new TypeScriptParser();
  private pyParser = new PythonParser();
  private genericParser = new GenericParser();

  constructor(private config: LiveDocsConfig) {}

  /** Parses a file and returns a normalized structure */
  parse(filePath: string): NormalizedStructure {
    const ext = path.extname(filePath).toLowerCase();
    const parserType = this.getParserType(ext);

    switch (parserType) {
      case 'typescript-ast':
        return this.normalizeTypeScript(this.tsParser.parse(filePath));
      case 'regex':
        if (ext === '.py') {
          return this.normalizePython(this.pyParser.parse(filePath));
        }
        return this.normalizeGeneric(this.genericParser.parse(filePath));
      case 'generic':
      default:
        return this.normalizeGeneric(this.genericParser.parse(filePath));
    }
  }

  private getParserType(ext: string): string {
    const langMap: Record<string, string> = {
      '.ts': 'typescript',
      '.tsx': 'typescript',
      '.js': 'typescript',
      '.jsx': 'typescript',
      '.mjs': 'typescript',
      '.cjs': 'typescript',
      '.py': 'python',
    };

    const language = langMap[ext];
    if (language && this.config.languages[language]) {
      return this.config.languages[language].parser;
    }
    return this.config.languages.default?.parser ?? 'generic';
  }

  private normalizeTypeScript(result: TypeScriptFileStructure): NormalizedStructure {
    return {
      language: result.language,
      functions: result.functions.map((f) => ({
        name: f.name,
        isExported: f.isExported,
        signature: `${f.isAsync ? 'async ' : ''}function ${f.name}(${f.parameters.map((p) => `${p.name}${p.optional ? '?' : ''}: ${p.type}`).join(', ')}): ${f.returnType}`,
        docComment: f.jsdoc,
        lineStart: f.lineStart,
        lineEnd: f.lineEnd,
      })),
      classes: result.classes.map((c) => ({
        name: c.name,
        isExported: c.isExported,
        methods: c.methods.map((m) => m.name),
        docComment: c.jsdoc,
        lineStart: c.lineStart,
        lineEnd: c.lineEnd,
      })),
      types: result.types.map((t) => ({
        name: t.name,
        kind: t.kind,
        definition: t.definition,
      })),
      imports: result.imports.map((i) => ({
        source: i.source,
        specifiers: i.specifiers,
      })),
      exports: result.exports,
    };
  }

  private normalizePython(result: PythonFileStructure): NormalizedStructure {
    return {
      language: result.language,
      functions: result.functions.map((f) => ({
        name: f.name,
        isExported: !f.name.startsWith('_'),
        signature: `${f.isAsync ? 'async ' : ''}def ${f.name}(${f.parameters.map((p) => `${p.name}${p.type ? ': ' + p.type : ''}`).join(', ')})${f.returnType ? ' -> ' + f.returnType : ''}`,
        docComment: f.docstring,
        lineStart: f.lineStart,
        lineEnd: f.lineEnd,
      })),
      classes: result.classes.map((c) => ({
        name: c.name,
        isExported: !c.name.startsWith('_'),
        methods: c.methods.map((m) => m.name),
        docComment: c.docstring,
        lineStart: c.lineStart,
        lineEnd: c.lineEnd,
      })),
      types: [],
      imports: result.imports.map((i) => ({
        source: i.source,
        specifiers: i.specifiers,
      })),
      exports: result.exports,
    };
  }

  private normalizeGeneric(result: GenericFileStructure): NormalizedStructure {
    return {
      language: result.language,
      functions: result.functions.map((f) => ({
        name: f.name,
        isExported: true,
        signature: f.signature,
        docComment: f.comment,
        lineStart: f.lineStart,
        lineEnd: f.lineEnd,
      })),
      classes: result.classes.map((c) => ({
        name: c.name,
        isExported: true,
        methods: [],
        docComment: c.comment,
        lineStart: c.lineStart,
        lineEnd: c.lineEnd,
      })),
      types: [],
      imports: result.imports.map((i) => ({
        source: i.source,
        specifiers: [],
      })),
      exports: result.exports,
    };
  }
}
