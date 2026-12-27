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
            'import { Inject, Injectable, forwardRef } from "@nestjs/common";',
            'import { PartsService } from "./parts";',
            'import type { Clock } from "./parts";',
            "@Injectable()",
            "export class Subject {",
            "    constructor(",
            "        private readonly parts: PartsService,",
            '        @Inject("CLOCK") private readonly clock: Clock,',
            "        @Inject(forwardRef(() => PartsService)) private readonly cyclic: Clock,",
            "        @Inject(forwardRef(() => { return PartsService; })) private readonly blocked: Clock,",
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
    it("lists each injected type, with the id of a class on the map, through a Nest forwardRef too", () => {
        expect(dependenciesOf()).toEqual([
            {
                name: "parts",
                type: "PartsService",
                from: "src/parts.ts#PartsService",
            },
            { name: "clock", type: "Clock" },
            {
                name: "cyclic",
                type: "Clock",
                from: "src/parts.ts#PartsService",
            },
            { name: "blocked", type: "Clock" },
        ]);
    });

    it("leaves out from when the class's file is not listed", () => {
        expect(dependenciesOf(new Set(["src/subject.ts"]))).toEqual([
            { name: "parts", type: "PartsService" },
            { name: "clock", type: "Clock" },
            { name: "cyclic", type: "Clock" },
            { name: "blocked", type: "Clock" },
        ]);
    });

    it("resolves an optional or nullable dependency to its class", () => {
        const [, subject] = createInMemorySourceFiles({
            "/repo/src/parts.ts":
                "export class PartsService {}\nexport class Other {}",
            "/repo/src/subject.ts": [
                'import { Optional } from "@nestjs/common";',
                'import { PartsService, Other } from "./parts";',
                "export class Subject {",
                "    constructor(",
                "        @Optional() private readonly a?: PartsService,",
                "        private readonly b: PartsService | null = null,",
                "        private readonly c: PartsService | undefined | null = null,",
                "        private readonly d: PartsService | Other | null = null,",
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
        expect(
            readDependencies({ root: "/repo", constructor }).map(
                (dependency) => dependency.from,
            ),
        ).toEqual([
            "src/parts.ts#PartsService",
            "src/parts.ts#PartsService",
            "src/parts.ts#PartsService",
            undefined,
        ]);
    });
});
