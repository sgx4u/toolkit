import { describe, expect, it } from "vitest";
import { isMatch } from "./is-match.js";

describe("isMatch", () => {
    const object = Object.freeze({
        id: 1,
        user: Object.freeze({ name: "Ann", age: 30 }),
        tags: ["a", "b"],
        none: null,
        size: { length: 0 },
    });

    it.each([
        [{}, true],
        [{ user: { age: 30 } }, true],
        [{ tags: ["a", "b"] }, true],
        [{ tags: ["a"] }, false],
        [{ user: { age: 31 } }, false],
        [{ missing: undefined }, false],
        [{ id: { a: 1 } }, false],
        [{ id: {} }, false],
        [{ none: {} }, false],
        [{ none: [] }, false],
        [{ size: [] }, false],
    ])("matches %o", (source, expected) => {
        expect(isMatch({ object, source })).toBe(expected);
    });

    it("stops at the depth limit", () => {
        const build = (levels: number): object => {
            let value: object = {};
            for (let level = 1; level < levels; level += 1) {
                value = { a: value };
            }
            return value;
        };

        expect(isMatch({ object: build(500), source: build(500) })).toBe(true);
        expect(isMatch({ object: build(501), source: build(501) })).toBe(false);

        let list: unknown[] = [];
        for (let level = 0; level < 500; level += 1) list = [list];
        expect(isMatch({ object: list, source: list })).toBe(false);
    });

    it("matches data that contains itself", () => {
        const build = (name: string): Record<string, unknown> => {
            const node: Record<string, unknown> = { name };
            node["self"] = node;
            return node;
        };

        expect(isMatch({ object: build("a"), source: build("a") })).toBe(true);
        expect(isMatch({ object: build("a"), source: build("b") })).toBe(false);
    });

    it("asks for nothing at an empty slot of the pattern", () => {
        const source: number[] = new Array<number>(2);
        source[1] = 2;

        expect(isMatch({ object: [9, 2], source })).toBe(true);
        expect(isMatch({ object: [9, 3], source })).toBe(false);
    });

    it("reads the values inside the last of 500 levels", () => {
        const build = (count: number): object => {
            let node: object = { id: 0 };
            for (let id = 1; id < count; id += 1) node = { id, next: node };
            return node;
        };

        expect(isMatch({ object: build(500), source: build(500) })).toBe(true);
        expect(isMatch({ object: build(501), source: build(501) })).toBe(false);
    });
});
