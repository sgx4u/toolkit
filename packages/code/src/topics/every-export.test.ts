import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as diffTopic from "./diff.topic.js";
import * as gitTopic from "./git.topic.js";
import * as globTopic from "./glob.topic.js";
import * as highlightTopic from "./highlight.topic.js";
import * as versionTopic from "./version.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [
        diffTopic,
        gitTopic,
        globTopic,
        highlightTopic,
        versionTopic,
    ];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
