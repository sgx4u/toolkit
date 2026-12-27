import { describe, expect, it } from "vitest";
import { freezeDeep } from "./freeze-deep.js";

describe("freezeDeep", () => {
    it("freezes nested objects and arrays", () => {
        const value = { a: { list: [{}] }, map: new Map() };
        value.a.list.push(value);

        expect(freezeDeep(value)).toBe(value);
        expect(Object.isFrozen(value.a.list[0])).toBe(true);
        expect(Object.isFrozen(value.map)).toBe(false);
        expect(freezeDeep(1)).toBe(1);
    });

    it("leaves a class instance as it is", () => {
        class Box {
            value = {};
        }
        const box = freezeDeep({ box: new Box() }).box;

        expect(Object.isFrozen(box)).toBe(false);
        expect(Object.isFrozen(box.value)).toBe(false);
        expect(Object.isFrozen(freezeDeep(new Box()))).toBe(false);
    });
});
