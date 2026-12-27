import { describe, expect, it } from "vitest";
import { humanize } from "./humanize.js";

describe("humanize", () => {
    it("matches every example", () => {
        expect(humanize("foo_bar")).toBe("Foo bar");
        expect(humanize("don't_stop")).toBe("Don't stop");
    });

    it("drops a soft hyphen", () => {
        expect(humanize("co\u00adoperate")).toBe("Cooperate");
        expect(humanize("\u00ad")).toBe("");
    });

    it("turns a code name into a phrase", () => {
        expect(humanize("")).toBe("");
        expect(humanize("XMLHttpRequest")).toBe("Xml http request");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(humanize("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(humanize("e\u0301")).toBe("E\u0301");
        expect(humanize("foo\r\nbar")).toBe("Foo bar");
        expect(humanize("\uD800a")).toBe("\uD800 a");
        expect(humanize("مرحبا")).toBe("مرحبا");
        expect(humanize("你好")).toBe("你好");
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a_".repeat(50_000);
        const started = Date.now();
        expect(humanize(hostile).startsWith("A a")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("leaves a digit beside its letters", () => {
        expect(humanize("2nd_place")).toBe("2nd place");
    });
});

describe("humanize apostrophe after a digit", () => {
    it("keeps the apostrophe", () => {
        expect(humanize("the 90's kids")).toBe("The 90's kids");
    });
});
