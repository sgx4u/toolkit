import { describe, expect, it } from "vitest";
import { createTaggedOutputStream } from "./create-tagged-output-stream.js";
import type { TaggedOutputPartType } from "./create-tagged-output-stream.type.js";

async function run(chunks: string[]): Promise<TaggedOutputPartType[]> {
    const source = new ReadableStream<string>({
        start(controller) {
            for (const chunk of chunks) controller.enqueue(chunk);
            controller.close();
        },
    });
    const parts: TaggedOutputPartType[] = [];
    const reader = source
        .pipeThrough(createTaggedOutputStream({ tags: ["think", "answer"] }))
        .getReader();
    for (;;) {
        const { done, value } = await reader.read();
        if (done) return parts;
        parts.push(value);
    }
}

/** Joins neighbouring pieces of one tag. */
function join(parts: TaggedOutputPartType[]): TaggedOutputPartType[] {
    const joined: TaggedOutputPartType[] = [];
    for (const part of parts) {
        const last = joined.at(-1);
        if (last && last.tag === part.tag) last.text += part.text;
        else joined.push({ ...part });
    }
    return joined;
}

describe("createTaggedOutputStream", () => {
    const reply = "<think>a<b</think>\n<answer>x</answer> y <thin";
    const expected = [
        { tag: "think", text: "a<b" },
        { tag: undefined, text: "\n" },
        { tag: "answer", text: "x" },
        { tag: undefined, text: " y <thin" },
    ];

    it("gives the same parts however the reply is cut", async () => {
        expect(join(await run([reply]))).toEqual(expected);
        expect(join(await run([...reply]))).toEqual(expected);
        for (let at = 1; at < reply.length; at += 1) {
            expect(
                join(await run([reply.slice(0, at), reply.slice(at)])),
            ).toEqual(expected);
        }
    });

    it("throws for a bad tag name", () => {
        expect(() => createTaggedOutputStream({ tags: ["a b"] })).toThrow(
            RangeError,
        );
    });
});
