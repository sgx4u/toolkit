import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as dateTimeTopic from "./date-time.topic.js";
import * as holidayTopic from "./holiday.topic.js";
import * as astronomyTopic from "./astronomy.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [dateTimeTopic, holidayTopic, astronomyTopic];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
