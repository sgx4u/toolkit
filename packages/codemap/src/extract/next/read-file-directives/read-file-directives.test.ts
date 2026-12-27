import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../../test/in-memory-source-files.js";
import { readFileDirectives } from "./read-file-directives.js";

function directivesOf(text: string): ReturnType<typeof readFileDirectives> {
    return readFileDirectives(createInMemorySourceFile(text));
}

describe("readFileDirectives", () => {
    it("reads use client and use server from the directive prologue", () => {
        expect(directivesOf('"use client";\nexport const a = 1;')).toEqual({
            client: true,
        });
        expect(
            directivesOf("'use strict';\n'use server';\nexport const a = 1;"),
        ).toEqual({ server: true });
    });

    it("ignores a directive after another statement or inside a function", () => {
        expect(directivesOf('export const a = 1;\n"use client";')).toEqual({});
        expect(directivesOf('export function act() { "use server"; }')).toEqual(
            {},
        );
        expect(directivesOf("")).toEqual({});
    });
});
