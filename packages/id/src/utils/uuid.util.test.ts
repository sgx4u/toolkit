import { describe, expect, it } from "vitest";
import { formatUuid, readUuidBytes } from "./uuid.util.js";

describe("uuid utilities", () => {
    it("reads what it writes", () => {
        const id = "017f22e2-79b0-7cc3-98c4-dc0c0c07398f";

        expect(formatUuid(readUuidBytes(id)!)).toBe(id);
        expect(readUuidBytes(`${id} `)).toBeUndefined();
    });
});
