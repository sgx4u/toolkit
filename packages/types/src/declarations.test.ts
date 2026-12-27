import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * A library that returns one of these types from a generic function, without
 * writing the return type, gets it written into its declarations. The type must
 * appear there by its name: a helper it forwards to has no name outside the
 * package, so TypeScript would write out every level of the recursion, which
 * runs out of memory.
 */

const calls = {
    CamelCase: "CamelCase<Value & string>",
    PascalCase: "PascalCase<Value & string>",
    SnakeCase: "SnakeCase<Value & string>",
    KebabCase: "KebabCase<Value & string>",
    CamelCaseKeys: "CamelCaseKeys<Value>",
    SnakeCaseKeys: "SnakeCaseKeys<Value>",
    DeepPartial: "DeepPartial<Value>",
    DeepReadonly: "DeepReadonly<Value>",
    ExclusiveUnion: "ExclusiveUnion<Value>",
    Jsonify: "Jsonify<Value>",
    PathOf: "PathOf<Value>",
    PathValue: 'PathValue<Value, "users[0].name">',
};

/** The type each wrapper has, without resolving what it stands for. */
function readWrapperTypes(): Record<string, string | undefined> {
    // TypeScript writes `/` in every path, on Windows too.
    const directory = import.meta.dirname.replaceAll("\\", "/");
    const fileName = `${directory}/declarations.virtual.ts`;
    const source = Object.entries(calls)
        .map(
            ([name, type]) =>
                `declare function make${name}<Value>(value: Value): T.${type};
                export function wrap${name}<Value>(value: Value) { return make${name}(value); }`,
        )
        .join("\n");
    const options: ts.CompilerOptions = {
        strict: true,
        skipLibCheck: true,
        types: [],
        module: ts.ModuleKind.NodeNext,
        target: ts.ScriptTarget.ES2022,
    };
    const host = ts.createCompilerHost(options);
    const readSource = host.getSourceFile.bind(host);
    host.getSourceFile = (name, ...rest) =>
        name === fileName
            ? ts.createSourceFile(
                  name,
                  `import type * as T from "./index.js";\n${source}`,
                  ts.ScriptTarget.ES2022,
              )
            : readSource(name, ...rest);
    const program = ts.createProgram([fileName], options, host);
    const checker = program.getTypeChecker();
    const file = program.getSourceFile(fileName);

    return Object.fromEntries(
        [...(file?.statements ?? [])]
            .filter((statement) => ts.isFunctionDeclaration(statement))
            .filter(({ body }) => body !== undefined)
            .map((declaration) => {
                const signature =
                    checker.getSignatureFromDeclaration(declaration);
                const type = signature?.getReturnType();

                return [
                    declaration.name?.text.replace("wrap", ""),
                    type?.aliasSymbol?.name,
                ];
            }),
    );
}

describe("the inferred return type of a generic function", () => {
    it("keeps the public name of the type", () => {
        const names = Object.keys(calls);

        expect(readWrapperTypes()).toEqual(
            Object.fromEntries(names.map((name) => [name, name])),
        );
    });
});
