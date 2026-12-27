import { describe, expect, it } from "vitest";
import { parseDotenv } from "../parse-dotenv/parse-dotenv.js";
import { updateDotenv } from "./update-dotenv.js";

describe("updateDotenv", () => {
    it("keeps comments, order, blank lines, export and line breaks", () => {
        const text =
            "\uFEFF# App\r\nexport NAME=\"Ada\" # who\r\n\r\n  PORT = 3000\r\nKEEP='x'\r\n";

        expect(
            updateDotenv({
                text,
                values: { NAME: "Bo #1", PORT: "80", KEEP: "x", NEW: "1" },
            }),
        ).toBe(
            "\uFEFF# App\r\nexport NAME='Bo #1' # who\r\n\r\n  PORT=80\r\nKEEP='x'\r\nNEW=1\r\n",
        );
    });

    it("replaces and removes a value of several lines", () => {
        const text = 'A=1\nKEY="one\ntwo" # c\nB=2';

        expect(updateDotenv({ text, values: { KEY: "three" } })).toBe(
            "A=1\nKEY=three # c\nB=2",
        );
        expect(updateDotenv({ text, values: { KEY: undefined } })).toBe(
            "A=1\nB=2",
        );
        expect(updateDotenv({ text, values: { B: undefined } })).toBe(
            'A=1\nKEY="one\ntwo" # c\n',
        );
    });

    it("changes the last of two lines and removes both", () => {
        const text = "A=1\n# note\nA=2\n";

        expect(updateDotenv({ text, values: { A: "3" } })).toBe(
            "A=1\n# note\nA=3\n",
        );
        expect(updateDotenv({ text, values: { A: undefined } })).toBe(
            "# note\n",
        );
    });

    it("adds to empty text and to text without a final line break", () => {
        expect(updateDotenv({ text: "", values: { A: "a b" } })).toBe(
            "A=a b\n",
        );
        expect(updateDotenv({ text: "A=1", values: { B: "2" } })).toBe(
            "A=1\nB=2\n",
        );
        expect(updateDotenv({ text: "A=", values: { A: "1" } })).toBe("A=1");
        expect(updateDotenv({ text: "A= # c", values: { A: "1" } })).toBe(
            "A=1 # c",
        );
    });

    it("leaves the text alone when nothing can or must change", () => {
        const text = "A=1\n";

        expect(
            updateDotenv({
                text,
                values: { A: "1", B: undefined, "no key": undefined },
            }),
        ).toBe(text);
    });

    it.each([
        ["a key dotenv cannot read", { "no key": "x" }],
        ["a value that cannot be quoted", { C: "\"'`\n" }],
    ])("gives nothing for %s, also beside a good change", (_, values) => {
        expect(
            updateDotenv({ text: "A=1\n", values: { A: "2", ...values } }),
        ).toBeUndefined();
    });

    it("does not let a value swallow a later line", () => {
        const text = "DIR=a\nB=1 # it's\n";
        const result = updateDotenv({ text, values: { DIR: " c:\\" } });

        expect(parseDotenv(result!)).toEqual({ DIR: " c:\\", B: "1" });
    });

    it("gives nothing for a change that would disturb another line", () => {
        const text = "A='x\\'\nB=1\n";

        expect(
            updateDotenv({ text, values: { B: "a'", C: "2" } }),
        ).toBeUndefined();
    });

    it("writes an empty value that a later quote cannot fill", () => {
        const result = updateDotenv({
            text: 'A=1\n"\nB=2 "',
            values: { A: "" },
        });

        expect(result).toBe("A=''\n\"\nB=2 \"");
        expect(parseDotenv(result!).A).toBe("");
    });

    it("picks a quote that an earlier value ending in a backslash does not use", () => {
        const values = { DIR: "C:\\logs #1\\", TAG: "#1" };
        const added = updateDotenv({ text: "A=1\n", values });
        expect(parseDotenv(added!)).toEqual({ A: "1", ...values });

        const changed = updateDotenv({
            text: "DIR='C:\\logs #1\\'\nTAG=x\n",
            values: { TAG: "#1" },
        });
        expect(changed).toBe("DIR='C:\\logs #1\\'\nTAG=\"#1\"\n");
    });

    it.each([
        ["A:\n", "A=2\n", ""],
        ["A:\n\nB=1\n", "A=2\n\nB=1\n", "\nB=1\n"],
    ])(
        "keeps what follows a `KEY:` line with no value in %j",
        (text, set, cut) => {
            expect(updateDotenv({ text, values: { A: "2" } })).toBe(set);
            expect(updateDotenv({ text, values: { A: undefined } })).toBe(cut);
        },
    );

    it("keeps each line break of a file that mixes them", () => {
        const text = "A=1\r\nB='x\r\ny'\rC=3\nD=4";

        expect(updateDotenv({ text, values: { B: "2", D: "5", E: "6" } })).toBe(
            "A=1\r\nB=2\rC=3\nD=5\r\nE=6\r\n",
        );
        expect(updateDotenv({ text, values: { B: undefined } })).toBe(
            "A=1\r\nC=3\nD=4",
        );
    });

    it("keeps the comment line under a `KEY:` line with no value", () => {
        const text = "A:\n# c\nB=1\n";

        expect(updateDotenv({ text, values: { A: "2" } })).toBe(
            "A=2\n# c\nB=1\n",
        );
        expect(updateDotenv({ text, values: { A: undefined } })).toBe(
            "# c\nB=1\n",
        );
    });
});
