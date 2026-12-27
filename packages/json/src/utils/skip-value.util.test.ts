import { describe, expect, it } from "vitest";
import { createSkip, skipValue } from "./skip-value.util.js";

describe("skipValue", () => {
    it.each([
        ['a: [1, {}]} {"b":1}', ' {"b":1}'],
        ['"}" , "]": 1} rest', " rest"],
        [String.raw`"a\"}" } rest`, " rest"],
        ['"a "b}" c", x} rest', " rest"],
        ['"a" "}" } rest', " rest"],
        ["a: don't} rest", " rest"],
        ["a: '}', b: ‘]’} rest", " rest"],
        ["// }\n /* } * / */ x} rest", " rest"],
        ["/* a/b } */ x} rest", " rest"],
        ["[ } ] rest", " rest"],
        ['by far",{"id":3}, "m": [1]} rest', " rest"],
        ['by far " , "m": "x"} rest', " rest"],
        ['user": {"a": 1}, "b": 2} rest', " rest"],
        ['"}', ""],
        ["{ never closed }", ""],
    ])("ends %j before %j", (text, rest) => {
        for (const size of [1, 3, text.length]) {
            const skip = createSkip(1);
            let end = 0;
            for (let index = 0; index < text.length; index += size) {
                const piece = text.slice(index, index + size);
                end += skipValue(skip, piece, 0);
            }

            expect(text.slice(end)).toBe(rest);
        }
    });
});
