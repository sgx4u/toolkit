import { describe, expect, it } from "vitest";
import { createInMemorySourceFiles } from "../../../../test/in-memory-source-files.js";
import { resolveClassId } from "./resolve-class-id.js";

function resolve(
    name: string,
    sourcePaths?: ReadonlySet<string>,
): string | undefined {
    const files = createInMemorySourceFiles({
        "/repo/src/parts.ts": [
            "export class PartsService {}",
            "export function makeParts(): void {}",
            "export function outer(): void { class Inner {} void Inner; }",
        ].join("\n"),
        "/repo/src/index.ts": 'export * from "./parts";\n',
        "/repo/node_modules/dep/index.ts": "export class DepService {}\n",
        "/repo/src/subject.ts": [
            'import { PartsService, makeParts } from "./index";',
            'import { DepService } from "../node_modules/dep/index";',
            "export const used = [PartsService, makeParts, DepService];",
        ].join("\n"),
    });
    const subject = files.at(-1);
    const identifier = subject
        ?.getDescendants()
        .find(
            (node) =>
                node.getKindName() === "Identifier" &&
                node.getText() === name &&
                node.getParent()?.getKindName() === "ArrayLiteralExpression",
        );
    return resolveClassId({
        root: "/repo",
        symbol: identifier?.getSymbol(),
        sourcePaths,
    });
}

describe("resolveClassId", () => {
    it("follows an import through a barrel to the class's id", () => {
        expect(resolve("PartsService")).toBe("src/parts.ts#PartsService");
    });

    it("gives undefined for a non-class, an off-map class, an unlisted file or no symbol", () => {
        expect(resolve("makeParts")).toBeUndefined();
        expect(resolve("DepService")).toBeUndefined();
        expect(
            resolve("PartsService", new Set(["src/subject.ts"])),
        ).toBeUndefined();
        expect(resolve("missing")).toBeUndefined();
    });
});
