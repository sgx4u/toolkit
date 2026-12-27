import { describe, expect, it } from "vitest";
import { expandUuid } from "../expand-uuid/expand-uuid.js";
import { getUuidTimestamp } from "../get-uuid-timestamp/get-uuid-timestamp.js";
import { createPrefixedId } from "./create-prefixed-id.js";

const zeros = (byteLength: number): Uint8Array => new Uint8Array(byteLength);

describe("createPrefixedId", () => {
    it("writes the prefix and a Base62 version 7 UUID", () => {
        expect(
            createPrefixedId({
                prefix: "user",
                now: () => 1645557742000,
                random: zeros,
            }),
        ).toBe("user_02p5oQZoHBEqJjm7Aaehea");
    });

    it("sorts by time, by character code", () => {
        const ids = Array.from({ length: 200 }, (_, index) =>
            createPrefixedId({ prefix: "user", now: () => index * 1000 }),
        );

        expect([...ids].sort()).toEqual(ids);
    });

    it("takes the prefix alone", () => {
        const id = createPrefixedId("order_item");
        const uuid = expandUuid(id.slice("order_item_".length))!;

        expect(id).toMatch(/^order_item_[0-9A-Za-z]{22}$/);
        expect(getUuidTimestamp(uuid)).toBeInstanceOf(Date);
    });

    it.each(["", "_a", "a_", "a__b", "a b", "a-b", "é"])(
        "refuses the prefix %j",
        (prefix) => {
            expect(() => createPrefixedId(prefix)).toThrow(RangeError);
        },
    );

    it.each([-1, Number.NaN, 2 ** 48])("refuses the time %s", (time) => {
        expect(() =>
            createPrefixedId({ prefix: "a", now: () => time }),
        ).toThrow(/^createPrefixedId: now must be a time/);
    });
});
