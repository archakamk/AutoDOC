import fs from 'node:fs';
/**
 * Regex-based fallback parser for languages not specifically supported.
 * Uses common patterns to detect functions, classes, and imports.
 */
export class GenericParser {
    parse(filePath) {
        const source = fs.readFileSync(filePath, 'utf-8');
        const lines = source.split('\n');
        const ext = filePath.split('.').pop()?.toLowerCase() ?? '';
        const language = extToLanguage(ext);
        const functions = [];
        const classes = [];
        const imports = [];
        const exports = [];
        // Language-specific function patterns
        const funcPatterns = [
            // Go: func Name(...)
            /^\s*func\s+(?:\(\w+\s+\*?\w+\)\s+)?(\w+)\s*\(([^)]*)\)/,
            // Rust: fn name(...)
            /^\s*(?:pub\s+)?(?:async\s+)?fn\s+(\w+)\s*(?:<[^>]*>)?\s*\(([^)]*)\)/,
            // Java/C#/Kotlin: modifiers type name(...)
            /^\s*(?:public|private|protected|static|final|override|suspend|abstract|virtual|\s)*\s+\w[\w<>\[\],\s]*\s+(\w+)\s*\(([^)]*)\)\s*[{:]/,
            // Ruby: def name
            /^\s*def\s+(?:self\.)?(\w+[?!=]?)\s*(?:\(([^)]*)\))?/,
            // C/C++: type name(...)
            /^(?!.*(?:if|for|while|switch|return|#))\s*[\w:*&<>\[\]]+\s+(\w+)\s*\(([^)]*)\)\s*[{;]/,
        ];
        // Class/struct patterns
        const classPatterns = [
            /^\s*(?:pub\s+)?(?:abstract\s+)?class\s+(\w+)/,
            /^\s*(?:pub\s+)?struct\s+(\w+)/,
            /^\s*(?:pub\s+)?(?:enum|trait|interface)\s+(\w+)/,
            /^\s*module\s+(\w+)/,
        ];
        // Import patterns
        const importPatterns = [
            /^\s*(?:use|require|include|import)\s+(.+)/,
            /^\s*#include\s+[<"](.+)[>"]/,
        ];
        let pendingComment = '';
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmed = line.trim();
            // Capture preceding comments
            if (trimmed.startsWith('//') || trimmed.startsWith('#') || trimmed.startsWith('--')) {
                pendingComment += (pendingComment ? '\n' : '') + trimmed.replace(/^[/#-]+\s?/, '');
                continue;
            }
            if (trimmed.startsWith('/*') || trimmed.startsWith('/**')) {
                const endIdx = source.indexOf('*/', source.indexOf(trimmed, sumLengths(lines, i)));
                if (endIdx > -1) {
                    const commentBlock = source.slice(source.indexOf(trimmed, sumLengths(lines, i)), endIdx + 2);
                    pendingComment = commentBlock
                        .replace(/^\/\*\*?\s*/g, '')
                        .replace(/\s*\*\/$/g, '')
                        .replace(/^\s*\*\s?/gm, '')
                        .trim();
                }
                continue;
            }
            // Check imports
            for (const pattern of importPatterns) {
                const match = trimmed.match(pattern);
                if (match) {
                    imports.push({ source: match[1].replace(/[;'"]/g, '').trim(), raw: trimmed });
                    break;
                }
            }
            // Check classes
            let matched = false;
            for (const pattern of classPatterns) {
                const match = trimmed.match(pattern);
                if (match) {
                    const name = match[1];
                    classes.push({
                        name,
                        kind: trimmed.includes('struct')
                            ? 'struct'
                            : trimmed.includes('enum')
                                ? 'enum'
                                : trimmed.includes('trait') || trimmed.includes('interface')
                                    ? 'interface'
                                    : 'class',
                        lineStart: i + 1,
                        lineEnd: i + 1,
                        comment: pendingComment,
                    });
                    exports.push(name);
                    matched = true;
                    break;
                }
            }
            if (!matched) {
                // Check functions
                for (const pattern of funcPatterns) {
                    const match = trimmed.match(pattern);
                    if (match) {
                        const name = match[1];
                        functions.push({
                            name,
                            signature: trimmed.slice(0, 120),
                            lineStart: i + 1,
                            lineEnd: i + 1,
                            comment: pendingComment,
                        });
                        exports.push(name);
                        break;
                    }
                }
            }
            // Reset pending comment on non-comment, non-empty lines
            if (trimmed !== '') {
                pendingComment = '';
            }
        }
        return { language, functions, classes, imports, exports };
    }
}
function extToLanguage(ext) {
    const map = {
        go: 'go',
        rs: 'rust',
        rb: 'ruby',
        java: 'java',
        kt: 'kotlin',
        c: 'c',
        cpp: 'cpp',
        h: 'c',
        hpp: 'cpp',
        cs: 'csharp',
        swift: 'swift',
        vue: 'vue',
        svelte: 'svelte',
        astro: 'astro',
    };
    return map[ext] ?? ext;
}
function sumLengths(lines, upTo) {
    let total = 0;
    for (let i = 0; i < upTo; i++) {
        total += lines[i].length + 1;
    }
    return total;
}
//# sourceMappingURL=genericParser.js.map