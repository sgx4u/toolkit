import { describe, expect, it } from "vitest";
import { orderTypeText } from "./order-type-text.js";

describe("orderTypeText", () => {
    it.each([
        ['"up" | "down"', '"down" | "up"'],
        ["undefined | null | Dog | Cat", "Cat | Dog | null | undefined"],
        ['("b" | "a")[]', '("a" | "b")[]'],
        ["(string | string)[]", "string[]"],
        ["string | string", "string"],
        ["{ y: 2; } & { x: 1; }", "{ x: 1; } & { y: 2; }"],
        ['{ d: number; c: "f" | "e"; }', '{ c: "e" | "f"; d: number; }'],
        [
            "{ b: 1; (x: B): void; (x: A): void; a(): 2; }",
            "{ (x: B): void; (x: A): void; a(): 2; b: 1; }",
        ],
        ["Map<string, B | A>", "Map<string, A | B>"],
        ["(v: B | A) => (() => void) | A", "(v: A | B) => (() => void) | A"],
        [
            'import("/z/b").Box | import("/a/a").Cat',
            'import("/z/b").Box | import("/a/a").Cat',
        ],
        ["[b: string, a: number]", "[b: string, a: number]"],
        ["{}", "{}"],
        ["string", "string"],
    ])("writes %s as %s", (text, ordered) => {
        expect(orderTypeText(text)).toBe(ordered);
    });
});
