import { describe, expect, it } from "vitest";
import { createInMemorySourceFiles } from "../../../../test/in-memory-source-files.js";
import {
    formatDecorator,
    readNestDecoratorName,
} from "./read-nest-decorator.js";

function decoratorsOf(
    text: string,
): ReturnType<typeof readNestDecoratorName>[] {
    const [, subject] = createInMemorySourceFiles({
        "/repo/src/decorators.ts": [
            'export { Controller } from "@nestjs/common";',
            "export function Local(): ClassDecorator { return () => undefined; }",
        ].join("\n"),
        "/repo/src/subject.ts": text,
    });
    return (subject?.getClassOrThrow("Subject").getDecorators() ?? []).map(
        readNestDecoratorName,
    );
}

describe("readNestDecoratorName", () => {
    it("names a decorator imported from @nestjs/common, called or not", () => {
        expect(
            decoratorsOf(
                [
                    'import { Controller, Injectable } from "@nestjs/common";',
                    '@Controller("bookmarks")',
                    "@Injectable",
                    "export class Subject {}",
                ].join("\n"),
            ),
        ).toEqual(["Controller", "Injectable"]);
    });

    it("gives the original name of a renamed import", () => {
        expect(
            decoratorsOf(
                [
                    'import { Controller as Routes } from "@nestjs/common";',
                    "@Routes()",
                    "export class Subject {}",
                ].join("\n"),
            ),
        ).toEqual(["Controller"]);
    });

    it("reads a decorator through a namespace import", () => {
        expect(
            decoratorsOf(
                [
                    'import * as nest from "@nestjs/common";',
                    "@nest.Controller()",
                    "export class Subject {}",
                ].join("\n"),
            ),
        ).toEqual(["Controller"]);
    });

    it("never names a decorator that is not imported from @nestjs/common", () => {
        expect(
            decoratorsOf(
                [
                    'import * as other from "./decorators";',
                    'import { Controller as Reexported, Local } from "./decorators";',
                    'import { Controller as Elsewhere } from "@other/common";',
                    "function Controller(): ClassDecorator { return () => undefined; }",
                    "const holder = { Controller };",
                    "@Controller()",
                    "@Local()",
                    "@Reexported()",
                    "@Elsewhere()",
                    "@other.Local()",
                    "@holder.Controller()",
                    "@(Controller())",
                    "export class Subject {}",
                ].join("\n"),
            ),
        ).toEqual([
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
        ]);
    });
});

describe("formatDecorator", () => {
    it("writes the decorator as one line of text", () => {
        const [subject] = createInMemorySourceFiles({
            "/repo/src/subject.ts": [
                'import { Module } from "@nestjs/common";',
                "@Module({",
                "    providers: [],",
                "})",
                "export class Subject {}",
            ].join("\n"),
        });
        const [decorator] =
            subject?.getClassOrThrow("Subject").getDecorators() ?? [];
        expect(decorator && formatDecorator(decorator)).toBe(
            "@Module({ providers: [], })",
        );
    });

    it("never carries a function in the arguments into the text", () => {
        const [subject] = createInMemorySourceFiles({
            "/repo/src/subject.ts": [
                'import { Module, forwardRef } from "@nestjs/common";',
                "@Module({ imports: [forwardRef(() => Subject)] })",
                "export class Subject {}",
            ].join("\n"),
        });
        const [decorator] =
            subject?.getClassOrThrow("Subject").getDecorators() ?? [];
        expect(decorator && formatDecorator(decorator)).toBe(
            "@Module({ imports: [forwardRef((…) => …)] })",
        );
    });
});
