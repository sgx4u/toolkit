import { Project } from "ts-morph";
import { describe, expect, it } from "vitest";
import { readParameters } from "./read-parameters.js";

function readSubjectParameters(
    text: string,
): ReturnType<typeof readParameters> {
    const project = new Project({
        useInMemoryFileSystem: true,
        compilerOptions: { strict: true },
    });
    const subject = project
        .createSourceFile("/repo/src/subject.ts", text)
        .getFunctionOrThrow("subject");
    return readParameters(subject.getParameters());
}

describe("readParameters", () => {
    it("reads names and types in order, with optional and rest flags", () => {
        expect(
            readSubjectParameters(
                "export function subject(query: string, limit?: number, ...tags: string[]) {}",
            ),
        ).toEqual([
            { name: "query", type: "string" },
            { name: "limit", type: "number | undefined", optional: true },
            { name: "tags", type: "string[]", rest: true },
        ]);
    });

    it("marks a parameter with a default value optional without reading the value", () => {
        expect(
            readSubjectParameters(
                'export function subject(mode = "secret-default") {}',
            ),
        ).toEqual([{ name: "mode", type: "string", optional: true }]);
    });

    it("names destructured parameters by their element names", () => {
        expect(
            readSubjectParameters(
                "export function subject({ id, title }: { id: string; title: string }, [first, , third]: number[]) {}",
            ),
        ).toEqual([
            {
                name: "{ id, title }",
                type: "{ id: string; title: string; }",
            },
            { name: "[first, , third]", type: "number[]" },
        ]);
    });

    it("flags a parameter whose type did not resolve", () => {
        expect(
            readSubjectParameters(
                'import type { Missing } from "not-installed";\nexport function subject(value: Missing) {}',
            ),
        ).toEqual([{ name: "value", type: "Missing", unresolved: true }]);
    });
});
