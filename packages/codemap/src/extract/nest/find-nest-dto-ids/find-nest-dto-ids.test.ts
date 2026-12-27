import { describe, expect, it } from "vitest";
import { createInMemorySourceFiles } from "../../../../test/in-memory-source-files.js";
import { findNestDtoIds } from "./find-nest-dto-ids.js";

describe("findNestDtoIds", () => {
    it("finds the classes a controller takes through @Body(), @Query() or @Param(), arrays included", () => {
        const sourceFiles = createInMemorySourceFiles({
            "/repo/src/dtos.ts": [
                "export class CreateDto {}",
                "export class QueryDto {}",
                "export class ParamsDto {}",
                "export class ItemDto {}",
                "export class Unused {}",
                "export class Plain {}",
                "export class FromLocalBody {}",
                "export interface ShapeOnly { id: string; }",
            ].join("\n"),
            "/repo/src/local.ts":
                "export function Body(): ParameterDecorator { return () => undefined; }\n",
            "/repo/src/subject.controller.ts": [
                'import { Body, Controller, Param, Post, Query } from "@nestjs/common";',
                'import { Body as LocalBody } from "./local";',
                'import { CreateDto, FromLocalBody, ItemDto, ParamsDto, Plain, QueryDto } from "./dtos";',
                'import type { ShapeOnly } from "./dtos";',
                "@Controller()",
                "export class SubjectController {",
                "    @Post()",
                "    create(@Body() body: CreateDto, @Query() query: QueryDto, @Param() params: ParamsDto) {}",
                "    many(@Body() items: ItemDto[], @Body() shape: ShapeOnly, plain: Plain) {}",
                "    local(@LocalBody() body: FromLocalBody) {}",
                "}",
                "export class NotAController {",
                "    take(@Body() body: Unused) {}",
                "}",
            ].join("\n"),
        });

        expect(
            [...findNestDtoIds({ root: "/repo", sourceFiles })].sort(),
        ).toEqual([
            "src/dtos.ts#CreateDto",
            "src/dtos.ts#ItemDto",
            "src/dtos.ts#ParamsDto",
            "src/dtos.ts#QueryDto",
        ]);
    });

    it("finds the DTO of an optional, nullable or readonly array parameter", () => {
        const sourceFiles = createInMemorySourceFiles({
            "/repo/src/subject.controller.ts": [
                'import { Body, Controller, Query } from "@nestjs/common";',
                "export class Optional {}",
                "export class Nullable {}",
                "export class List {}",
                "export class NullableItem {}",
                "export class Frozen {}",
                "@Controller()",
                "export class SubjectController {",
                "    one(@Query() a?: Optional, @Body() b?: Nullable | null) {}",
                "    many(@Body() c?: List[], @Body() d?: (NullableItem | null)[], @Body() e?: readonly Frozen[]) {}",
                "}",
            ].join("\n"),
        });

        expect(
            [...findNestDtoIds({ root: "/repo", sourceFiles })].sort(),
        ).toHaveLength(5);
    });
});
