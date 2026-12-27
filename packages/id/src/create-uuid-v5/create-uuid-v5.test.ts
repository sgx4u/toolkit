import { afterEach, describe, expect, it, vi } from "vitest";
import { UUID_NAMESPACES } from "../constants/uuid-namespaces.constant.js";
import { createUuidV5 } from "./create-uuid-v5.js";

describe("createUuidV5", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("gives the RFC 9562 example", async () => {
        await expect(
            createUuidV5({
                namespace: UUID_NAMESPACES.dns,
                name: "www.example.com",
            }),
        ).resolves.toBe("2ed6657d-e927-568b-95e1-2665a8aea6a2");
    });

    it("depends on the namespace and on the case of the name", async () => {
        const id = await createUuidV5({
            namespace: UUID_NAMESPACES.url,
            name: "https://example.com/é",
        });

        // The SHA-1 of the namespace and the UTF-8 name, from node:crypto.
        expect(id).toBe("20ecd233-a9e7-5067-a96f-fd6600ca3fda");
        await expect(
            createUuidV5({
                namespace: UUID_NAMESPACES.url.toUpperCase(),
                name: "https://example.com/é",
            }),
        ).resolves.toBe(id);
        await expect(
            createUuidV5({
                namespace: UUID_NAMESPACES.url,
                name: "https://example.com/É",
            }),
        ).resolves.not.toBe(id);
    });

    it("rejects a namespace that is not a UUID", async () => {
        await expect(
            createUuidV5({ namespace: "dns", name: "a" }),
        ).rejects.toThrow(
            'createUuidV5: namespace must be a UUID, received "dns"',
        );
    });

    it("rejects without Web Crypto", async () => {
        vi.stubGlobal("crypto", {});

        await expect(
            createUuidV5({ namespace: UUID_NAMESPACES.dns, name: "a" }),
        ).rejects.toThrow("createUuidV5: crypto.subtle is missing");
    });
});
