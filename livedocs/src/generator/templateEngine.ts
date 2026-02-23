import type { NormalizedStructure } from '../parser/parserFactory.js';

/** Generates structured prompts for Claude based on doc type and code structure */
export class TemplateEngine {
  /**
   * Generates a prompt for file overview documentation.
   * Produces a 2-3 sentence summary of the file's purpose and key exports.
   */
  fileOverviewPrompt(
    filePath: string,
    structure: NormalizedStructure,
    sourceCode: string
  ): string {
    const exports = structure.exports.join(', ') || 'none';
    const truncatedSource = sourceCode.length > 6000 ? sourceCode.slice(0, 6000) + '\n// ...(truncated)' : sourceCode;

    return `You are generating documentation for a codebase. Write a concise file overview for the following ${structure.language} file.

**File:** \`${filePath}\`
**Language:** ${structure.language}
**Exports:** ${exports}
**Functions:** ${structure.functions.map(f => f.name).join(', ') || 'none'}
**Classes:** ${structure.classes.map(c => c.name).join(', ') || 'none'}

**Source code:**
\`\`\`${structure.language}
${truncatedSource}
\`\`\`

Write a Markdown document with:
1. **File Overview** — 2-3 sentences describing the file's purpose and responsibilities.
2. **Key Exports** — A bulleted list of the main exports with one-line descriptions.

Be concise and technical. Do not add unnecessary preamble.`;
  }

  /**
   * Generates a prompt for detailed function/class documentation.
   * Documents each exported function/class with params, return values, and examples.
   */
  functionDocPrompt(
    filePath: string,
    structure: NormalizedStructure,
    sourceCode: string,
    generateExamples: boolean
  ): string {
    const truncatedSource = sourceCode.length > 8000 ? sourceCode.slice(0, 8000) + '\n// ...(truncated)' : sourceCode;

    const funcList = structure.functions
      .filter(f => f.isExported)
      .map(f => `- \`${f.signature}\` (line ${f.lineStart})${f.docComment ? ` — ${f.docComment.slice(0, 100)}` : ''}`)
      .join('\n');

    const classList = structure.classes
      .filter(c => c.isExported)
      .map(c => `- \`${c.name}\` with methods: ${c.methods.join(', ') || 'none'}${c.docComment ? ` — ${c.docComment.slice(0, 100)}` : ''}`)
      .join('\n');

    return `You are generating detailed API documentation. Document each exported function and class in the following file.

**File:** \`${filePath}\`
**Language:** ${structure.language}

**Exported Functions:**
${funcList || '(none)'}

**Exported Classes:**
${classList || '(none)'}

**Source code:**
\`\`\`${structure.language}
${truncatedSource}
\`\`\`

For each exported function, write:
- **Description** — What it does
- **Parameters** — Table with name, type, and description
- **Returns** — Type and description
- **Throws/Errors** — Any error conditions
${generateExamples ? '- **Example** — A realistic usage example in a code block' : ''}

For each exported class, write:
- **Description** — What the class represents
- **Constructor** — Parameters and setup
- **Methods** — Each public method with params and return values
${generateExamples ? '- **Example** — How to instantiate and use the class' : ''}

Use Markdown formatting. Be accurate and concise.`;
  }

  /**
   * Generates a prompt for module relationship documentation.
   * Describes how the file fits into the broader codebase.
   */
  relationshipDocPrompt(
    filePath: string,
    structure: NormalizedStructure,
    dependsOn: string[],
    dependedBy: string[]
  ): string {
    return `You are documenting how a file relates to the rest of a codebase.

**File:** \`${filePath}\`
**Language:** ${structure.language}
**Exports:** ${structure.exports.join(', ') || 'none'}
**Imports from:**
${dependsOn.map(d => `- \`${d}\``).join('\n') || '- (no local dependencies)'}
**Imported by:**
${dependedBy.map(d => `- \`${d}\``).join('\n') || '- (not imported by other files)'}

Write a short Markdown section titled "## Module Relationships" that:
1. Explains this file's role in the codebase architecture (1-2 sentences)
2. Lists its dependencies and what it uses from each
3. Lists what depends on it and why
4. Notes any potential coupling concerns or circular dependencies

Be concise and factual.`;
  }

  /**
   * Generates a prompt for a project-level architecture overview.
   */
  architectureOverviewPrompt(
    files: Array<{ path: string; language: string; exports: string[] }>,
    depEdges: Array<{ source: string; target: string }>
  ): string {
    const fileList = files
      .slice(0, 50)
      .map(f => `- \`${f.path}\` (${f.language}) — exports: ${f.exports.slice(0, 5).join(', ')}`)
      .join('\n');

    const edgeSample = depEdges
      .slice(0, 30)
      .map(e => `- ${e.source} → ${e.target}`)
      .join('\n');

    return `You are generating an architecture overview for a software project.

**Project files (${files.length} total):**
${fileList}
${files.length > 50 ? `... and ${files.length - 50} more files` : ''}

**Dependency graph (sample of ${depEdges.length} edges):**
${edgeSample}

Write a Markdown document with:
1. **Architecture Overview** — High-level description of the project structure (3-5 sentences)
2. **Module Map** — Categorize the main directories/modules with one-line descriptions
3. **Key Patterns** — Note any architectural patterns observed (MVC, layered, event-driven, etc.)
4. **Entry Points** — Main entry points into the codebase

Be concise and insightful.`;
  }

  /**
   * Generates a prompt for a module index.
   */
  moduleIndexPrompt(
    files: Array<{ path: string; language: string; exports: string[] }>
  ): string {
    const fileList = files
      .map(f => `- \`${f.path}\` (${f.language}) — ${f.exports.slice(0, 5).join(', ')}`)
      .join('\n');

    return `Generate a categorized module index for the following project files.

**Files:**
${fileList}

Write a Markdown document titled "## Module Index" that:
1. Groups files by directory/feature area
2. Gives each file a one-line description based on its name and exports
3. Uses a table format: | Module | Description | Key Exports |

Be concise.`;
  }
}
