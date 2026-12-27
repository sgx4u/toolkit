// The test compiles a file of its own; the client itself uses no Node.
/* eslint-disable no-restricted-imports */
import { fileURLToPath } from "node:url";
/* eslint-enable no-restricted-imports */
import ts from "typescript";
import { describe, expect, it } from "vitest";

/** The errors of one file that is compiled with the DOM types only. */
function compileWithDom(source: string): string[] {
    const fileName = fileURLToPath(
        new URL("./dom-check.ts", import.meta.url),
    ).replaceAll("\\", "/");
    const options: ts.CompilerOptions = {
        strict: true,
        noEmit: true,
        module: ts.ModuleKind.NodeNext,
        target: ts.ScriptTarget.ES2022,
        lib: ["lib.es2022.d.ts", "lib.dom.d.ts"],
        types: [],
        customConditions: ["@sgx4u/source"],
        skipLibCheck: true,
    };
    const host = ts.createCompilerHost(options);
    const { getSourceFile, fileExists } = host;
    host.fileExists = (name) => name === fileName || fileExists(name);
    host.getSourceFile = (name, version) =>
        name === fileName
            ? ts.createSourceFile(name, source, version)
            : getSourceFile.call(host, name, version);
    const program = ts.createProgram([fileName], options, host);

    return ts
        .getPreEmitDiagnostics(program)
        .map((found) =>
            ts.flattenDiagnosticMessageText(found.messageText, " "),
        );
}

describe("createWebSocketClient", () => {
    it(
        "needs serialize for messages that are not text or bytes",
        { timeout: 30_000 },
        () => {
            const start =
                'import { createWebSocketClient } from "./create-web-socket-client.js";\n' +
                'const url = "ws://a";\n' +
                "type Message = { text: string };\n" +
                "const serialize = (message: Message) => JSON.stringify(message);\n";

            expect(
                compileWithDom(
                    `${start}
                    createWebSocketClient({ url }).send("a");
                    createWebSocketClient<string, "a" | "b">({ url }).send("a");
                    createWebSocketClient({ url, serialize }).send({ text: "a" });
                    createWebSocketClient<string, Message>({ url, serialize });`,
                ),
            ).toEqual([]);
            expect(
                compileWithDom(
                    `${start}createWebSocketClient<string, Message>({ url });`,
                ),
            ).toEqual([
                expect.stringContaining("Property 'serialize' is missing"),
            ]);
        },
    );
});

describe("WebSocketLikeType", () => {
    it("takes the WebSocket of the DOM", { timeout: 30_000 }, () => {
        expect(
            compileWithDom(
                'import type { WebSocketLikeType } from "./create-web-socket-client.type.js";\n' +
                    'export const socket: WebSocketLikeType = new WebSocket("ws://a");\n',
            ),
        ).toEqual([]);
    });
});
