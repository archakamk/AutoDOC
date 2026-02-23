/** An edge in the dependency graph */
export interface DependencyEdge {
    source: string;
    target: string;
    relationship: string;
}
/** A node in the dependency graph with its connections */
export interface GraphNode {
    path: string;
    dependsOn: Set<string>;
    dependedBy: Set<string>;
}
/**
 * Directed graph tracking import/export relationships between files.
 * Nodes are file paths, edges represent dependencies.
 */
export declare class DependencyGraph {
    private nodes;
    private edges;
    /** Adds or updates a file in the graph with its import relationships */
    addFile(filePath: string, imports: Array<{
        source: string;
        specifiers: string[];
    }>): void;
    /** Removes a file and all its edges from the graph */
    removeFile(filePath: string): void;
    /** Gets all files that directly depend on the given file */
    getDependents(filePath: string): string[];
    /** Gets all files that the given file depends on */
    getDependencies(filePath: string): string[];
    /** Gets all files transitively affected by a change in the given file */
    getTransitiveDependents(filePath: string, maxDepth?: number): Set<string>;
    /** Returns all edges in the graph */
    getAllEdges(): DependencyEdge[];
    /** Returns all nodes in the graph */
    getAllNodes(): string[];
    /** Returns the node data for a file */
    getNode(filePath: string): GraphNode | undefined;
    /** Loads the graph from stored edges */
    loadFromEdges(edges: DependencyEdge[]): void;
    /** Number of nodes in the graph */
    get nodeCount(): number;
    /** Number of edges in the graph */
    get edgeCount(): number;
    /** Returns graph data suitable for D3 visualization */
    toD3Data(): {
        nodes: Array<{
            id: string;
        }>;
        links: Array<{
            source: string;
            target: string;
            type: string;
        }>;
    };
}
//# sourceMappingURL=dependencyGraph.d.ts.map