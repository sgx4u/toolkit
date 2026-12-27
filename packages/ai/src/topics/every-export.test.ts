import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as llmTopic from "./llm.topic.js";
import * as promptTopic from "./prompt.topic.js";
import * as tokenTopic from "./token.topic.js";
import * as chunkTopic from "./chunk.topic.js";
import * as embeddingTopic from "./embedding.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [
        llmTopic,
        promptTopic,
        tokenTopic,
        chunkTopic,
        embeddingTopic,
    ];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
