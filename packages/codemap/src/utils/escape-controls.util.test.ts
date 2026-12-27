import { expect, it } from "vitest";
import { escapeControls } from "./escape-controls.util.js";

it("writes every control character as an escape and keeps the rest", () => {
    expect(escapeControls("a\nb\tc\u001b[31md\u007f\u0085é 🟠")).toBe(
        "a\\nb\\tc\\u001b[31md\\u007f\\u0085é 🟠",
    );
});
