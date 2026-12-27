import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as asyncTopic from "./async.topic.js";
import * as functionTopic from "./function.topic.js";
import * as cacheTopic from "./cache.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [asyncTopic, functionTopic, cacheTopic];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
