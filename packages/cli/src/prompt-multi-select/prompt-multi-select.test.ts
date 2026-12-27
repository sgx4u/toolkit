import { describe, expect, it } from "vitest";
import { createFakeTerminal, keys } from "../utils/fake-terminal.util.js";
import { promptMultiSelect } from "./prompt-multi-select.js";

const options = [
    { value: 1, label: "One" },
    { value: 2, label: "Two" },
];

describe("promptMultiSelect", () => {
    it.each([
        [
            "choices in option order",
            [keys.down, " ", keys.up, " "],
            undefined,
            [1, 2],
        ],
        ["no choice", [], undefined, []],
        ["the defaults", [], [2], [2]],
        ["a choice taken back", [" "], [1, 2], [2]],
        ["a choice kept while filtered", [" ", "tw", " "], undefined, [1, 2]],
        ["Space while nothing matches", ["zz", " "], [1], [1]],
    ])("gives %s", async (_name, chunks, defaultValues, value) => {
        const terminal = createFakeTerminal();
        const answer = promptMultiSelect({
            question: "Pick",
            options,
            ...(defaultValues ? { defaultValues: defaultValues as [1] } : {}),
            ...terminal.options,
        });
        await terminal.press(...chunks, keys.enter);

        await expect(answer).resolves.toEqual({ success: true, value });
    });

    it("shows boxes, the answer and the error of validate", async () => {
        const terminal = createFakeTerminal();
        const answer = promptMultiSelect({
            question: "Pick",
            options,
            validate: (values) =>
                values.length === 0 ? "Pick at least one" : undefined,
            ...terminal.options,
        });
        await terminal.press(keys.enter);

        await expect(terminal.screen()).resolves.toEqual([
            "? Pick",
            "> [ ] One",
            "  [ ] Two",
            "Pick at least one",
        ]);
        await terminal.press(" ", keys.down, " ");
        await expect(terminal.screen()).resolves.toEqual([
            "? Pick",
            "  [x] One",
            "> [x] Two",
        ]);
        await terminal.press(keys.enter);

        await expect(answer).resolves.toEqual({ success: true, value: [1, 2] });
        await expect(terminal.screen()).resolves.toEqual(["√ Pick: One, Two"]);
    });

    it("keeps the question while an error shows in a short window", async () => {
        const terminal = createFakeTerminal({ rows: 8 });
        const answer = promptMultiSelect({
            question: "Pick",
            options: Array.from({ length: 20 }, (_, index) => ({
                value: index,
                label: `Item ${index}`,
            })),
            validate: () => "Pick at least one",
            ...terminal.options,
        });
        await terminal.press(keys.enter);

        await expect(terminal.screen()).resolves.toEqual([
            "? Pick",
            "> [ ] Item 0",
            "  [ ] Item 1",
            "  [ ] Item 2",
            "  [ ] Item 3",
            "1/20",
            "Pick at least one",
        ]);
        await terminal.press(keys.controlC);
        await answer;
    });

    it("throws for no options and an unknown default", async () => {
        await expect(
            promptMultiSelect({ question: "Q", options: [] }),
        ).rejects.toThrow(RangeError);
        await expect(
            promptMultiSelect({
                question: "Q",
                options,
                defaultValues: [1, 3 as 1],
            }),
        ).rejects.toThrow(
            "promptMultiSelect: defaultValues must be one of the option values, received 3",
        );
    });
});
