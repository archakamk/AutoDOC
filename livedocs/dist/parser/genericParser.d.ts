/** Represents a generically parsed function */
export interface GenericFunction {
    name: string;
    signature: string;
    lineStart: number;
    lineEnd: number;
    comment: string;
}
/** Represents a generically parsed class/struct */
export interface GenericClass {
    name: string;
    kind: string;
    lineStart: number;
    lineEnd: number;
    comment: string;
}
/** Represents a generically parsed import */
export interface GenericImport {
    source: string;
    raw: string;
}
/** Complete parsed structure from the generic parser */
export interface GenericFileStructure {
    language: string;
    functions: GenericFunction[];
    classes: GenericClass[];
    imports: GenericImport[];
    exports: string[];
}
/**
 * Regex-based fallback parser for languages not specifically supported.
 * Uses common patterns to detect functions, classes, and imports.
 */
export declare class GenericParser {
    parse(filePath: string): GenericFileStructure;
}
//# sourceMappingURL=genericParser.d.ts.map