import { describe, expect, it } from "vitest";
import { redactText } from "../redact-text/redact-text.js";
import { createRedactionStream } from "./create-redaction-stream.js";
import type { CreateRedactionStreamArgumentsType } from "./create-redaction-stream.type.js";
import { restoreText } from "../restore-text/restore-text.js";

/** Writes the chunks through a stream and joins what comes out. */
async function run(
    stream: TransformStream<string, string>,
    chunks: string[],
): Promise<string> {
    const source = new ReadableStream<string>({
        start: (controller) => {
            for (const chunk of chunks) controller.enqueue(chunk);
            controller.close();
        },
    });
    let output = "";
    const sink = new WritableStream<string>({
        write: (chunk) => {
            output += chunk;
        },
    });
    await source.pipeThrough(stream).pipeTo(sink);

    return output;
}

/** Cuts text into chunks of one size. */
function cutInto(text: string, size: number): string[] {
    const chunks: string[] = [];
    for (let index = 0; index < text.length; index += size) {
        chunks.push(text.slice(index, index + size));
    }

    return chunks;
}

const filler = "plain words ".repeat(40);
const text = `${filler}mail jane@example.com card 4111 1111 1111 1111 ${filler}ring +91 98765 43210 ${filler}`;

describe("createRedactionStream", () => {
    it.each([1, 7, 100, 5000])(
        "gives the same result for chunks of %i",
        async (size) => {
            const { stream, vault } = createRedactionStream();
            const whole = redactText(text);
            expect(await run(stream, cutInto(text, size))).toBe(whole.text);
            expect(vault).toEqual(whole.vault);
        },
    );

    it("holds a private key block that is still open", async () => {
        const dashes = "-----";
        const block = `${dashes}BEGIN PRIVATE KEY${dashes}\n${"AAAA ".repeat(300)}\n${dashes}END PRIVATE KEY${dashes}`;
        const { stream } = createRedactionStream();
        expect(await run(stream, cutInto(`key: ${block} done`, 50))).toBe(
            "key: [SECRET_1] done",
        );
    });

    it("holds a long token and lets a longer one through", async () => {
        const long = `${"x".repeat(1000)} ${"y".repeat(20_000)} end`;
        const { stream } = createRedactionStream();
        expect(await run(stream, cutInto(long, 97))).toBe(long);
    });

    it("takes the options of redactText", async () => {
        const { stream } = createRedactionStream({
            replacement: "***",
            vault: {},
        });
        expect(await run(stream, ["a@b", ".co"])).toBe("***");
        expect(await run(createRedactionStream().stream, [""])).toBe("");
    });
});

describe("createRedactionStream, characters of two code units", () => {
    it.each(["a", "aa"])("never cuts one in half after %j", async (start) => {
        const text = start + "\u{1F600}".repeat(9000);
        const { stream } = createRedactionStream();
        const writer = stream.writable.getWriter();
        const written = writer.write(text).then(() => writer.close());
        const chunks: string[] = [];
        for await (const chunk of stream.readable) chunks.push(chunk);
        await written;

        expect(chunks.join("")).toBe(text);
        expect(chunks.filter((chunk) => /\p{Surrogate}/u.test(chunk))).toEqual(
            [],
        );
    });
});

describe("createRedactionStream, values with context", () => {
    it.each([1, 9, 300])(
        "finds URL passwords and header values in chunks of %i",
        async (size) => {
            const source = `${filler}postgres://admin:hunter2@db.example.com/app Authorization: Bearer abc ${filler}`;
            const { stream } = createRedactionStream();
            expect(await run(stream, cutInto(source, size))).toBe(
                redactText(source).text,
            );
        },
    );
});

describe("createRedactionStream, values that overlap", () => {
    it("writes what redactText writes, in any chunks", async () => {
        const text = `${"word ".repeat(80)}SSN 123-45-6789 4111 1111 1111 1111 ${"word ".repeat(80)}`;
        for (const size of [1, 7, 300]) {
            const { stream, vault } = createRedactionStream();
            const writer = stream.writable.getWriter();
            const read = new Response(
                stream.readable.pipeThrough(new TextEncoderStream()),
            ).text();
            for (let index = 0; index < text.length; index += size) {
                void writer.write(text.slice(index, index + size));
            }
            void writer.close();
            const written = await read;
            expect(written).toBe(redactText(text).text);
            expect(restoreText({ text: written, vault })).toBe(text);
        }
    });
});

// An empty piece inside fake tokens, so that secret scanners do not read a
// test value in this file as a real key.
const gap = "";
const keyEdge = (edge: string) => `-----${edge} PRIVATE${gap} KEY-----`;
const jwtHeader = `ey${gap}JhbGciOiJIUzI1NiJ9.eyJ`;

const secrets: [string, string][] = [
    ["github", `gh${gap}p_${"a1".repeat(18)}`],
    ["gitlab", `gl${gap}pat-abcdefghij1234567890`],
    ["aws", `AK${gap}IAIOSFODNN7EXAMPLE`],
    ["stripe", `sk${gap}_test_51FakeStripeKeyValue12`],
    ["openai", `sk-${"a".repeat(20)}T3Blb${gap}kFJ${"b".repeat(20)}`],
    ["anthropic", `sk-ant-api03-${"a".repeat(93)}AA`],
    ["slack", `xo${gap}xb-1234567890-1234567890123-abcDEF`],
    [
        "slackWebhook",
        `https://hoo${gap}ks.slack.com/services/${"X".repeat(44)}`,
    ],
    ["google", `AIza${"A".repeat(35)}`],
    [
        "bedrock",
        `bedrock-api-key-YmVkcm9jay5hbWF6b25hd3MuY29t${"a".repeat(2000)}`,
    ],
    ["npm", `np${gap}m_${"a1".repeat(18)}`],
    ["pypi", `pypi-AgEIcHlwaS5vcmc${"a".repeat(400)}`],
    ["sendgrid", `SG.${"a".repeat(22)}.${"a".repeat(43)}`],
    ["twilio", `SK${"a".repeat(32)}`],
    ["shopify", `shpat_${"a".repeat(32)}`],
    ["discord", `MTIzNDU2Nzg5MDEyMzQ1Njc4.${"b".repeat(6)}.${"c".repeat(27)}`],
    [
        "discord webhook",
        `https://discord.com/api/webhooks/1234567890/${"a".repeat(68)}`,
    ],
    ["jwt", `${jwtHeader}${"a".repeat(400)}.${"s".repeat(43)}`],
    ["huggingface", `hf_${"a".repeat(34)}`],
    ["groq", `gsk_${"a".repeat(52)}`],
    ["vercel", `vcp_${"a".repeat(56)}`],
    ["xai", `xai-${"a".repeat(80)}`],
    ["openrouter", `sk-or-v1-${"a".repeat(64)}`],
    ["digitalocean", `dop_v1_${"a".repeat(64)}`],
    ["supabase", `sbp_${"a".repeat(40)}`],
    ["linear", `lin_api_${"a".repeat(40)}`],
    ["notion", `ntn_${"1".repeat(11)}${"a".repeat(35)}`],
    ["databricks", `dapi${"a".repeat(32)}`],
    ["resend", `re_${"a".repeat(8)}_${"b".repeat(24)}`],
    ["telegram", `123456789:AA${"a".repeat(33)}`],
    ["authorization header", `Authorization: Bearer ${"a".repeat(300)}`],
    ["bearer", `Bearer ${"a1".repeat(150)}`],
    ["basic", `Basic ${btoa(`user:${"p".repeat(300)}`)}`],
    ["urlPassword", `postgres://u:${"p".repeat(450)}@h.example.com/database`],
    ["urlPassword with a slash", `redis://u:${"p/".repeat(120)}@h.test`],
    [
        "urlPassword after a long user name",
        `postgres://${"u".repeat(200)}:${"p".repeat(300)}@h.example.com`,
    ],
    [
        "privateKey",
        [keyEdge("BEGIN"), "A".repeat(300), keyEdge("END")].join("\n"),
    ],
    ["namedSecret", `password="${"q".repeat(300)}"`],
];

describe("createRedactionStream, a token over 8,192 characters", () => {
    const options: CreateRedactionStreamArgumentsType = {
        kinds: ["secret", "namedSecret"],
    };

    /** The split places at which the stream differs from `redactText`. */
    async function findDifferences(
        text: string,
        first: number,
        last: number,
    ): Promise<number[]> {
        const expected = redactText({ text, ...options }).text;
        expect(expected).toContain("_1]");
        const different: number[] = [];
        for (let split = first; split <= last; split += 1) {
            const { stream } = createRedactionStream(options);
            const chunks = [text.slice(0, split), text.slice(split)];
            if ((await run(stream, chunks)) !== expected) different.push(split);
        }

        return different;
    }

    it.each(secrets)(
        "finds %s wherever the text is cut",
        async (_, secret) => {
            // The secret arrives in two parts, late in a long token.
            const before = `${"x".repeat(9300)}","t":"`;
            const late = `${before}${secret}",${"y".repeat(100)}`;
            expect(
                await findDifferences(
                    late,
                    before.length,
                    before.length + secret.length,
                ),
            ).toEqual([]);

            // The held 8,192 characters begin at every place around it.
            const start = `${"x".repeat(1100)}","t":"`;
            const early = `${start}${secret}",${"y".repeat(8300)}`;
            const from = start.length + 8192;
            expect(
                await findDifferences(early, from - 8, from + secret.length),
            ).toEqual([]);
        },
        120_000,
    );

    it("writes all but the held part before the stream ends", async () => {
        const { stream } = createRedactionStream();
        const writer = stream.writable.getWriter();
        const reader = stream.readable.getReader();
        const written = writer.write("x".repeat(20_000));
        const { value } = await reader.read();
        await written;

        expect(value).toHaveLength(20_000 - 8192);
    });
});

describe("createRedactionStream, a URL password with @ and then #", () => {
    it("hides it when the text is cut inside it", async () => {
        const { stream } = createRedactionStream();
        const chunks = ["postgres://admin:P@ss", "w0rd#1@db.example.com/app"];
        expect(await run(stream, chunks)).toBe(
            "postgres://admin:[SECRET_1]@db.example.com/app",
        );
    });
});

describe("createRedactionStream, a YAML block value", () => {
    it("is held until it ends", async () => {
        const lines = "  secret line\n".repeat(100);
        const text = `password: |\n${lines}user: bob\n${"plain ".repeat(100)}`;
        const { stream } = createRedactionStream({ kinds: ["namedSecret"] });

        expect(await run(stream, cutInto(text, 50))).toBe(
            redactText({ text, kinds: ["namedSecret"] }).text,
        );
    });
});

describe("createRedactionStream, a lower-case key block", () => {
    it("is held until it ends", async () => {
        const marks = "-----";
        const block = `${marks}begin rsa private key${marks}\n${`${"a".repeat(64)}\n`.repeat(40)}${marks}end rsa private key${marks}`;
        const { stream } = createRedactionStream();
        const writer = stream.writable.getWriter();
        const reading = new Response(
            stream.readable.pipeThrough(new TextEncoderStream()),
        ).text();
        for (let at = 0; at < block.length; at += 64) {
            void writer.write(block.slice(at, at + 64));
        }
        void writer.close();

        expect(await reading).toBe("[SECRET_1]");
    });
});

describe("createRedactionStream, a key right after a certificate", () => {
    it("hides a quoted key whose BEGIN line joins the END line before it", async () => {
        const line = `    > ${"abcdEFGH1234".repeat(5)}`;
        const text = [
            "-----END CERTIFICATE----------BEGIN PRIVATE KEY-----",
            ...Array.from({ length: 20 }, () => line),
            "-----END PRIVATE KEY-----",
        ].join("\n");

        const { stream } = createRedactionStream();
        expect(redactText(text).text).toBe(
            "-----END CERTIFICATE-----[SECRET_1]",
        );
        expect(await run(stream, cutInto(text, 16))).toBe(
            "-----END CERTIFICATE-----[SECRET_1]",
        );
    });
});

describe("createRedactionStream, the end of the input", () => {
    async function read(chunks: string[]): Promise<string> {
        const source = new ReadableStream<string>({
            start: (controller) => {
                for (const chunk of chunks) controller.enqueue(chunk);
                controller.close();
            },
        });
        let output = "";
        for await (const chunk of source.pipeThrough(
            createRedactionStream().stream,
        )) {
            output += chunk;
        }

        return output;
    }

    const body = `${"A".repeat(64)}\n`.repeat(400);
    const begin = "-----BEGIN PRIVATE KEY-----\n";

    it("keeps a lone high surrogate", async () => {
        expect(await read(["ab\ud83d"])).toBe("ab\ud83d");
    });

    it("leaves out a long key up to its END line", async () => {
        const text = `x ${begin}${body}-----END PRIVATE KEY-----\ntail`;
        for (const size of [7, 1000, 9000]) {
            const chunks = text.match(new RegExp(`[\\s\\S]{1,${size}}`, "g"))!;
            expect(await read(chunks)).toBe("x [SECRET_1]\ntail");
        }
    });

    it("finds the END line of a long key cut at any place", async () => {
        const footer = "-----END PRIVATE KEY-----";
        for (let cut = 0; cut <= footer.length; cut += 1) {
            const chunks = [
                `x ${begin}${body}${footer.slice(0, cut)}`,
                `${footer.slice(cut)}\ntail`,
            ];
            expect(await read(chunks)).toBe("x [SECRET_1]\ntail");
        }
    });

    it("writes no half of a character", async () => {
        const source = ReadableStream.from([
            `${"\u{1f600}".repeat(10_000)}x`,
            "\u{1f600}",
        ]);
        for await (const chunk of source.pipeThrough(
            createRedactionStream().stream,
        )) {
            expect(chunk).not.toMatch(/[\uD800-\uDBFF]$/);
        }
    });

    it("hides a long key without an END line to the end", async () => {
        const chunks = `x ${begin}${body}`.match(/[\s\S]{1,500}/g)!;
        expect(await read(chunks)).toBe("x [SECRET_1]");
    });

    it("holds a long parameter list until it is whole", async () => {
        const long = ["k", "t", "n"]
            .map((letter) => `oauth_${letter}="${letter.repeat(120)}"`)
            .join(", ");
        const text = `${"x ".repeat(200)}Authorization: OAuth ${long}, oauth_signature="SEKRET1" end ${"y ".repeat(200)}`;
        for (const size of [1, 13, 300]) {
            const chunks = text.match(new RegExp(`.{1,${size}}`, "g"))!;
            expect(await read(chunks)).not.toContain("SEKRET");
        }
    });
});
