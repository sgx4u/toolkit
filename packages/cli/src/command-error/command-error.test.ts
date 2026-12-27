import { describe, expect, it } from "vitest";
import { CommandError, runCommand } from "../index.js";

describe("CommandError", () => {
    it("takes the message of a failed result", async () => {
        const result = await runCommand({ command: "no-such-tool" });
        const error = new CommandError({ result });

        expect(error.message).toBe("Command not found: no-such-tool");
        expect(error.result).toBe(result);
        expect(error.cause).toBeUndefined();
        expect(error.name).toBe("CommandError");
    });

    it("has a message for a result that succeeded", async () => {
        const result = await runCommand({
            command: process.execPath,
            arguments: ["-e", ""],
        });

        expect(new CommandError({ result }).message).toBe("Command failed");
        const error = new CommandError({ result, message: "m", cause: 1 });
        expect(error.message).toBe("m");
        expect(error.cause).toBe(1);
    });
});
