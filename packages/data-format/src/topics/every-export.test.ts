import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as dataFormatTopic from "./data-format.topic.js";
import * as xmlTopic from "./xml.topic.js";
import * as yamlTopic from "./yaml.topic.js";
import * as tomlTopic from "./toml.topic.js";
import * as spreadsheetTopic from "./spreadsheet.topic.js";
import * as zipTopic from "./zip.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [
        dataFormatTopic,
        xmlTopic,
        yamlTopic,
        tomlTopic,
        spreadsheetTopic,
        zipTopic,
    ];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
