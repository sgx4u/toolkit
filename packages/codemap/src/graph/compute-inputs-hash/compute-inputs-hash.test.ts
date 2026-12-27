import { describe, expect, it } from "vitest";
import { createFacts } from "../../../test/create-facts.js";
import { computeInputsHash } from "./compute-inputs-hash.js";

const inputs = {
    configText: '{\n    "schema": 1\n}\n',
    facts: [createFacts("src/a.ts", { run: {} }), createFacts("src/b.ts")],
    notesTexts: new Map([
        ["src/a.ts.yml", "schema: 1\nfile:\n    summary: A.\n"],
        ["_project.yml", "schema: 1\n"],
    ]),
};

describe("computeInputsHash", () => {
    it("changes with the config, a fact or a note", () => {
        const hash = computeInputsHash(inputs);
        expect(hash).toMatch(/^[0-9a-f]{12}$/u);

        const changed = [
            { ...inputs, configText: "{}\n" },
            { ...inputs, facts: [createFacts("src/a.ts"), inputs.facts[1]!] },
            {
                ...inputs,
                notesTexts: new Map([
                    ...inputs.notesTexts,
                    ["src/a.ts.yml", "schema: 1\nfile:\n    summary: B.\n"],
                ]),
            },
        ].map((other) => computeInputsHash(other));

        expect(new Set([hash, ...changed]).size).toBe(4);
    });

    it("ignores the order files were read in and Windows line endings", () => {
        expect(
            computeInputsHash({
                configText: inputs.configText.replaceAll("\n", "\r\n"),
                facts: [...inputs.facts].reverse(),
                notesTexts: new Map(
                    [...inputs.notesTexts]
                        .reverse()
                        .map(([path, text]) => [
                            path,
                            text.replaceAll("\n", "\r\n"),
                        ]),
                ),
            }),
        ).toBe(computeInputsHash(inputs));
    });
});
