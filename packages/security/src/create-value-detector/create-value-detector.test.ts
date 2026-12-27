import { describe, expect, it } from "vitest";
import { createRedactionStream } from "../create-redaction-stream/create-redaction-stream.js";
import { redactObject } from "../redact-object/redact-object.js";
import { redactText } from "../redact-text/redact-text.js";
import { restoreText } from "../restore-text/restore-text.js";
import { createValueDetector } from "./create-value-detector.js";

/** The text with the values hidden and no built-in kind. */
function hide(
    text: string,
    values: readonly string[],
    isCaseSensitive?: boolean,
): string {
    const detector = createValueDetector({
        kind: "name",
        values,
        ...(isCaseSensitive === undefined ? {} : { isCaseSensitive }),
    });

    return redactText({
        text,
        kinds: [],
        detectors: [detector],
        replacement: "*",
    }).text;
}

describe("createValueDetector", () => {
    it("numbers the values and puts them back", () => {
        const detector = createValueDetector({
            kind: "name",
            values: ["Jane Doe"],
        });
        const { text, vault } = redactText({
            text: "Hi Jane Doe",
            detectors: [detector],
        });
        expect(text).toBe("Hi [NAME_1]");
        expect(restoreText({ text, vault })).toBe("Hi Jane Doe");
    });

    it.each([
        ["Annual plan of Ann.", ["Ann"], "Annual plan of *."],
        ["Jane Doe and Jane", ["Jane", "Jane Doe"], "* and *"],
        ["JANE and jane", ["Jane"], "* and *"],
        ["Jane\n  Doe and Jane\u00a0Doe", [" Jane Doe "], "* and *"],
        ["a b", ["", "  "], "a b"],
        ["José and Jose\u0301", ["Jose"], "José and Jose\u0301"],
        ["12 MG Road, Pune", ["12 MG Road"], "*, Pune"],
        ["112 MG Road", ["12 MG Road"], "112 MG Road"],
        ["x#tag# y", ["#tag#"], "x* y"],
        ["山田太郎さん", ["山田太郎"], "*さん"],
        ["김민수님", ["김민수"], "*님"],
        ["Annさん", ["Ann"], "*さん"],
        ["Владимир и Влад", ["влад"], "Владимир и *"],
        ["İstanbul İPEK ipek", ["İpek"], "İstanbul * ipek"],
        ["Straße STRAßE STRASSE", ["straße"], "* * STRASSE"],
        ["ΟΔΟΣ οδος", ["οδος"], "* *"],
        ['{"m":"hi\\nJane"}', ["Jane"], '{"m":"hi\\n*"}'],
        ["id_abc123_x", ["abc123"], "id_*_x"],
        ["Jane Doe Smith", ["Jane Doe", "Doe Smith"], "**"],
        ["😀Jane😀 𝐀Jane", ["Jane"], "😀*😀 𝐀Jane"],
    ])("hides in %j", (text, values, expected) => {
        expect(hide(text, values)).toBe(expected);
    });

    it("tells capital letters apart when asked", () => {
        expect(hide("Key KEY", ["KEY"], true)).toBe("Key *");
    });

    it("searches thousands of values in a long text", () => {
        const values = Array.from({ length: 5000 }, (_, i) => `user${i}`);
        const started = performance.now();
        expect(hide("user4999 ".repeat(10_000), values)).toBe(
            "* ".repeat(10_000),
        );
        expect(performance.now() - started).toBeLessThan(2000);
    });

    it("works in objects and streams", async () => {
        const detectors = [
            createValueDetector({ kind: "name", values: ["Jane Doe"] }),
        ];
        expect(
            redactObject({ value: { a: "Jane Doe" }, detectors }).value,
        ).toEqual({ a: "[NAME_1]" });

        const { stream } = createRedactionStream({ detectors });
        const writer = stream.writable.getWriter();
        const output = new Response(
            stream.readable.pipeThrough(new TextEncoderStream()),
        ).text();
        await writer.write("Hi Jane ");
        await writer.write("Doe");
        await writer.close();
        expect(await output).toBe("Hi [NAME_1]");
    });
});
