import { Project, ts } from "ts-morph";
import type { SourceFile } from "ts-morph";

let sharedProject: Project | undefined;

/**
 * Creates source files for one test in an in-memory ts-morph project.
 *
 * The project is shared by every test in a worker, so the TypeScript lib
 * files are parsed once rather than once per test; a fresh type checker
 * over the default lib (DOM included) costs hundreds of milliseconds, which
 * a busy CI runner stretches past the test timeout. Every file an earlier
 * test created is removed first, so tests never see each other's files.
 * Only the ES2022 lib is loaded.
 *
 * @param files - Source text by absolute path, such as `/repo/src/subject.ts`.
 * @returns The created source files, in the order given.
 */
export function createInMemorySourceFiles(
    files: Readonly<Record<string, string>>,
): SourceFile[] {
    sharedProject ??= new Project({
        useInMemoryFileSystem: true,
        compilerOptions: {
            strict: true,
            target: ts.ScriptTarget.ES2022,
            lib: ["lib.es2022.d.ts"],
        },
    });

    const project = sharedProject;
    for (const sourceFile of project.getSourceFiles()) {
        project.removeSourceFile(sourceFile);
    }

    return Object.entries(files).map(([filePath, text]) =>
        project.createSourceFile(filePath, text, { overwrite: true }),
    );
}

/**
 * Creates one source file for a test; see `createInMemorySourceFiles`.
 *
 * @param text - The source text.
 * @param filePath - The absolute path, `/repo/src/subject.ts` by default.
 * @returns The created source file.
 */
export function createInMemorySourceFile(
    text: string,
    filePath = "/repo/src/subject.ts",
): SourceFile {
    const [sourceFile] = createInMemorySourceFiles({ [filePath]: text });
    if (sourceFile === undefined) {
        throw new Error("One file was created.");
    }
    return sourceFile;
}
