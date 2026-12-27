// @vitest-environment happy-dom
import { expect, it } from "vitest";
import { renderStaleDialog } from "./render-stale-dialog.js";

it("shows the changed hash with both values, then each command", () => {
    const { content } = renderStaleDialog({
        changes: [
            {
                hash: "bodyHash",
                reason: "The body changed.",
                reviewed: "aaaa",
                current: "bbbb",
            },
        ],
        steps: [{ command: "codemap ack <b>", text: "Marks it." }],
    });

    expect(content.map(({ textContent }) => textContent)).toEqual([
        "The body changed. bodyHash was aaaa and is now bbbb.",
        "What to do",
        "If your codemap scripts pass --config, add it to each command.",
        "codemap ack <b>Marks it.",
    ]);
    expect(content[2]?.querySelector("b")).toBeNull();
});
