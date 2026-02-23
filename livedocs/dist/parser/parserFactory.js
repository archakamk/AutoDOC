import path from 'node:path';
import { TypeScriptParser } from './typescriptParser.js';
import { PythonParser } from './pythonParser.js';
import { GenericParser } from './genericParser.js';
/**
 * Factory that returns the appropriate parser based on file extension
 * and configuration settings. Also normalizes results into a common format.
 */
export class ParserFactory {
    config;
    tsParser = new TypeScriptParser();
    pyParser = new PythonParser();
    genericParser = new GenericParser();
    constructor(config) {
        this.config = config;
    }
    /** Parses a file and returns a normalized structure */
    parse(filePath) {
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
    getParserType(ext) {
        const langMap = {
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
    normalizeTypeScript(result) {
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
    normalizePython(result) {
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
    normalizeGeneric(result) {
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
//# sourceMappingURL=parserFactory.js.map