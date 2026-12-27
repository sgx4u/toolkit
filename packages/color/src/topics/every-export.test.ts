import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as colorTopic from "./color.topic.js";
import * as contrastTopic from "./contrast.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [colorTopic, contrastTopic];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
