/** Represents a parsed Python function */
export interface PythonFunction {
    name: string;
    isAsync: boolean;
    isMethod: boolean;
    parameters: Array<{
        name: string;
        type: string;
        default?: string;
    }>;
    returnType: string;
    docstring: string;
    decorators: string[];
    lineStart: number;
    lineEnd: number;
}
/** Represents a parsed Python class */
export interface PythonClass {
    name: string;
    bases: string[];
    methods: PythonFunction[];
    docstring: string;
    decorators: string[];
    lineStart: number;
    lineEnd: number;
}
/** Represents a Python import */
export interface PythonImport {
    source: string;
    specifiers: string[];
    isFrom: boolean;
}
/** Complete parsed structure of a Python file */
export interface PythonFileStructure {
    language: string;
    functions: PythonFunction[];
    classes: PythonClass[];
    imports: PythonImport[];
    moduleDocstring: string;
    exports: string[];
}
/**
 * Regex-based Python parser that extracts functions, classes, imports, and docstrings.
 * Not a full AST parser, but sufficient for documentation generation.
 */
export declare class PythonParser {
    parse(filePath: string): PythonFileStructure;
    private extractModuleDocstring;
    private parseImports;
    private parseAllExports;
    private parseStructures;
    private parseParams;
    private extractDocstring;
    private findBlockEnd;
}
//# sourceMappingURL=pythonParser.d.ts.map