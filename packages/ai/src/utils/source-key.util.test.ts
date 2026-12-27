import { describe, expect, it } from "vitest";
import { toSourceKey } from "./source-key.util.js";
import type { LlmSourceType } from "../read-llm-response/read-llm-response.type.js";

const source = (fields: Partial<LlmSourceType>): LlmSourceType => ({
    url: undefined,
    title: undefined,
    citedText: undefined,
    documentId: undefined,
    documentIndex: undefined,
    ...fields,
});

describe("toSourceKey", () => {
    it("tells a page apart by its URL alone", () => {
        const url = "https://a.example";

        expect(toSourceKey(source({ url, citedText: "one" }))).toBe(
            toSourceKey(source({ url, title: "A" })),
        );
    });

    it.each([
        [{ documentIndex: 0 }, { documentIndex: 1 }],
        [{ documentId: "a" }, { documentId: "b" }],
        [{ title: "A" }, { title: "B" }],
        [{ citedText: "one" }, { citedText: "two" }],
    ])("tells %o from %o", (first, second) => {
        expect(toSourceKey(source(first))).not.toBe(
            toSourceKey(source(second)),
        );
    });

    it("takes two passages of one titled document as one", () => {
        const first = source({ title: "A", citedText: "one" });
        const second = source({ title: "A", citedText: "two" });

        expect(toSourceKey(first)).toBe(toSourceKey(second));
    });
});
