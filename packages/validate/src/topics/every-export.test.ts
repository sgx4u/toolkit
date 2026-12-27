import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as validateTopic from "./validate.topic.js";
import * as emailTopic from "./email.topic.js";
import * as phoneTopic from "./phone.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [validateTopic, emailTopic, phoneTopic];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
