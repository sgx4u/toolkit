import { describe, expect, it } from "vitest";
import { createInMemorySourceFiles } from "../../../../test/in-memory-source-files.js";
import { readModule } from "./read-module.js";

function moduleOf(text: string): ReturnType<typeof readModule> {
    const subject = createInMemorySourceFiles({
        "/repo/src/parts.ts": [
            "export class PartsService {}",
            "export class PartsController {}",
            "export class OtherModule {}",
            "export const notAClass = 1;",
        ].join("\n"),
        "/repo/node_modules/dep/index.ts": "export class DepModule {}\n",
        "/repo/src/subject.ts": [
            'import { Module, forwardRef } from "@nestjs/common";',
            'import { forwardRef as otherForwardRef } from "@other/common";',
            'import { DepModule } from "../node_modules/dep/index";',
            'import { OtherModule, PartsController, PartsService, notAClass } from "./parts";',
            "const options = { providers: [PartsService] };",
            text,
            "export class Subject {}",
        ].join("\n"),
    }).at(-1);
    if (subject === undefined) {
        throw new Error("The subject was created.");
    }
    return readModule({
        root: "/repo",
        declaration: subject.getClassOrThrow("Subject"),
    });
}

describe("readModule", () => {
    it("lists each class by id and keeps anything else as flagged text", () => {
        expect(
            moduleOf(
                [
                    "@Module({",
                    "    imports: [DepModule, forwardRef(() => OtherModule)],",
                    "    controllers: [PartsController],",
                    '    providers: [PartsService, { provide: "CLOCK", useValue: notAClass }, notAClass],',
                    "    exports: [PartsService],",
                    "})",
                ].join("\n"),
            ),
        ).toEqual({
            imports: [
                { text: "DepModule", unresolved: true },
                { id: "src/parts.ts#OtherModule" },
            ],
            controllers: [{ id: "src/parts.ts#PartsController" }],
            providers: [
                { id: "src/parts.ts#PartsService" },
                {
                    text: '{ provide: "CLOCK", useValue: notAClass }',
                    unresolved: true,
                },
                { text: "notAClass", unresolved: true },
            ],
            exports: [{ id: "src/parts.ts#PartsService" }],
        });
    });

    it("reads through a Nest forwardRef only to a class on the map, with no body block", () => {
        expect(
            moduleOf(
                [
                    "@Module({",
                    "    imports: [",
                    "        forwardRef(() => (OtherModule)),",
                    "        forwardRef(() => DepModule),",
                    "        forwardRef(() => { return OtherModule; }),",
                    "        otherForwardRef(() => OtherModule),",
                    "        forwardRef(() => notAClass),",
                    "        forwardRef(() => OtherModule, 1),",
                    "        forwardRef(function () { return OtherModule; }),",
                    "    ],",
                    "})",
                ].join("\n"),
            ),
        ).toEqual({
            imports: [
                { id: "src/parts.ts#OtherModule" },
                { text: "forwardRef((…) => …)", unresolved: true },
                { text: "forwardRef((…) => …)", unresolved: true },
                { text: "otherForwardRef((…) => …)", unresolved: true },
                { text: "forwardRef((…) => …)", unresolved: true },
                { text: "forwardRef((…) => …, 1)", unresolved: true },
                { text: "forwardRef((…) => …)", unresolved: true },
            ],
        });
    });

    it("writes only the lists the decorator declares as arrays", () => {
        expect(
            moduleOf(
                "@Module({ providers: [PartsService], exports: options.providers })",
            ),
        ).toEqual({ providers: [{ id: "src/parts.ts#PartsService" }] });
    });

    it("gives an empty fact when the options are not an object literal", () => {
        expect(moduleOf("@Module(options)")).toEqual({});
        expect(moduleOf("@Module()")).toEqual({});
    });
});
