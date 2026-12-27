import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as accessTopic from "./access.topic.js";
import * as cryptoTopic from "./crypto.topic.js";
import * as jwtTopic from "./jwt.topic.js";
import * as passwordTopic from "./password.topic.js";
import * as redactTopic from "./redact.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [
        accessTopic,
        cryptoTopic,
        jwtTopic,
        passwordTopic,
        redactTopic,
    ];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
