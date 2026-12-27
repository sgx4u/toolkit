import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../test/in-memory-source-files.js";
import { readParameters } from "./read-parameters.js";

function readSubjectParameters(
    text: string,
): ReturnType<typeof readParameters> {
    const subject =
        createInMemorySourceFile(text).getFunctionOrThrow("subject");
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

    it("names nested destructuring by binding names only, never an initializer", () => {
        const parameters = readSubjectParameters(
            [
                "declare function secretCall(): number;",
                "export function subject(",
                "    { a: { b = secretCall() }, c = secretCall(), d: [e = secretCall(), , [f]], ...rest }: { a: { b?: number }; c?: number; d: [number, number, [number]]; g: number },",
                "    [{ h = secretCall() }, [i = secretCall()]]: [{ h?: number }, [number?]],",
                ") {}",
            ].join("\n"),
        );
        expect(parameters.map((parameter) => parameter.name)).toEqual([
            "{ a: { b }, c, d: [e, , [f]], rest }",
            "[{ h }, [i]]",
        ]);
    });

    it("flags a parameter whose type did not resolve", () => {
        expect(
            readSubjectParameters(
                'import type { Missing } from "not-installed";\nexport function subject(value: Missing) {}',
            ),
        ).toEqual([{ name: "value", type: "Missing", unresolved: true }]);
    });

    it("records a parameter's decorators as its source, from any package", () => {
        const method = createInMemorySourceFile(
            [
                'import { Body, Param } from "@nestjs/common";',
                'import { CurrentAccount } from "./account";',
                "export class Subject {",
                '    method(@CurrentAccount() account: string, @Param("id") @Body() id: string, plain: number) {}',
                "}",
            ].join("\n"),
        )
            .getClassOrThrow("Subject")
            .getMethodOrThrow("method");

        expect(readParameters(method.getParameters())).toEqual([
            { name: "account", type: "string", source: "@CurrentAccount()" },
            { name: "id", type: "string", source: '@Param("id") @Body()' },
            { name: "plain", type: "number" },
        ]);
    });
});
