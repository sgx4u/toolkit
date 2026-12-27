import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../../test/in-memory-source-files.js";
import { detectNestKind } from "./detect-nest-kind.js";

const ID = "src/subject.ts#Subject";

function kindOf(
    decorators: string,
    nestDtoIds?: ReadonlySet<string>,
): ReturnType<typeof detectNestKind> {
    const declaration = createInMemorySourceFile(
        [
            'import { Controller, Injectable, Module } from "@nestjs/common";',
            decorators,
            "export class Subject {}",
        ].join("\n"),
    ).getClassOrThrow("Subject");
    return detectNestKind({ declaration, id: ID, nestDtoIds });
}

describe("detectNestKind", () => {
    it("reads a module, a controller and a provider from their decorators", () => {
        expect(kindOf("@Module({})")).toBe("nest-module");
        expect(kindOf('@Controller("bookmarks")')).toBe("nest-controller");
        expect(kindOf("@Injectable()")).toBe("nest-provider");
    });

    it("prefers module, then controller, then provider when a class has several", () => {
        expect(kindOf("@Injectable() @Controller() @Module({})")).toBe(
            "nest-module",
        );
        expect(kindOf("@Injectable() @Controller()")).toBe("nest-controller");
    });

    it("makes a class a DTO only when a route takes it and no Nest decorator says otherwise", () => {
        expect(kindOf("", new Set([ID]))).toBe("nest-dto");
        expect(kindOf("@Injectable()", new Set([ID]))).toBe("nest-provider");
        expect(kindOf("", new Set(["src/other.ts#Subject"]))).toBeUndefined();
        expect(kindOf("")).toBeUndefined();
    });

    it("gives no Nest kind for a same-named decorator from elsewhere", () => {
        const declaration = createInMemorySourceFile(
            [
                "function Controller(): ClassDecorator { return () => undefined; }",
                "@Controller()",
                "export class Subject {}",
            ].join("\n"),
        ).getClassOrThrow("Subject");

        expect(detectNestKind({ declaration, id: ID })).toBeUndefined();
    });
});
