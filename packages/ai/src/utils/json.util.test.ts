import { describe, expect, it } from "vitest";
import { parseExactJson } from "./json.util.js";

describe("parseExactJson", () => {
    it("parses JSON whose numbers can be kept", () => {
        expect(parseExactJson('{"a":[1,1.5,null]}')).toEqual({
            a: [1, 1.5, null],
        });
    });

    it.each(["{", "", '{"a":[-9007199254740993]}'])(
        "gives undefined for %j",
        (text) => {
            expect(parseExactJson(text)).toBeUndefined();
        },
    );
});
