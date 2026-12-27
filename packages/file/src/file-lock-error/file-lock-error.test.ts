import { describe, expect, it } from "vitest";
import { FileLockError } from "./file-lock-error.js";

describe("FileLockError", () => {
    it("is an Error that keeps the reason and the message", () => {
        const error = new FileLockError({ reason: "lost", message: "gone" });

        expect(error).toBeInstanceOf(Error);
        expect(error).toMatchObject({
            name: "FileLockError",
            reason: "lost",
            message: "gone",
        });
    });
});
