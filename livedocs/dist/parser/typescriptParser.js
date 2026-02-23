import ts from 'typescript';
import fs from 'node:fs';
/**
 * Parses TypeScript and JavaScript files using the TypeScript Compiler API.
 * Extracts functions, classes, interfaces, types, imports, and exports.
 */
export class TypeScriptParser {
    /** Parses a file and returns its complete structure */
    parse(filePath) {
        const source = fs.readFileSync(filePath, 'utf-8');
        const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, filePath.endsWith('.tsx') || filePath.endsWith('.jsx')
            ? ts.ScriptKind.TSX
            : ts.ScriptKind.TS);
        const functions = [];
        const classes = [];
        const types = [];
        const imports = [];
        const exports = [];
        let moduleDoc = '';
        // Get leading comment as module doc
        const leadingComments = ts.getLeadingCommentRanges(source, 0);
        if (leadingComments && leadingComments.length > 0) {
            const firstComment = source.slice(leadingComments[0].pos, leadingComments[0].end);
            if (firstComment.startsWith('/**')) {
                moduleDoc = cleanJsDoc(firstComment);
            }
        }
        const visit = (node) => {
            // Import declarations
            if (ts.isImportDeclaration(node)) {
                const imp = parseImport(node);
                if (imp)
                    imports.push(imp);
            }
            // Function declarations
            if (ts.isFunctionDeclaration(node) && node.name) {
                const isExported = hasExportModifier(node);
                functions.push(parseFunction(node, sourceFile, isExported));
                if (isExported)
                    exports.push(node.name.text);
            }
            // Variable statements (arrow functions, const exports)
            if (ts.isVariableStatement(node)) {
                const isExported = hasExportModifier(node);
                for (const decl of node.declarationList.declarations) {
                    if (ts.isIdentifier(decl.name) && decl.initializer) {
                        if (ts.isArrowFunction(decl.initializer) ||
                            ts.isFunctionExpression(decl.initializer)) {
                            functions.push(parseArrowFunction(decl, sourceFile, isExported));
                            if (isExported)
                                exports.push(decl.name.text);
                        }
                    }
                }
            }
            // Class declarations
            if (ts.isClassDeclaration(node) && node.name) {
                const isExported = hasExportModifier(node);
                classes.push(parseClass(node, sourceFile, isExported));
                if (isExported)
                    exports.push(node.name.text);
            }
            // Interface declarations
            if (ts.isInterfaceDeclaration(node)) {
                const isExported = hasExportModifier(node);
                types.push({
                    name: node.name.text,
                    kind: 'interface',
                    isExported,
                    definition: node.getText(sourceFile).slice(0, 500),
                    jsdoc: getJsDoc(node, sourceFile),
                    lineStart: sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1,
                });
                if (isExported)
                    exports.push(node.name.text);
            }
            // Type alias declarations
            if (ts.isTypeAliasDeclaration(node)) {
                const isExported = hasExportModifier(node);
                types.push({
                    name: node.name.text,
                    kind: 'type',
                    isExported,
                    definition: node.getText(sourceFile).slice(0, 500),
                    jsdoc: getJsDoc(node, sourceFile),
                    lineStart: sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1,
                });
                if (isExported)
                    exports.push(node.name.text);
            }
            // Export declarations (re-exports)
            if (ts.isExportDeclaration(node)) {
                if (node.exportClause && ts.isNamedExports(node.exportClause)) {
                    for (const el of node.exportClause.elements) {
                        exports.push(el.name.text);
                    }
                }
            }
            ts.forEachChild(node, visit);
        };
        ts.forEachChild(sourceFile, visit);
        return { language: 'typescript', functions, classes, types, imports, exports, moduleDoc };
    }
}
function hasExportModifier(node) {
    const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined;
    return modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) ?? false;
}
function parseImport(node) {
    const moduleSpecifier = node.moduleSpecifier;
    if (!ts.isStringLiteral(moduleSpecifier))
        return null;
    const source = moduleSpecifier.text;
    const specifiers = [];
    let isDefault = false;
    let isNamespace = false;
    if (node.importClause) {
        if (node.importClause.name) {
            isDefault = true;
            specifiers.push(node.importClause.name.text);
        }
        if (node.importClause.namedBindings) {
            if (ts.isNamedImports(node.importClause.namedBindings)) {
                for (const spec of node.importClause.namedBindings.elements) {
                    specifiers.push(spec.name.text);
                }
            }
            else if (ts.isNamespaceImport(node.importClause.namedBindings)) {
                isNamespace = true;
                specifiers.push(node.importClause.namedBindings.name.text);
            }
        }
    }
    return { source, specifiers, isDefault, isNamespace };
}
function parseFunction(node, sourceFile, isExported) {
    const params = node.parameters.map((p) => ({
        name: p.name.getText(sourceFile),
        type: p.type ? p.type.getText(sourceFile) : 'any',
        optional: !!p.questionToken,
    }));
    const { line: startLine } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
    const { line: endLine } = sourceFile.getLineAndCharacterOfPosition(node.getEnd());
    return {
        name: node.name?.text ?? 'anonymous',
        kind: 'function',
        isExported,
        isAsync: !!node.modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword),
        parameters: params,
        returnType: node.type ? node.type.getText(sourceFile) : 'void',
        jsdoc: getJsDoc(node, sourceFile),
        lineStart: startLine + 1,
        lineEnd: endLine + 1,
    };
}
function parseArrowFunction(decl, sourceFile, isExported) {
    const init = decl.initializer;
    const params = init.parameters.map((p) => ({
        name: p.name.getText(sourceFile),
        type: p.type ? p.type.getText(sourceFile) : 'any',
        optional: !!p.questionToken,
    }));
    const name = ts.isIdentifier(decl.name) ? decl.name.text : 'anonymous';
    const parent = decl.parent?.parent;
    const { line: startLine } = sourceFile.getLineAndCharacterOfPosition((parent ?? decl).getStart(sourceFile));
    const { line: endLine } = sourceFile.getLineAndCharacterOfPosition(decl.getEnd());
    return {
        name,
        kind: 'arrow',
        isExported,
        isAsync: !!init.modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword),
        parameters: params,
        returnType: init.type ? init.type.getText(sourceFile) : 'void',
        jsdoc: parent ? getJsDoc(parent, sourceFile) : '',
        lineStart: startLine + 1,
        lineEnd: endLine + 1,
    };
}
function parseClass(node, sourceFile, isExported) {
    let extendsClause = null;
    const implementsList = [];
    if (node.heritageClauses) {
        for (const clause of node.heritageClauses) {
            if (clause.token === ts.SyntaxKind.ExtendsKeyword) {
                extendsClause = clause.types[0]?.getText(sourceFile) ?? null;
            }
            if (clause.token === ts.SyntaxKind.ImplementsKeyword) {
                for (const t of clause.types) {
                    implementsList.push(t.getText(sourceFile));
                }
            }
        }
    }
    const methods = [];
    const properties = [];
    for (const member of node.members) {
        if (ts.isMethodDeclaration(member) && member.name) {
            const name = member.name.getText(sourceFile);
            const params = member.parameters.map((p) => ({
                name: p.name.getText(sourceFile),
                type: p.type ? p.type.getText(sourceFile) : 'any',
                optional: !!p.questionToken,
            }));
            const { line: startLine } = sourceFile.getLineAndCharacterOfPosition(member.getStart(sourceFile));
            const { line: endLine } = sourceFile.getLineAndCharacterOfPosition(member.getEnd());
            methods.push({
                name,
                kind: 'method',
                isExported: false,
                isAsync: !!member.modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword),
                parameters: params,
                returnType: member.type ? member.type.getText(sourceFile) : 'void',
                jsdoc: getJsDoc(member, sourceFile),
                lineStart: startLine + 1,
                lineEnd: endLine + 1,
            });
        }
        if (ts.isPropertyDeclaration(member) && member.name) {
            const modifiers = ts.canHaveModifiers(member) ? ts.getModifiers(member) : undefined;
            properties.push({
                name: member.name.getText(sourceFile),
                type: member.type ? member.type.getText(sourceFile) : 'any',
                isStatic: !!modifiers?.some((m) => m.kind === ts.SyntaxKind.StaticKeyword),
                visibility: getVisibility(modifiers),
            });
        }
    }
    const { line: startLine } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
    const { line: endLine } = sourceFile.getLineAndCharacterOfPosition(node.getEnd());
    return {
        name: node.name?.text ?? 'anonymous',
        isExported,
        extends: extendsClause,
        implements: implementsList,
        methods,
        properties,
        jsdoc: getJsDoc(node, sourceFile),
        lineStart: startLine + 1,
        lineEnd: endLine + 1,
    };
}
function getVisibility(modifiers) {
    if (!modifiers)
        return 'public';
    if (modifiers.some((m) => m.kind === ts.SyntaxKind.PrivateKeyword))
        return 'private';
    if (modifiers.some((m) => m.kind === ts.SyntaxKind.ProtectedKeyword))
        return 'protected';
    return 'public';
}
function getJsDoc(node, sourceFile) {
    const fullText = sourceFile.getFullText();
    const commentRanges = ts.getLeadingCommentRanges(fullText, node.getFullStart());
    if (!commentRanges)
        return '';
    for (const range of commentRanges) {
        const comment = fullText.slice(range.pos, range.end);
        if (comment.startsWith('/**')) {
            return cleanJsDoc(comment);
        }
    }
    return '';
}
function cleanJsDoc(raw) {
    return raw
        .replace(/^\/\*\*\s*/, '')
        .replace(/\s*\*\/$/, '')
        .replace(/^\s*\*\s?/gm, '')
        .trim();
}
//# sourceMappingURL=typescriptParser.js.map