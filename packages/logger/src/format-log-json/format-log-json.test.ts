import { expect, it } from "vitest";
import { formatLogJson } from "./format-log-json.js";

it("keeps its own names apart from the fields", () => {
    const line = formatLogJson({
        time: new Date(0),
        level: "warn",
        message: "a\nb",
        fields: { time: 5, level: 3, message: "x", id: 1 },
    });

    expect(line).toBe(
        String.raw`{"time":"1970-01-01T00:00:00.000Z","level":"warn","message":"a\nb","_time":5,"_level":3,"_message":"x","id":1}`,
    );
});
