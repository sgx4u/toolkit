import { describe, expect, it } from "vitest";
import * as shellTopic from "./topics/shell.topic.js";

/**
 * The input sweep: every export is called with one ordinary text and with
 * awkward ones. A call may only return, so any throw fails. A text cannot be
 * mutated, so nothing is frozen.
 */

const texts = [
    "Hello",
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
];

describe("input sweep", () => {
    it.each(Object.entries(shellTopic))(
        "%s returns for ordinary and awkward input",
        (_name, call) => {
            for (const text of texts) {
                expect(() => call(text)).not.toThrow();
            }
        },
    );
});
