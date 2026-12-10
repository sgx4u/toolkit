import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../test/in-memory-source-files.js";
import { formatWithoutFunctions } from "./format-without-functions.js";

function formatDecoratorsOf(decorators: string): string[] {
    return createInMemorySourceFile(
        [decorators, "export class Subject {}"].join("\n"),
    )
        .getClassOrThrow("Subject")
        .getDecorators()
        .map(formatWithoutFunctions);
}

describe("formatWithoutFunctions", () => {
    it("keeps strings, numbers, names, objects and arrays as written", () => {
        expect(
            formatDecoratorsOf(
                [
                    '@Param("id")',
                    "@HttpCode(204)",
                    "@Module({",
                    '    providers: [Service, { provide: "CLOCK", useValue: Date }],',
                    "})",
                ].join("\n"),
            ),
        ).toEqual([
            '@Param("id")',
            "@HttpCode(204)",
            '@Module({ providers: [Service, { provide: "CLOCK", useValue: Date }], })',
        ]);
    });

    it("replaces arrow functions and function expressions, bodies included", () => {
        expect(
            formatDecoratorsOf(
                [
                    "@Transform(({ value }) => value.trim())",
                    "@Validate(function check(value: string) { return value.length > 0; }, 3)",
                    "@Module({ imports: [forwardRef(() => OtherModule)] })",
                ].join("\n"),
            ),
        ).toEqual([
            "@Transform((…) => …)",
            "@Validate((…) => …, 3)",
            "@Module({ imports: [forwardRef((…) => …)] })",
        ]);
    });

    it("keeps the name of an object literal's method or accessor, and replaces a class expression", () => {
        expect(
            formatDecoratorsOf(
                [
                    '@Module({ providers: [{ provide: "A", useFactory() { return 1; } }] })',
                    "@Options({ get value() { return 1; }, set value(next) { void next; } })",
                    "@Wrap(class { run(): void {} })",
                ].join("\n"),
            ),
        ).toEqual([
            '@Module({ providers: [{ provide: "A", useFactory(…) { … } }] })',
            "@Options({ get value(…) { … }, set value(…) { … } })",
            "@Wrap(class { … })",
        ]);
    });

    it("replaces only the outermost function when functions nest", () => {
        expect(
            formatDecoratorsOf("@Hook(() => () => (x: number) => x + 1)"),
        ).toEqual(["@Hook((…) => …)"]);
    });
});
