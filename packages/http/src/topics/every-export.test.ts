import { expect, it } from "vitest";
import * as entry from "../index.js";
import * as fetchTopic from "./fetch.topic.js";
import * as httpTopic from "./http.topic.js";
import * as urlTopic from "./url.topic.js";
import * as sseTopic from "./sse.topic.js";
import * as websocketTopic from "./websocket.topic.js";
import * as multipartTopic from "./multipart.topic.js";

it("puts every export in exactly one topic", () => {
    const topics = [
        fetchTopic,
        httpTopic,
        urlTopic,
        sseTopic,
        websocketTopic,
        multipartTopic,
    ];

    expect(topics.flatMap((topic) => Object.keys(topic)).sort()).toEqual(
        Object.keys(entry).sort(),
    );
});
