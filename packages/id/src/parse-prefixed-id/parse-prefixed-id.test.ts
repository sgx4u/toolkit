import { describe, expect, it } from "vitest";
import { parsePrefixedId } from "./parse-prefixed-id.js";

describe("parsePrefixedId", () => {
    it("splits at the last underscore", () => {
        expect(parsePrefixedId("order_item_4f9A")).toEqual({
            prefix: "order_item",
            body: "4f9A",
        });
    });

    it("requires the asked prefix", () => {
        expect(parsePrefixedId({ text: "user_1", prefix: "user" })).toEqual({
            prefix: "user",
            body: "1",
        });
        expect(
            parsePrefixedId({ text: "User_1", prefix: "user" }),
        ).toBeUndefined();
    });

    it.each(["", "user_", "_user", "a__b", "us-er", "user "])(
        "refuses the asked prefix %j",
        (prefix) => {
            expect(() => parsePrefixedId({ text: "user_1", prefix })).toThrow(
                /^parsePrefixedId: prefix must be letters and digits/,
            );
        },
    );

    it.each([
        "",
        "user",
        "_1",
        "user_",
        "a__1",
        "user_1-2",
        "user_1\n",
        " u_1",
    ])("gives undefined for %j", (text) => {
        expect(parsePrefixedId(text)).toBeUndefined();
    });
});
