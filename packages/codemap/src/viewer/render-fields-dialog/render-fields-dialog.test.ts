// @vitest-environment happy-dom
import { expect, it } from "vitest";
import { renderFieldsDialog } from "./render-fields-dialog.js";

it("shows every field and generic parameter in a table, as text", () => {
    const { title, content } = renderFieldsDialog({
        id: "a",
        title: "List",
        kind: "component",
        notice: [],
        fields: {
            heading: "Props",
            items: [
                {
                    name: "items",
                    type: "Item[]",
                    constraint: "Bookmark",
                    text: "<img src=x>",
                },
                { name: "size", type: "number", optional: true },
            ],
        },
        generics: [
            { name: "Item", constraint: "Bookmark", default: "Bookmark" },
            { name: "Score" },
        ],
        rules: [],
        uses: [],
        usedBy: [],
    });
    const rows = content
        .flatMap((element) => [...element.querySelectorAll("tr")])
        .map((row) => [...row.children].map((cell) => cell.textContent));

    expect(title).toBe("Props of List");
    expect(rows).toEqual([
        ["Name", "Type", "Optional", "Constraint", "Meaning"],
        ["items", "Item[]", "", "Bookmark", "<img src=x>"],
        ["size", "number", "yes", "", ""],
        ["Name", "Constraint", "Default"],
        ["Item", "Bookmark", "Bookmark"],
        ["Score", "", ""],
    ]);
});
