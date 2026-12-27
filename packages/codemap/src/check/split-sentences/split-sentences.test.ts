import { describe, expect, it } from "vitest";
import { splitSentences } from "./split-sentences.js";

describe("splitSentences", () => {
    it("splits at a full stop, question mark or exclamation mark before a capital letter", () => {
        expect(
            splitSentences("Adds tax. Rounds it up! Why? Nobody knows"),
        ).toEqual(["Adds tax.", "Rounds it up!", "Why?", "Nobody knows"]);
        expect(splitSentences('Says "no." Then (it) stops.')).toEqual([
            'Says "no."',
            "Then (it) stops.",
        ]);
        expect(splitSentences("Ends here.\n(Another one.)")).toEqual([
            "Ends here.",
            "(Another one.)",
        ]);
    });

    it.each([
        "Keeps tags, e.g. Work and Home.",
        "Keeps the owner, i.e. Account, only.",
        "Compares Old vs. New (e.g. Monday).",
        "Adds 2.5 Percent to the price.",
        "Reads package.json and Node.JS settings.",
        "Stops at the first dot. then goes on",
        "No full stop at all",
    ])("keeps %j as one sentence", (text) => {
        expect(splitSentences(text)).toEqual([text]);
    });

    it("gives no sentence for blank text", () => {
        expect(splitSentences(" \n ")).toEqual([]);
    });
});
