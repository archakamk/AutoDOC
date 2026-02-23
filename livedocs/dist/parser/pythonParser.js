import fs from 'node:fs';
/**
 * Regex-based Python parser that extracts functions, classes, imports, and docstrings.
 * Not a full AST parser, but sufficient for documentation generation.
 */
export class PythonParser {
    parse(filePath) {
        const source = fs.readFileSync(filePath, 'utf-8');
        const lines = source.split('\n');
        const functions = [];
        const classes = [];
        const imports = [];
        const exports = [];
        // Module docstring (first string literal)
        const moduleDocstring = this.extractModuleDocstring(lines);
        // Parse imports
        this.parseImports(lines, imports);
        // Parse __all__ for exports
        const allExports = this.parseAllExports(source);
        if (allExports)
            exports.push(...allExports);
        // Parse classes and functions
        this.parseStructures(lines, functions, classes, exports);
        return { language: 'python', functions, classes, imports, moduleDocstring, exports };
    }
    extractModuleDocstring(lines) {
        for (let i = 0; i < lines.length; i++) {
            const trimmed = lines[i].trim();
            if (trimmed === '' || trimmed.startsWith('#'))
                continue;
            if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
                const quote = trimmed.slice(0, 3);
                if (trimmed.endsWith(quote) && trimmed.length > 6) {
                    return trimmed.slice(3, -3).trim();
                }
                // Multi-line docstring
                const docLines = [trimmed.slice(3)];
                for (let j = i + 1; j < lines.length; j++) {
                    if (lines[j].includes(quote)) {
                        docLines.push(lines[j].slice(0, lines[j].indexOf(quote)));
                        return docLines.join('\n').trim();
                    }
                    docLines.push(lines[j]);
                }
            }
            break; // Not a docstring
        }
        return '';
    }
    parseImports(lines, imports) {
        const importRe = /^import\s+(\S+)(?:\s+as\s+\S+)?$/;
        const fromImportRe = /^from\s+(\S+)\s+import\s+(.+)$/;
        for (const line of lines) {
            const trimmed = line.trim();
            let match = trimmed.match(importRe);
            if (match) {
                imports.push({ source: match[1], specifiers: [match[1]], isFrom: false });
                continue;
            }
            match = trimmed.match(fromImportRe);
            if (match) {
                const source = match[1];
                const specs = match[2]
                    .split(',')
                    .map((s) => s.trim().split(/\s+as\s+/)[0])
                    .filter(Boolean);
                imports.push({ source, specifiers: specs, isFrom: true });
            }
        }
    }
    parseAllExports(source) {
        const match = source.match(/__all__\s*=\s*\[([^\]]+)\]/);
        if (!match)
            return null;
        return match[1]
            .split(',')
            .map((s) => s.trim().replace(/['"]/g, ''))
            .filter(Boolean);
    }
    parseStructures(lines, functions, classes, exports) {
        const funcRe = /^(\s*)(async\s+)?def\s+(\w+)\s*\(([^)]*)\)(?:\s*->\s*(.+))?\s*:/;
        const classRe = /^(\s*)class\s+(\w+)(?:\(([^)]*)\))?\s*:/;
        const decoratorRe = /^(\s*)@(\w[\w.]*(?:\([^)]*\))?)/;
        let currentClass = null;
        let classIndent = 0;
        let pendingDecorators = [];
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmed = line.trimEnd();
            // Decorators
            const decMatch = trimmed.match(decoratorRe);
            if (decMatch) {
                pendingDecorators.push(decMatch[2]);
                continue;
            }
            // Class definition
            const classMatch = trimmed.match(classRe);
            if (classMatch) {
                const indent = classMatch[1].length;
                if (indent === 0) {
                    // Top-level class
                    const name = classMatch[2];
                    const bases = classMatch[3]
                        ? classMatch[3].split(',').map((b) => b.trim()).filter(Boolean)
                        : [];
                    const docstring = this.extractDocstring(lines, i + 1, indent + 4);
                    const lineEnd = this.findBlockEnd(lines, i, indent);
                    currentClass = {
                        name,
                        bases,
                        methods: [],
                        docstring,
                        decorators: pendingDecorators,
                        lineStart: i + 1,
                        lineEnd: lineEnd + 1,
                    };
                    classIndent = indent;
                    classes.push(currentClass);
                    if (!name.startsWith('_'))
                        exports.push(name);
                    pendingDecorators = [];
                    continue;
                }
            }
            // Function definition
            const funcMatch = trimmed.match(funcRe);
            if (funcMatch) {
                const indent = funcMatch[1].length;
                const isAsync = !!funcMatch[2];
                const name = funcMatch[3];
                const paramStr = funcMatch[4];
                const returnType = funcMatch[5]?.trim() ?? '';
                const docstring = this.extractDocstring(lines, i + 1, indent + 4);
                const lineEnd = this.findBlockEnd(lines, i, indent);
                const parameters = this.parseParams(paramStr);
                const func = {
                    name,
                    isAsync,
                    isMethod: currentClass !== null && indent > classIndent,
                    parameters,
                    returnType,
                    docstring,
                    decorators: pendingDecorators,
                    lineStart: i + 1,
                    lineEnd: lineEnd + 1,
                };
                if (currentClass && indent > classIndent) {
                    currentClass.methods.push(func);
                }
                else {
                    functions.push(func);
                    if (!name.startsWith('_'))
                        exports.push(name);
                }
                pendingDecorators = [];
                continue;
            }
            // Reset class context if we're back at top level
            if (currentClass && trimmed !== '' && !trimmed.startsWith(' ') && !trimmed.startsWith('\t')) {
                currentClass = null;
            }
            // Clear decorators if the next line isn't a def or class
            if (pendingDecorators.length > 0 && !decMatch && !classMatch && !funcMatch) {
                pendingDecorators = [];
            }
        }
    }
    parseParams(paramStr) {
        if (!paramStr.trim())
            return [];
        return paramStr
            .split(',')
            .map((p) => p.trim())
            .filter((p) => p && p !== 'self' && p !== 'cls')
            .map((p) => {
            let name = p;
            let type = '';
            let defaultVal;
            // Handle default values
            if (p.includes('=')) {
                const [left, right] = p.split('=').map((s) => s.trim());
                name = left;
                defaultVal = right;
            }
            // Handle type annotations
            if (name.includes(':')) {
                const [n, t] = name.split(':').map((s) => s.trim());
                name = n;
                type = t;
            }
            // Remove * and ** prefixes for display
            name = name.replace(/^\*{1,2}/, '');
            return { name, type, default: defaultVal };
        });
    }
    extractDocstring(lines, startLine, minIndent) {
        for (let i = startLine; i < Math.min(startLine + 3, lines.length); i++) {
            const trimmed = lines[i].trim();
            if (trimmed === '')
                continue;
            if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
                const quote = trimmed.slice(0, 3);
                if (trimmed.endsWith(quote) && trimmed.length > 6) {
                    return trimmed.slice(3, -3).trim();
                }
                const docLines = [trimmed.slice(3)];
                for (let j = i + 1; j < lines.length; j++) {
                    if (lines[j].includes(quote)) {
                        docLines.push(lines[j].slice(0, lines[j].indexOf(quote)));
                        return docLines.join('\n').trim();
                    }
                    docLines.push(lines[j]);
                }
            }
            break;
        }
        return '';
    }
    findBlockEnd(lines, startLine, baseIndent) {
        for (let i = startLine + 1; i < lines.length; i++) {
            const line = lines[i];
            if (line.trim() === '')
                continue;
            const indent = line.length - line.trimStart().length;
            if (indent <= baseIndent)
                return i - 1;
        }
        return lines.length - 1;
    }
}
//# sourceMappingURL=pythonParser.js.map