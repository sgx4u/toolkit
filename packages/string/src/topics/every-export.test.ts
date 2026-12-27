import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as stringTopic from "./string.topic.js";
import * as unicodeTopic from "./unicode.topic.js";
import * as emojiTopic from "./emoji.topic.js";
import * as encodingTopic from "./encoding.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [stringTopic, unicodeTopic, emojiTopic, encodingTopic];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
