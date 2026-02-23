/** Represents a parsed function or method */
export interface ParsedFunction {
    name: string;
    kind: 'function' | 'method' | 'arrow';
    isExported: boolean;
    isAsync: boolean;
    parameters: Array<{
        name: string;
        type: string;
        optional: boolean;
    }>;
    returnType: string;
    jsdoc: string;
    lineStart: number;
    lineEnd: number;
}
/** Represents a parsed class */
export interface ParsedClass {
    name: string;
    isExported: boolean;
    extends: string | null;
    implements: string[];
    methods: ParsedFunction[];
    properties: Array<{
        name: string;
        type: string;
        isStatic: boolean;
        visibility: string;
    }>;
    jsdoc: string;
    lineStart: number;
    lineEnd: number;
}
/** Represents a parsed interface or type alias */
export interface ParsedType {
    name: string;
    kind: 'interface' | 'type';
    isExported: boolean;
    definition: string;
    jsdoc: string;
    lineStart: number;
}
/** Represents an import statement */
export interface ParsedImport {
    source: string;
    specifiers: string[];
    isDefault: boolean;
    isNamespace: boolean;
}
/** Complete parsed structure of a TypeScript/JavaScript file */
export interface TypeScriptFileStructure {
    language: string;
    functions: ParsedFunction[];
    classes: ParsedClass[];
    types: ParsedType[];
    imports: ParsedImport[];
    exports: string[];
    moduleDoc: string;
}
/**
 * Parses TypeScript and JavaScript files using the TypeScript Compiler API.
 * Extracts functions, classes, interfaces, types, imports, and exports.
 */
export declare class TypeScriptParser {
    /** Parses a file and returns its complete structure */
    parse(filePath: string): TypeScriptFileStructure;
}
//# sourceMappingURL=typescriptParser.d.ts.map