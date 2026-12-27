import { describe, expect, it } from "vitest";
import { cloneDeep } from "./clone-deep.js";

class Box {
    value = 1;
}

describe("cloneDeep", () => {
    it("copies each supported kind", () => {
        const source = Object.freeze({
            list: Object.freeze([{ a: 1 }]),
            date: new Date(0),
            pattern: /a/g,
            map: new Map([[1, { b: 2 }]]),
            set: new Set([{ c: 3 }]),
            bytes: new Uint8Array([1, 2]),
        });
        const copy = cloneDeep(source);

        expect(copy).toEqual(source);
        for (const key of Object.keys(source) as (keyof typeof source)[]) {
            expect(copy[key]).not.toBe(source[key]);
        }

        expect(copy.map.get(1)).not.toBe(source.map.get(1));
    });

    it("takes other values by reference", () => {
        const source = {
            box: new Box(),
            run: () => 1,
            view: new DataView(new ArrayBuffer(1)),
        };
        const copy = cloneDeep(source);

        expect(copy.box).toBe(source.box);
        expect(copy.run).toBe(source.run);
        expect(copy.view).toBe(source.view);
        expect(cloneDeep(5)).toBe(5);
    });

    it("keeps cycles, shared values and a null prototype", () => {
        const shared = {};
        const source = Object.assign(Object.create(null) as object, {
            a: shared,
            b: shared,
        }) as Record<string, unknown>;
        source["self"] = source;
        const copy = cloneDeep(source);

        expect(copy["self"]).toBe(copy);
        expect(copy["a"]).toBe(copy["b"]);
        expect(Object.getPrototypeOf(copy)).toBeNull();
    });

    it("copies the bytes of a Node Buffer and keeps its class", () => {
        const buffer = Buffer.from("abc");
        const copy = cloneDeep(buffer);
        copy[0] = 90;

        expect(buffer.toString()).toBe("abc");
        expect(copy.toString()).toBe("Zbc");
        expect(Buffer.isBuffer(copy)).toBe(true);

        const floats = new Float64Array([1.5]);
        const copied = cloneDeep(floats);
        copied[0] = 2;

        expect(floats[0]).toBe(1.5);
    });

    it("copies only the part of the memory a typed array shows", () => {
        const whole = new Uint8Array([1, 2, 3, 4]);
        const copy = cloneDeep(whole.subarray(1, 3));

        expect(copy).toStrictEqual(new Uint8Array([2, 3]));
        expect(copy.buffer.byteLength).toBe(2);
        expect(cloneDeep(new BigInt64Array([5n]))).toStrictEqual(
            new BigInt64Array([5n]),
        );
    });

    it("copies a __proto__ key and other inherited names as data", () => {
        const source = JSON.parse(
            '{"__proto__": {"a": 1}, "toString": 1}',
        ) as Record<string, unknown>;
        const copy = cloneDeep(source);

        expect(Object.keys(copy)).toEqual(["__proto__", "toString"]);
        expect(Object.getPrototypeOf(copy)).toBe(Object.prototype);
    });

    it("copies a subclass of a built-in as the built-in, without symbol keys", () => {
        class Stamp extends Date {}
        class Index extends Map<string, number> {}
        const copy = cloneDeep({
            at: new Stamp(0),
            index: new Index([["a", 1]]),
            [Symbol("a")]: 1,
        });

        expect(copy).toStrictEqual({
            at: new Date(0),
            index: new Map([["a", 1]]),
        });
    });
});
