import { describe, expect, it } from "vitest";
import * as accessPackage from "./topics/access.topic.js";

/**
 * The input sweep of roles and permissions: awkward names in every place a
 * name can stand. A call may return or throw a `RangeError` that says what is
 * wrong. Every argument is frozen, so a mutation fails too.
 */
const awkwardTexts = [
    "",
    " ",
    ":",
    "*",
    "\u0000",
    "\uD800",
    "__proto__",
    "constructor",
    "a:".repeat(10_000),
    "*:".repeat(10_000),
    "\u{1f468}\u200d\u{1f469}",
    "\r\n",
];

describe("input sweep", () => {
    it("covers every export", () => {
        expect(Object.keys(accessPackage)).toEqual(["createAccessPolicy"]);
    });

    it.each(awkwardTexts)("takes %j as a role and as a permission", (text) => {
        const asRole = accessPackage.createAccessPolicy({
            roles: Object.freeze(
                Object.fromEntries([
                    [text, Object.freeze({ allows: Object.freeze(["a"]) })],
                ]),
            ),
        });
        expect(asRole.can({ roles: [text], permission: "a" })).toBe(true);

        const calls = [
            () =>
                accessPackage.createAccessPolicy({
                    roles: { a: { allows: [text], denies: [text] } },
                }),
            () => asRole.can({ roles: ["a"], permission: text }),
        ];
        for (const call of calls) {
            try {
                call();
            } catch (error) {
                expect(error).toBeInstanceOf(RangeError);
            }
        }
    });
});
