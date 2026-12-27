import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as htmlTopic from "./html.topic.js";
import * as crawlTopic from "./crawl.topic.js";
import * as feedTopic from "./feed.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [htmlTopic, crawlTopic, feedTopic];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
