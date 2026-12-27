import { describe, expect, it } from "vitest";
import { lintProse } from "./lint-prose.js";

const prose = {
    maxSentenceLength: 140,
    forbid: ["`", "=>", ";", "{", "}", "if ("],
};

describe("lintProse", () => {
    it("accepts one plain sentence of up to 140 characters, and blank text", () => {
        for (const text of [
            "Saves a Bookmark, e.g. a link, for the calling Account.",
            "Adds 2.5 percent to the price.",
            "a".repeat(140),
            "🙂".repeat(140),
            "",
            "  \n",
        ]) {
            expect(lintProse({ text, prose })).toEqual([]);
        }
    });

    it("names each rule the text breaks", () => {
        expect(lintProse({ text: "a".repeat(141), prose })).toEqual([
            "141 characters, at most 140 allowed",
        ]);
        expect(lintProse({ text: "Adds tax. Rounds it.", prose })).toEqual([
            "2 sentences, only one allowed",
        ]);
        expect(lintProse({ text: "Calls `save`.", prose })).toEqual([
            'contains "`"',
        ]);
        expect(
            lintProse({
                text: "if (a) { b => c; } Then it ends. Done.",
                prose,
            }),
        ).toEqual([
            "2 sentences, only one allowed",
            'contains "=>"',
            'contains ";"',
            'contains "{"',
            'contains "}"',
            'contains "if ("',
        ]);
    });

    it("allows a semicolon that joins two clauses, and no other", () => {
        expect(
            lintProse({ text: "Lists them all; newest first.", prose }),
        ).toEqual([]);

        for (const text of [
            "let total = 1;",
            "total = 1; total = 2",
            "run(); stop",
            "first;second",
            "First; then total;",
        ]) {
            expect(lintProse({ text, prose })).toEqual(['contains ";"']);
        }
    });

    it("finds `if (` only where `if` is a whole word", () => {
        for (const text of [
            "Picks a motif (colour and shape) for a card.",
            "Returns the tarif (in cents).",
        ]) {
            expect(lintProse({ text, prose })).toEqual([]);
        }
        for (const text of ["if (done) stop", "Runs (if (done) stop)"]) {
            expect(lintProse({ text, prose })).toEqual(['contains "if ("']);
        }
    });

    it("uses only the forbid list it is given", () => {
        const custom = { maxSentenceLength: 10, forbid: ["TODO"] };
        expect(lintProse({ text: "a `b`;", prose: custom })).toEqual([]);
        expect(lintProse({ text: "TODO", prose: custom })).toEqual([
            'contains "TODO"',
        ]);
    });
});
