import { describe, expect, it } from "vitest";
import { decryptWithSecret, encryptWithSecret } from "./encryption.util.js";

const key = "A".repeat(43);

describe("encryption utils", () => {
    it("reads what it wrote", async () => {
        const bytes = new Uint8Array([7]);
        const encrypted = await encryptWithSecret({
            functionName: "f",
            bytes,
            key,
            password: undefined,
            iterations: undefined,
            context: "c",
        });

        expect(
            await decryptWithSecret({
                functionName: "f",
                encrypted,
                key,
                oldKeys: [],
                password: undefined,
                context: "c",
            }),
        ).toEqual(bytes);
    });

    it("reads one key in URL-safe and in standard Base64", async () => {
        const bytes = new Uint8Array([7]);
        const shared = {
            functionName: "f",
            password: undefined,
            context: "",
        };
        const encrypted = await encryptWithSecret({
            ...shared,
            bytes,
            key: `${"-_".repeat(21)}8`,
            iterations: undefined,
        });

        expect(
            await decryptWithSecret({
                ...shared,
                encrypted,
                key: `${"+/".repeat(21)}8=`,
                oldKeys: [],
            }),
        ).toEqual(bytes);
    });
});
