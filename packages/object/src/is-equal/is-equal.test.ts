import { describe, expect, it } from "vitest";
import { isEqual } from "./is-equal.js";

class Box {
    value = 1;
}

describe("isEqual", () => {
    it.each([
        [1, 1],
        [NaN, NaN],
        [{ a: [1, NaN] }, { a: [1, NaN] }],
        [new Date(0), new Date(0)],
        [/a/g, /a/g],
        [new Map([["a", [1]]]), new Map([["a", [1]]])],
        [new Set([1, { a: 1 }, { a: 2 }]), new Set([{ a: 2 }, 1, { a: 1 }])],
        [new Uint8Array([1, 2]), new Uint8Array([1, 2])],
    ])("finds %o equal to %o", (first, second) => {
        expect(isEqual({ first, second })).toBe(true);
    });

    it.each([
        [1, "1"],
        [null, {}],
        [{ a: 1 }, { a: 1, b: 2 }],
        [{ a: undefined }, { b: undefined }],
        [[1], { 0: 1 }],
        [[], { length: 0 }],
        [[1], [2]],
        [[1], [1, 2]],
        [{}, null],
        [{}, 1],
        [new Date(0), new Date(1)],
        [new Date(0), {}],
        [new Date(0), null],
        [new Date(0), undefined],
        [undefined, new Date(0)],
        [{}, new Date(0)],
        [/a/g, /a/i],
        [new Map([["a", 1]]), new Map([["b", 1]])],
        [new Map([["a", 1]]), new Map([["a", 2]])],
        [
            new Map([["a", 1]]),
            new Map([
                ["a", 1],
                ["b", 1],
            ]),
        ],
        [new Map([["a", undefined]]), new Map([["b", undefined]])],
        [new Set([{ a: 1 }]), new Set([{ a: 2 }])],
        [new Set([1]), new Set([1, 2])],
        [new Uint8Array([1]), new Int8Array([1])],
        [new Uint8Array([1]), new Uint8Array([2])],
        [new Uint8Array([1]), new Uint8Array([1, 2])],
        [new DataView(new ArrayBuffer(1)), new DataView(new ArrayBuffer(1))],
        [new Box(), new Box()],
    ])("finds %o different from %o", (first, second) => {
        expect(isEqual({ first, second })).toBe(false);
    });

    it("compares values that contain themselves", () => {
        const first: unknown[] = [];
        first.push(first);
        const second: unknown[] = [];
        second.push(second);

        expect(isEqual({ first, second })).toBe(true);
    });

    it("stops at the depth limit", () => {
        const build = (levels: number): unknown[] => {
            let value: unknown[] = [];
            for (let level = 1; level < levels; level += 1) value = [value];
            return value;
        };

        expect(isEqual({ first: build(500), second: build(500) })).toBe(true);
        expect(isEqual({ first: build(501), second: build(501) })).toBe(false);
    });

    it("reads an empty slot as undefined", () => {
        const empty = new Array<number>(3);

        expect(isEqual({ first: empty, second: [1, 2, 3] })).toBe(false);
        expect(isEqual({ first: [1, 2, 3], second: empty })).toBe(false);
        expect(
            isEqual({
                first: empty,
                second: [undefined, undefined, undefined],
            }),
        ).toBe(true);
    });

    it("forgets what a failed set match took as equal", () => {
        type NodeType = { next: NodeType | undefined; id: number };
        const build = (first: number, second: number): NodeType[] => {
            const x: NodeType = { next: undefined, id: first };
            const y: NodeType = { next: x, id: second };
            x.next = y;
            return [x, y];
        };
        // `b` and `d` look equal only while `a` and `c` are taken as equal.
        const [a, b] = build(0, 0);
        const [c, d] = build(1, 0);
        const [e] = build(0, 0);
        const [z] = build(1, 0);

        expect(
            isEqual({ first: new Set([a, b, z]), second: new Set([c, e, d]) }),
        ).toBe(false);
    });

    it("compares a subclass of a built-in by content and ignores symbol keys", () => {
        class Stamp extends Date {}

        expect(isEqual({ first: new Stamp(0), second: new Stamp(0) })).toBe(
            true,
        );
        expect(isEqual({ first: { [Symbol("a")]: 1 }, second: {} })).toBe(true);
    });
});
