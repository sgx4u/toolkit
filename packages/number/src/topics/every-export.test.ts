import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as numberTopic from "./number.topic.js";
import * as statisticsTopic from "./statistics.topic.js";
import * as unitTopic from "./unit.topic.js";
import * as randomTopic from "./random.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [numberTopic, statisticsTopic, unitTopic, randomTopic];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
