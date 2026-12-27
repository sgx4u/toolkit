import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as cliTopic from "./cli.topic.js";
import * as terminalTopic from "./terminal.topic.js";
import * as processTopic from "./process.topic.js";
import * as shellTopic from "./shell.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [cliTopic, terminalTopic, processTopic, shellTopic];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
