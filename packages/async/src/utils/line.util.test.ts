import { describe, expect, it } from "vitest";
import { createLine } from "./line.util.js";

describe("createLine", () => {
    it("gives the item that waits longest until it leaves", () => {
        const line = createLine<{ id: number }>();
        const [first, second, third] = [{ id: 1 }, { id: 2 }, { id: 3 }];
        for (const item of [first, second, third]) line.add(item);

        expect(line.first()).toBe(first);
        expect(line.first()).toBe(first);
        line.delete(second);
        expect(line.first()).toBe(first);
        line.delete(first);
        expect(line.first()).toBe(third);
    });

    it("takes items again after it was empty", () => {
        const line = createLine<{ id: number }>();
        const [first, second] = [{ id: 1 }, { id: 2 }];

        expect(line.first()).toBeUndefined();
        line.add(first);
        expect(line.first()).toBe(first);
        line.delete(first);
        expect(line.first()).toBeUndefined();
        line.add(second);
        expect(line.first()).toBe(second);
    });

    it("keeps the order of a plain list over many steps", () => {
        const line = createLine<{ id: number }>();
        const list: { id: number }[] = [];
        for (let step = 0; step < 5000; step += 1) {
            // Grows, then shrinks to nothing, over and over.
            if (step % 500 < 300) {
                const item = { id: step };
                line.add(item);
                list.push(item);
            } else {
                for (const place of [0, (step * 7919) % (list.length + 1)]) {
                    const [gone] = list.splice(place, 1);
                    if (gone !== undefined) line.delete(gone);
                }
            }

            expect(line.first()).toBe(list[0]);
        }
    });
});
