import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../test/in-memory-source-files.js";
import { toMappedFilePath } from "./to-mapped-file-path.js";

const root = "/repo";

function mappedPath(
    filePath: string,
    sourcePaths?: ReadonlySet<string>,
): string | undefined {
    const sourceFile = createInMemorySourceFile("export {};", filePath);
    return toMappedFilePath({ root, sourceFile, sourcePaths });
}

describe("toMappedFilePath", () => {
    it("gives the repository path of an in-repo source file", () => {
        expect(mappedPath("/repo/src/a.ts")).toBe("src/a.ts");
    });

    it("leaves out files outside the root, in node_modules, and .d.ts files", () => {
        expect(mappedPath("/elsewhere/a.ts")).toBeUndefined();
        expect(mappedPath("/repo/node_modules/dep/index.ts")).toBeUndefined();
        expect(mappedPath("/repo/src/globals.d.ts")).toBeUndefined();
    });

    it("leaves out a file the listed source paths do not include", () => {
        const sourcePaths = new Set(["src/a.ts"]);
        expect(mappedPath("/repo/src/a.ts", sourcePaths)).toBe("src/a.ts");
        expect(
            mappedPath("/repo/src/generated/b.ts", sourcePaths),
        ).toBeUndefined();
    });
});
