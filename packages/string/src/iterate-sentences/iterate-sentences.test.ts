import { describe, expect, it } from "vitest";
import { splitSentences } from "../split-sentences/split-sentences.js";
import { iterateSentences } from "./iterate-sentences.js";

async function read(
    input: Parameters<typeof iterateSentences>[0],
): Promise<string[]> {
    const sentences: string[] = [];
    for await (const sentence of iterateSentences(input)) {
        sentences.push(sentence);
    }

    return sentences;
}

describe("iterateSentences", () => {
    const texts = [
        "Hi. How are you? I am fine!",
        "Dr. Smith paid $3.50 to J. K. Rowling in the U.S. He left.",
        "Version 3.5 is out.\nGet it at example.com. Thanks",
        "你好。再见！好",
        '"Stop." She said no. 5 is wrong...  Really?! Yes.',
    ];

    it.each(texts)("gives the sentences of %j in any chunks", async (text) => {
        const expected = splitSentences(text);
        for (const size of [1, 2, 3, 7, text.length]) {
            const chunks: string[] = [];
            for (let start = 0; start < text.length; start += size) {
                chunks.push(text.slice(start, start + size));
            }

            await expect(read(chunks)).resolves.toEqual(expected);
        }
    });

    it("gives a sentence before the chunks end", async () => {
        const events: string[] = [];
        async function* source(): AsyncGenerator<string> {
            yield "One. Tw";
            events.push("waiting");
            yield "o ";
            events.push("waiting");
            yield "more";
        }
        for await (const sentence of iterateSentences(source())) {
            events.push(sentence);
        }

        expect(events).toEqual(["waiting", "One.", "waiting", "Two more"]);
    });

    it("uses the locale", async () => {
        await expect(
            read({ chunks: ["Das ist z.B. Hier. Gut"], locale: "de" }),
        ).resolves.toEqual(["Das ist z.B. Hier.", "Gut"]);
    });

    it("gives nothing for no text", async () => {
        await expect(read([])).resolves.toEqual([]);
        await expect(read(["", "  "])).resolves.toEqual([]);
    });

    it("reads one long sentence in small chunks quickly", async () => {
        const started = Date.now();
        const chunks = [
            "a. ",
            ...Array.from({ length: 20_000 }, () => "word "),
        ];
        await read(chunks);

        expect(Date.now() - started).toBeLessThan(5000);
    });
});

describe("iterateSentences numbers after an abbreviation", () => {
    it("waits for a word with a letter", async () => {
        const text = "We sell pens, ink, etc. 24/7 for you.";
        const sentences: string[] = [];
        for await (const sentence of iterateSentences([...text])) {
            sentences.push(sentence);
        }

        expect(sentences).toEqual([text]);
    });
});

describe("iterateSentences opening marks", () => {
    it.each(["「好。」「行。」", "他说：“好。”“走吧。”", "です。（注）あり。"])(
        "matches splitSentences when %j comes a character at a time",
        async (text) => {
            const sentences: string[] = [];
            for await (const sentence of iterateSentences([...text])) {
                sentences.push(sentence);
            }
            expect(sentences).toEqual(splitSentences(text));
        },
    );
});

describe("iterateSentences closing marks", () => {
    it.each([
        "« Oui. » « Non. »",
        "«\u00a0Oui.\u00a0» Puis il part.",
        "„Ja.“ „Nein.“",
        "»Ja.« »Nein.«",
        "Er rief. »Komm!« Dann.",
        "«Sí.» «No.» ¿Qué?",
        "「はい。」「いいえ。」",
        "“Yes.” “No.”",
        "Er rief: „Halt.“ (so stand es da) und ging.",
        "Er rief: »Halt.« (so stand es da) und ging.",
        "Er rief: ‚Halt.‘ (so stand es da) und ging.",
        "「Halt.」 (so stand es da) und ging.",
        "{Halt.} (so stand es da) und ging.",
    ])(
        "matches splitSentences when %j comes a character at a time",
        async (text) => {
            await expect(read([...text])).resolves.toEqual(
                splitSentences(text),
            );
        },
    );
});
