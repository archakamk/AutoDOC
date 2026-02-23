import express from 'express';
import { DocStore } from '../store/docStore.js';
import { DependencyGraph } from '../analyzer/dependencyGraph.js';
/**
 * Creates and configures the Express application with all API routes
 * and static file serving for the dashboard.
 */
export declare function createApp(store: DocStore, depGraph: DependencyGraph, projectRoot: string): express.Express;
//# sourceMappingURL=app.d.ts.map