import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as arrayTopic from "./array.topic.js";
import * as treeTopic from "./tree.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [arrayTopic, treeTopic];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
