import { describe, expect, it } from "vitest";
import { expandUuid } from "../expand-uuid/expand-uuid.js";
import { shortenUuid } from "./shorten-uuid.js";

describe("shortenUuid", () => {
    it.each([
        "00000000-0000-0000-0000-000000000000",
        "017f22e2-79b0-7cc3-98c4-dc0c0c07398f",
        "ffffffff-ffff-ffff-ffff-ffffffffffff",
    ])("writes 22 characters that expand back to %s", (id) => {
        const short = shortenUuid(id.toUpperCase())!;

        expect(short).toHaveLength(22);
        expect(expandUuid(short)).toBe(id);
    });

    it("keeps the order, by character code", () => {
        const low = shortenUuid("017f22e2-79b0-7000-8000-000000000000")!;

        expect(low < shortenUuid("017f22e2-79b1-7000-8000-000000000000")!).toBe(
            true,
        );
    });

    it("gives undefined for other text", () => {
        expect(shortenUuid("017f22e2")).toBeUndefined();
    });
});
