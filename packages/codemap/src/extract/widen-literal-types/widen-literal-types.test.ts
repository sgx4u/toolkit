import { describe, expect, it } from "vitest";
import { widenLiteralTypes } from "./widen-literal-types.js";

describe("widenLiteralTypes", () => {
    it("widens string, number, bigint and boolean literal types", () => {
        expect(
            widenLiteralTypes('readonly ["a", 1, -2.5, 10n, true, false]'),
        ).toBe("readonly [string, number, number, bigint, boolean, boolean]");
    });

    it("keeps property keys, including quoted, numeric and optional ones", () => {
        expect(
            widenLiteralTypes(
                '{ readonly "a-b": "x"; readonly 0: 1; readonly "c"?: true; true: false; }',
            ),
        ).toBe(
            '{ readonly "a-b": string; readonly 0: number; readonly "c"?: boolean; true: boolean; }',
        );
    });

    it("keeps the module path of import()", () => {
        expect(widenLiteralTypes('import("./a").A<"x">')).toBe(
            'import("./a").A<string>',
        );
    });

    it("keeps quoted and numeric method, call and construct keys", () => {
        expect(
            widenLiteralTypes(
                '{ "a-b"(): void; "c"?(): 1; 0<T>(x: "y"): T; new (x: 2): "z"; }',
            ),
        ).toBe(
            '{ "a-b"(): void; "c"?(): number; 0<T>(x: string): T; new (x: number): string; }',
        );
    });

    it("widens both branches of a conditional type", () => {
        expect(
            widenLiteralTypes(
                'T extends string ? "yes" : U extends 1 ? true : -1n',
            ),
        ).toBe(
            "T extends string ? string : U extends number ? boolean : bigint",
        );
    });

    it("keeps the text of a template literal type and null", () => {
        expect(widenLiteralTypes("`a${string}` | 1 | null")).toBe(
            "`a${string}` | number | null",
        );
    });

    it("leaves text with no literal as it is", () => {
        expect(widenLiteralTypes("Map<string, Bookmark[]>")).toBe(
            "Map<string, Bookmark[]>",
        );
    });
});
