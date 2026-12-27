import { describe, expect, it } from "vitest";
import { parseSubtitles } from "./parse-subtitles.js";

describe("parseSubtitles", () => {
    it("reads SRT with CRLF, a BOM, tags and several lines", () => {
        const text =
            '\uFEFF1\r\n00:00:01,000 --> 00:00:02,000\r\n<font color="red">One</font>\r\n{\\an8}a < b\r\n\r\n\r\n2\r\n10:00:00,001 --> 10:00:00,002\r\nTwo';

        expect(parseSubtitles(text)).toEqual([
            { start: 1000, end: 2000, text: "One\na < b", id: "1" },
            { start: 36_000_001, end: 36_000_002, text: "Two", id: "2" },
        ]);
    });

    it("reads WebVTT and skips its other blocks", () => {
        const text =
            "WEBVTT - talk\n\nSTYLE\n::cue { color: red }\n\nNOTE\n00:01.000 --> 00:02.000\n\nintro\n00:01.000 --> 00:02.000 line:0\n<v Ada>Tom &amp; &lt;Jerry&gt;\n\n00:03.000 --> 00:04.000\n<c></c>";

        expect(parseSubtitles(text)).toEqual([
            {
                start: 1000,
                end: 2000,
                text: "Tom & <Jerry>",
                speaker: "Ada",
                id: "intro",
                settings: "line:0",
            },
        ]);
    });

    it("decodes quotes and reads <br> as a line break", () => {
        const text =
            "00:01.000 --> 00:02.000\nIt&#39;s &apos;a&apos;<br>&quot;b&quot;<BR />c<br/>&amp;#39;";

        expect(parseSubtitles(text)[0]!.text).toBe("It's 'a'\n\"b\"\nc\n&#39;");
    });

    it("reads the first cue after a blank line that holds spaces", () => {
        const text = "  \r\n1\r\n00:00:01,000 --> 00:00:02,000\r\nA";

        expect(parseSubtitles(text)).toEqual([
            { start: 1000, end: 2000, text: "A", id: "1" },
        ]);
    });

    it("gives nothing for other text", () => {
        expect(parseSubtitles("")).toEqual([]);
        expect(parseSubtitles("Hello\nworld")).toEqual([]);
    });

    it("gives the speaker of a cue with one voice", () => {
        const read = (payload: string) =>
            parseSubtitles(`00:01.000 --> 00:02.000\n${payload}`)[0];

        expect(
            read("<v.loud Tom &amp; Jerry>One</v>\n<v Tom &amp; Jerry>Two"),
        ).toMatchObject({
            text: "One\nTwo",
            speaker: "Tom & Jerry",
        });
        for (const payload of ["<v >One", "One"]) {
            expect(read(payload)).not.toHaveProperty("speaker");
        }
        const several = read("<v Ada>One</v> <v Bob>Two");
        expect(several).toMatchObject({ speakers: ["Ada", "Bob"] });
        expect(several).not.toHaveProperty("speaker");
    });

    it("decodes the character references of a cue", () => {
        const text =
            "&amp;lt; &lt;b&gt; &quot;a&quot; &apos;b&#39; c&nbsp;d &lrm;&rlm;e";

        expect(
            parseSubtitles(`00:01.000 --> 00:02.000\n${text}`)[0]!.text,
        ).toBe("&lt; <b> \"a\" 'b' c d \u200E\u200Fe");
    });

    it("decodes numeric character references once", () => {
        const read = (text: string): string | undefined =>
            parseSubtitles(`00:01.000 --> 00:02.000\n${text}`)[0]?.text;
        expect(read("It&#x27;s &#8217; &#34;a&#X22; &#x1F600;")).toBe(
            'It\'s \u2019 "a" \u{1F600}',
        );
        expect(read("&#38;lt; &amp;#34;")).toBe("&lt; &#34;");
        const invalid = "&#0; &#55296; &#x110000; &#99999999999; &#x;";
        expect(read(invalid)).toBe(invalid);
    });

    it("keeps the text after a line of spaces inside a cue", () => {
        expect(
            parseSubtitles(
                "WEBVTT\n\n00:00:00.000 --> 00:00:02.470\n \nhello<00:00:00.500><c> world</c>\n",
            ),
        ).toEqual([{ start: 0, end: 2470, text: "hello world" }]);
        expect(
            parseSubtitles(
                "1\n00:00:01,000 --> 00:00:02,000\n \nHello\n\t\nthere\n \n2\n00:00:03,000 --> 00:00:04,000\nBye\n \nNOTE no",
            ).map(({ id, text }) => [id, text]),
        ).toEqual([
            ["1", "Hello\nthere"],
            ["2", "Bye\nNOTE no"],
        ]);
    });

    it("keeps the text after an empty line of SRT and ends a WebVTT cue there", () => {
        const read = (text: string) =>
            parseSubtitles(text).map((cue) => [cue.id, cue.text]);

        expect(
            read(
                "1\n00:00:00,000 --> 00:00:01,000\nRead\n\nNOTE on it\n\n2\n\n00:00:01,000 --> 00:00:02,000\nNext",
            ),
        ).toEqual([
            ["1", "Read\nNOTE on it"],
            [undefined, "Next"],
        ]);
        expect(
            read("WEBVTT\n\n00:00.000 --> 00:01.000\nHello\n\nstray"),
        ).toEqual([[undefined, "Hello"]]);
    });

    it("reads cues without a blank line between them", () => {
        const read = (text: string) =>
            parseSubtitles(text).map((cue) => [cue.id, cue.text]);

        expect(
            read(
                "1\n00:00:00,000 --> 00:00:01,000\nA\n2\n00:00:01,000 --> 00:00:02,000\nB\n3\n00:00:02,000 --> 00:00:03,000\nC",
            ),
        ).toEqual([
            ["1", "A"],
            ["2", "B"],
            ["3", "C"],
        ]);
        expect(
            read(
                "1\n00:00:00,000 --> 00:00:01,000\n1984\n00:00:01,000 --> 00:00:02,000\nB",
            ),
        ).toEqual([
            ["1", "1984"],
            [undefined, "B"],
        ]);
    });

    it("reads a block of very many lines", () => {
        const cues = parseSubtitles(
            `00:01.000 --> 00:02.000\nA\n \n${"x\n".repeat(200_000)}`,
        );

        expect(cues).toHaveLength(1);
        expect(cues[0]!.text.endsWith("x\nx")).toBe(true);
    });

    it("removes timestamp tags and keeps other numbers in angle brackets", () => {
        const text =
            "00:01.000 --> 00:02.000\nPress <1> or <2.5><00:00:01.500> <00:01.700>now";

        expect(parseSubtitles(text)[0]!.text).toBe("Press <1> or <2.5> now");
    });
});
