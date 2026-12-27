// @vitest-environment happy-dom
import { expect, it } from "vitest";
import type { DetailsType } from "../create-details/create-details.type.js";
import { renderUsesDialog } from "./render-uses-dialog.js";

const details: DetailsType = {
    id: "a",
    title: "a",
    kind: "function",
    notice: [],
    fields: { heading: "Inputs", items: [] },
    generics: [],
    rules: [],
    uses: [],
    usedBy: [],
};

it("lists everything that uses the node, with a link and its summary as text", () => {
    const { title, content } = renderUsesDialog(
        {
            ...details,
            usedBy: [
                {
                    id: "b",
                    kind: "hook",
                    label: "b",
                    summary: "<img src=x>",
                    rel: "calls",
                },
            ],
        },
        (id) => `#${id}`,
    );

    expect(title).toBe("What uses a");
    expect(content[0]?.textContent).toBe("b hook<img src=x>");
    expect(content[0]?.querySelector("a")?.getAttribute("href")).toBe("#b");
    expect(content[0]?.querySelector("img")).toBeNull();
});

it("says so when a caller has no summary or no place on the map", () => {
    const { content } = renderUsesDialog(
        {
            ...details,
            usedBy: [{ id: "b", kind: "hook", label: "b", rel: "calls" }],
        },
        () => undefined,
    );

    expect(content[0]?.textContent).toBe("b hookNo summary yet.");
    expect(content[0]?.querySelector("a")).toBeNull();
});
