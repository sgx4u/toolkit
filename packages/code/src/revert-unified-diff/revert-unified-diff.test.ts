import { describe, expect, it } from "vitest";
import { applyUnifiedDiff } from "../apply-unified-diff/apply-unified-diff.js";
import { formatUnifiedDiff } from "../format-unified-diff/format-unified-diff.js";
import { parseUnifiedDiff } from "../parse-unified-diff/parse-unified-diff.js";
import { stringifyUnifiedDiff } from "../stringify-unified-diff/stringify-unified-diff.js";
import { revertUnifiedDiff } from "./revert-unified-diff.js";

describe("revertUnifiedDiff", () => {
    it("gives the old text back for many texts and line ends", () => {
        for (let seed = 1; seed <= 3000; seed += 1) {
            const first = randomText(seed);
            const second = randomText(seed * 7 + 1);
            for (const contextLines of [0, 1, 3]) {
                const patch = formatUnifiedDiff({
                    first,
                    second,
                    contextLines,
                });
                expect(applyUnifiedDiff({ text: first, patch })).toEqual({
                    applied: true,
                    text: second,
                });
                expect(revertUnifiedDiff({ text: second, patch })).toEqual({
                    applied: true,
                    text: first,
                });
            }
        }
    });

    it("takes a patch of hunks only and a parsed file", () => {
        const patch = "@@ -1,2 +1,2 @@\n a\n-b\n+c\n";
        const expected = { applied: true, text: "a\nb\n" };
        expect(revertUnifiedDiff({ text: "a\nc\n", patch })).toEqual(expected);
        expect(
            revertUnifiedDiff({
                text: "a\nc\n",
                patch: parseUnifiedDiff(patch)[0]!,
            }),
        ).toEqual(expected);
    });

    it("keeps the CRLF line ends of the text", () => {
        expect(
            revertUnifiedDiff({
                text: "a\r\nc\r\n",
                patch: "@@ -1,2 +1,2 @@\n a\n-b\n+c\n",
            }),
        ).toEqual({ applied: true, text: "a\r\nb\r\n" });
    });

    it("fails with the index of the hunk whose new side is missing", () => {
        const patch = "@@ -1 +1 @@\n-a\n+b\n@@ -5 +5 @@\n-c\n+d\n";
        expect(revertUnifiedDiff({ text: "b\n1\n2\n3\nc\n", patch })).toEqual({
            applied: false,
            hunkIndex: 1,
        });
        expect(revertUnifiedDiff({ text: "b\n", patch: "no diff" })).toEqual({
            applied: false,
            hunkIndex: 0,
        });
        expect(revertUnifiedDiff({ text: "b\n", patch: "" })).toEqual({
            applied: true,
            text: "b\n",
        });
    });

    it("takes a filtered file object back through stringifyUnifiedDiff", () => {
        const first = "1\n2\n3\n4\n5\n6\n7\n8\n9\n";
        const [file] = parseUnifiedDiff(
            formatUnifiedDiff({
                first,
                second: "x\ny\n1\n2\n3\n4\n6\n7\n8\n9\n",
                contextLines: 0,
            }),
        );
        const kept = { ...file!, hunks: file!.hunks.slice(1) };
        const text = "1\n2\n3\n4\n6\n7\n8\n9\n";
        expect(applyUnifiedDiff({ text: first, patch: kept })).toEqual({
            applied: true,
            text,
        });
        // The removed line goes to `newStart`, which counts the dropped hunk.
        expect(revertUnifiedDiff({ text, patch: kept })).toEqual({
            applied: true,
            text: "1\n2\n3\n4\n6\n7\n5\n8\n9\n",
        });
        expect(
            revertUnifiedDiff({ text, patch: stringifyUnifiedDiff([kept])! }),
        ).toEqual({ applied: true, text: first });
    });
});

/** A short deterministic text with mixed line ends and repeated lines. */
function randomText(seed: number): string {
    let value = seed;
    const next = (count: number): number => {
        value = (value * 75 + 74) % 65_537;
        return value % count;
    };
    const style = next(3);
    const count = next(6);
    let text = "";
    for (let index = 0; index < count; index += 1) {
        text += ["a", "b", "", "-- c", "++ d"][next(5)] as string;
        if (index < count - 1 || next(2) === 0) {
            text +=
                style === 0 || (style === 2 && next(2) === 0) ? "\n" : "\r\n";
        }
    }

    return text;
}
