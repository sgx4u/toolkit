// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import type { DetailsType } from "../create-details/create-details.type.js";
import { renderDetails } from "./render-details.js";

const empty: DetailsType = {
    id: "a.ts#run",
    title: "run",
    kind: "function",
    notice: [],
    fields: { heading: "Inputs", items: [] },
    generics: [],
    rules: [],
    uses: [],
    usedBy: [],
};

function render(details: Partial<DetailsType>): HTMLElement {
    return renderDetails(
        { ...empty, ...details },
        {
            insideAddress: "#a.ts%23run",
            findNodeAddress: (id) => (id === "gone" ? undefined : `#${id}`),
        },
    );
}

function readTexts(element: HTMLElement, selector: string): string[] {
    return [...element.querySelectorAll(selector)].map(
        ({ textContent }) => textContent,
    );
}

describe("renderDetails", () => {
    it("lists generic parameters of a node without fields", () => {
        const element = render({
            generics: [
                { name: "T", constraint: "object", default: "Cart" },
                { name: "U" },
            ],
        });

        expect(readTexts(element, "h3")).toEqual(["Generic parameters"]);
        expect(readTexts(element, "li")).toEqual([
            "T extends object = Cart",
            "U",
        ]);
    });

    it("shows each part under its heading", () => {
        const element = render({
            location: "a.ts:3",
            summary: "Runs the job.",
            fields: {
                heading: "Inputs",
                items: [
                    { name: "job", type: "Job", text: "What to run." },
                    { name: "limit", type: "number", optional: true },
                ],
            },
            output: { type: "void", text: "Nothing." },
            rules: ["One at a time.", "Never at night."],
            uses: [
                { id: "b", kind: "class", label: "Queue", rel: "calls" },
                { id: "gone", kind: "type", label: "Old", rel: "imports" },
            ],
        });

        expect(readTexts(element, "h3")).toEqual([
            "Inputs",
            "Returns",
            "Rules",
            "Uses",
        ]);
        expect(readTexts(element, "tr")).toEqual([
            "jobJobWhat to run.",
            "limit optionalnumber",
        ]);
        expect(readTexts(element, "li")).toEqual([
            "One at a time.",
            "Never at night.",
            "Queue class",
            "Old type",
        ]);
        expect(
            [...element.querySelectorAll("a")].map((link) => [
                link.textContent,
                link.getAttribute("href"),
            ]),
        ).toEqual([
            ["Go inside", "#a.ts%23run"],
            ["Queue", "#b"],
        ]);
    });

    it("says what is wrong with a note", () => {
        const element = render({ notice: ["This has no note yet."] });
        expect(readTexts(element, "[role=note]")).toEqual([
            "This has no note yet.",
        ]);
        expect(render({}).querySelector("[role=note]")).toBeNull();
    });

    it("opens the stale reason, the full table and all users in dialogs", () => {
        const items = Array.from({ length: 9 }, (_, index) => ({
            name: `field${index}`,
            type: "string",
        }));
        const element = render({
            notice: ["The body changed."],
            stale: { changes: [], steps: [] },
            fields: { heading: "Props", items },
            usedBy: items.map(({ name }) => ({
                id: name,
                kind: "hook" as const,
                label: name,
                rel: "calls" as const,
            })),
        });
        document.body.replaceChildren(element);

        expect(element.querySelectorAll("tr")).toHaveLength(6);
        expect(element.querySelectorAll("li")).toHaveLength(8);

        const read = (button: HTMLElement): string[] => {
            button.click();
            const modal = document.querySelector("dialog");
            const texts = [
                modal?.querySelector("h2")?.textContent ?? "",
                `${modal?.querySelectorAll("tbody tr, ul li").length}`,
            ];
            modal?.close();
            return texts;
        };

        expect([...element.querySelectorAll("button")].map(read)).toEqual([
            ["Why this note is stale", "0"],
            ["Props of run", "9"],
            ["What uses run", "9"],
        ]);
    });

    it("keeps markup in a note as text, in every part", () => {
        const attack = "<img src=x onerror=alert(1)>";
        const element = render({
            title: attack,
            kind: attack,
            location: attack,
            summary: attack,
            notice: [attack],
            address: attack,
            type: attack,
            fields: {
                heading: "Props",
                items: [{ name: attack, type: attack, text: attack }],
            },
            output: { type: attack, text: attack },
            rules: [attack],
            uses: [{ id: "b", kind: "class", label: attack, rel: "calls" }],
            usedBy: [
                { id: "gone", kind: "class", label: attack, rel: "calls" },
            ],
        });

        expect(element.querySelector("img")).toBeNull();
        expect(element.textContent.split(attack)).toHaveLength(16);
    });
});
