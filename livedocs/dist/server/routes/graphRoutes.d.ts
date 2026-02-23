import { Router } from 'express';
import { DependencyGraph } from '../../analyzer/dependencyGraph.js';
/**
 * Creates API routes for the dependency graph visualization.
 * Returns D3-compatible graph data and node details.
 */
export declare function createGraphRoutes(depGraph: DependencyGraph, projectRoot: string): Router;
//# sourceMappingURL=graphRoutes.d.ts.map