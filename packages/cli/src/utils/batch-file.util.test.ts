import { describe, expect, it } from "vitest";
import { toBatchCommand } from "./batch-file.util.js";

/** Builds the call of a batch file with a plain path. */
const build = (commandArguments: string[], directory = "C:\\work") =>
    toBatchCommand({
        file: "C:\\tools\\t.cmd",
        arguments: commandArguments,
        directory,
    });

describe("toBatchCommand", () => {
    it("quotes the path and every argument", () => {
        const built = build(["a b", 'say "hi"', "end\\", "50%", ""]);

        expect(built).toMatchObject({
            arguments: [
                "/d",
                "/q",
                "/e:ON",
                "/v:OFF",
                "/s",
                "/c",
                '""C:\\tools\\t.cmd" "a b" "say ""hi""" "end\\\\" "50%%cd:~,%" """',
            ],
        });
        expect((built as { file: string }).file).toMatch(/System32.cmd\.exe$/);
    });

    it("refuses what cmd.exe cannot be given", () => {
        expect(build(["a\nb"])).toEqual({ reason: "invalidArgument" });
        expect(build([], "\\\\server\\share")).toEqual({
            reason: "invalidArgument",
        });
        expect(
            toBatchCommand({
                file: "C:\\a^\\t.cmd",
                arguments: [],
                directory: "C:\\",
            }),
        ).toEqual({ reason: "invalidArgument" });
        expect(build(["x".repeat(8191)])).toEqual({
            reason: "argumentsTooLong",
        });
    });

    it("quotes a long run of backslashes in linear time", () => {
        const started = performance.now();

        build(["\\".repeat(1_000_000) + "a"]);

        expect(performance.now() - started).toBeLessThan(2000);
    });
});
