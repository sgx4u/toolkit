import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as localeDataTopic from "./locale-data.topic.js";
import * as i18nTopic from "./i18n.topic.js";
import * as indiaTopic from "./india.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [localeDataTopic, i18nTopic, indiaTopic];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
