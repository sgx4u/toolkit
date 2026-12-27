import {
    formatUuid,
    readUuidBytes,
    setUuidVersion,
} from "../utils/uuid.util.js";
import type { CreateUuidV5ArgumentsType } from "./create-uuid-v5.type.js";

/**
 * Creates the version 5 UUID of a name: the same name always gives the same
 * id.
 *
 * The id is the SHA-1 hash of the namespace and the name, as RFC 9562 lays it
 * out, in lowercase. It suits an import that must not add a row twice. It
 * hides nothing: anyone who can guess the name can make the same id. It needs
 * `crypto.subtle`, which browsers give only to `https` pages and localhost.
 *
 * @throws {RangeError} When `namespace` is not a UUID. The promise rejects.
 * @throws {Error} When the runtime has no `crypto.subtle`. The promise
 * rejects.
 * @example
 * await createUuidV5({
 *     namespace: UUID_NAMESPACES.dns,
 *     name: "www.example.com",
 * }) // "2ed6657d-e927-568b-95e1-2665a8aea6a2"
 * @see {@link createUuidV7} A new time-ordered UUID.
 */
export async function createUuidV5({
    name,
    namespace,
}: CreateUuidV5ArgumentsType): Promise<string> {
    const namespaceBytes = readUuidBytes(namespace);
    if (namespaceBytes === undefined) {
        throw new RangeError(
            `createUuidV5: namespace must be a UUID, received ${JSON.stringify(namespace.slice(0, 80))}`,
        );
    }
    if (globalThis.crypto?.subtle === undefined) {
        throw new Error("createUuidV5: crypto.subtle is missing");
    }

    const nameBytes = new TextEncoder().encode(name);
    const input = new Uint8Array(16 + nameBytes.length);
    input.set(namespaceBytes);
    input.set(nameBytes, 16);
    const hash = await globalThis.crypto.subtle.digest("SHA-1", input);
    const bytes = new Uint8Array(hash, 0, 16);
    setUuidVersion({ bytes, version: 5 });

    return formatUuid(bytes);
}
