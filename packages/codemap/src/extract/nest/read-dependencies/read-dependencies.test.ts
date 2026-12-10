import { describe, expect, it } from "vitest";
import { createInMemorySourceFiles } from "../../../../test/in-memory-source-files.js";
import { readDependencies } from "./read-dependencies.js";

function dependenciesOf(
    sourcePaths?: ReadonlySet<string>,
): ReturnType<typeof readDependencies> {
    const [, subject] = createInMemorySourceFiles({
        "/repo/src/parts.ts": [
            "export class PartsService {}",
            "export interface Clock { now(): number; }",
        ].join("\n"),
        "/repo/src/subject.ts": [
            'import { Inject, Injectable } from "@nestjs/common";',
            'import { PartsService } from "./parts";',
            'import type { Clock } from "./parts";',
            "@Injectable()",
            "export class Subject {",
            "    constructor(",
            "        private readonly parts: PartsService,",
            '        @Inject("CLOCK") private readonly clock: Clock,',
            "    ) {}",
            "}",
        ].join("\n"),
    });
    const constructor = subject
        ?.getClassOrThrow("Subject")
        .getConstructors()[0];
    if (constructor === undefined) {
        throw new Error("The subject has a constructor.");
    }
    return readDependencies({ root: "/repo", constructor, sourcePaths });
}

describe("readDependencies", () => {
    it("lists each injected type, with the id of a class on the map", () => {
        expect(dependenciesOf()).toEqual([
            {
                name: "parts",
                type: "PartsService",
                from: "src/parts.ts#PartsService",
            },
            { name: "clock", type: "Clock" },
        ]);
    });

    it("leaves out from when the class's file is not listed", () => {
        expect(dependenciesOf(new Set(["src/subject.ts"]))).toEqual([
            { name: "parts", type: "PartsService" },
            { name: "clock", type: "Clock" },
        ]);
    });
});
