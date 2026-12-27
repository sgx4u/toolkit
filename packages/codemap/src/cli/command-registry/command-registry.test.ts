import { describe, expect, it } from "vitest";
import { commandRegistry } from "./command-registry.js";

describe("commandRegistry", () => {
    it("has unique kebab-case names", () => {
        const names = commandRegistry.map((command) => command.name);
        expect(new Set(names).size).toBe(names.length);

        for (const name of names) {
            expect(name).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
        }
    });

    it("gives every command a one-line description", () => {
        for (const command of commandRegistry) {
            expect(command.description.trim()).not.toBe("");
            expect(command.description).not.toContain("\n");
        }
    });
});
