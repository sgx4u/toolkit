import { decodeBase64ToBytes, decodeBase64UrlToBytes } from "@sgx4u/string";
import {
    defaultPasswordIterations,
    maximumPasswordIterations,
    maximumPasswordLength,
} from "../constants/password.constant.js";
import { joinBytes, toBytes } from "./bytes.util.js";
import {
    assertIterations,
    assertPassword,
    derivePasswordHash,
} from "./password.util.js";
import { getSubtleCrypto } from "./subtle.util.js";
import type { CryptoKeyType } from "./subtle.util.js";

/**
 * The first byte of an encrypted result, the version of its layout. A key
 * result is this byte, the nonce and the ciphertext with its tag.
 */
const keyVersion = 1;
/**
 * A password result has the iteration count, in 4 bytes, and the salt between
 * the version byte and the nonce.
 */
const passwordVersion = 2;
const saltStart = 5;
const passwordHeaderLength = saltStart + 16;
const nonceLength = 12;
const tagLength = 16;

/** The arguments of `encryptWithSecret`. */
type EncryptWithSecretArgumentsType = {
    functionName: string;
    bytes: Uint8Array<ArrayBuffer>;
    key: string | undefined;
    password: string | undefined;
    iterations: number | undefined;
    context: string;
};

/**
 * Encrypts bytes with AES-256-GCM under a key or a password, into the version
 * byte, what derives the key of a password, a random nonce and the ciphertext
 * with its tag.
 *
 * @throws {RangeError} When not exactly one of the two is given, or an argument
 * is out of range.
 * @throws {Error} When `crypto.subtle` is missing, or the runtime refuses the
 * iteration count.
 */
export async function encryptWithSecret({
    functionName,
    bytes,
    key,
    password,
    iterations = defaultPasswordIterations,
    context,
}: EncryptWithSecretArgumentsType): Promise<Uint8Array<ArrayBuffer>> {
    assertOneSecret(functionName, key, password);
    const contextBytes = toBytes(context, functionName, "context");

    if (password === undefined) {
        return seal({
            functionName,
            header: new Uint8Array([keyVersion]),
            key: await importKey(functionName, "key", key),
            additionalData: contextBytes,
            bytes,
        });
    }

    assertIterations(functionName, iterations);
    assertPassword(functionName, password);
    const header = new Uint8Array(passwordHeaderLength);
    header[0] = passwordVersion;
    new DataView(header.buffer).setUint32(1, iterations);
    crypto.getRandomValues(header.subarray(saltStart));

    return seal({
        functionName,
        header,
        key: await deriveAesKey(functionName, password, header),
        additionalData: joinBytes(header, contextBytes),
        bytes,
    });
}

/** The arguments of `decryptWithSecret`. */
type DecryptWithSecretArgumentsType = {
    functionName: string;
    encrypted: Uint8Array<ArrayBuffer>;
    key: string | undefined;
    oldKeys: readonly string[];
    password: string | undefined;
    context: string;
};

/**
 * Decrypts what `encryptWithSecret` wrote, with the password, or with the key
 * and then the old keys.
 *
 * Gives `undefined` for another layout, a wrong key or password, another
 * context or a changed byte.
 *
 * @throws {RangeError} When not exactly one of key and password is given, or a
 * key is not 32 bytes.
 * @throws {Error} When `crypto.subtle` is missing, or the runtime refuses the
 * iteration count of the result.
 */
export async function decryptWithSecret({
    functionName,
    encrypted,
    key,
    oldKeys,
    password,
    context,
}: DecryptWithSecretArgumentsType): Promise<
    Uint8Array<ArrayBuffer> | undefined
> {
    assertOneSecret(functionName, key, password);
    if (password !== undefined) {
        return decryptWithPassword(functionName, encrypted, password, context);
    }

    const keys = [await importKey(functionName, "key", key)];
    for (const oldKey of oldKeys) {
        keys.push(await importKey(functionName, "oldKeys", oldKey));
    }

    const additionalData = toBytes(context, functionName, "context");
    if (
        encrypted[0] !== keyVersion ||
        encrypted.length < 1 + nonceLength + tagLength
    ) {
        return undefined;
    }

    for (const candidate of keys) {
        const bytes = await open({
            functionName,
            encrypted,
            headerLength: 1,
            key: candidate,
            additionalData,
        });
        if (bytes !== undefined) return bytes;
    }

    return undefined;
}

/**
 * Rejects a call with both a key and a password, or with neither.
 *
 * @throws {RangeError} When it is one of these.
 */
function assertOneSecret(
    functionName: string,
    key: string | undefined,
    password: string | undefined,
): void {
    if ((key === undefined) !== (password === undefined)) return;

    throw new RangeError(
        `${functionName}: key or password must be given, and not both, received ${key === undefined ? "neither" : "both"}`,
    );
}

/** The arguments of `seal`. */
type SealArgumentsType = {
    functionName: string;
    header: Uint8Array<ArrayBuffer>;
    key: CryptoKeyType;
    additionalData: Uint8Array<ArrayBuffer>;
    bytes: Uint8Array<ArrayBuffer>;
};

/** Encrypts with a random nonce into the header, the nonce and the ciphertext. */
async function seal({
    functionName,
    header,
    key,
    additionalData,
    bytes,
}: SealArgumentsType): Promise<Uint8Array<ArrayBuffer>> {
    const nonce = crypto.getRandomValues(new Uint8Array(nonceLength));
    const ciphertext = await getSubtleCrypto(functionName).encrypt(
        { name: "AES-GCM", iv: nonce, additionalData },
        key,
        bytes,
    );

    return joinBytes(header, nonce, new Uint8Array(ciphertext));
}

/**
 * Decrypts a password result. A count no result has, or a password that cannot
 * be right, gives `undefined` before any derivation.
 */
async function decryptWithPassword(
    functionName: string,
    encrypted: Uint8Array<ArrayBuffer>,
    password: string,
    context: string,
): Promise<Uint8Array<ArrayBuffer> | undefined> {
    const contextBytes = toBytes(context, functionName, "context");
    if (
        encrypted[0] !== passwordVersion ||
        encrypted.length < passwordHeaderLength + nonceLength + tagLength ||
        typeof password !== "string" ||
        password.length > maximumPasswordLength
    ) {
        return undefined;
    }

    const header = encrypted.slice(0, passwordHeaderLength);
    const iterations = readIterations(header);
    // The count comes from outside: a huge one would take hours.
    if (iterations < 1 || iterations > maximumPasswordIterations) {
        return undefined;
    }

    return open({
        functionName,
        encrypted,
        headerLength: passwordHeaderLength,
        key: await deriveAesKey(functionName, password, header),
        additionalData: joinBytes(header, contextBytes),
    });
}

/** Derives the AES key from the password and the count and salt of a header. */
async function deriveAesKey(
    functionName: string,
    password: string,
    header: Uint8Array<ArrayBuffer>,
): Promise<CryptoKeyType> {
    const bytes = await derivePasswordHash({
        functionName,
        password,
        salt: header.slice(saltStart),
        iterations: readIterations(header),
        byteLength: 32,
    });

    return importAesKey(functionName, bytes);
}

/** Reads the iteration count of a password header. */
function readIterations(header: Uint8Array<ArrayBuffer>): number {
    return new DataView(header.buffer).getUint32(1);
}

/** The arguments of `open`. */
type OpenArgumentsType = {
    functionName: string;
    encrypted: Uint8Array<ArrayBuffer>;
    headerLength: number;
    key: CryptoKeyType;
    additionalData: Uint8Array<ArrayBuffer>;
};

/** Decrypts what follows the header, or `undefined` when the tag is wrong. */
async function open({
    functionName,
    encrypted,
    headerLength,
    key,
    additionalData,
}: OpenArgumentsType): Promise<Uint8Array<ArrayBuffer> | undefined> {
    const subtle = getSubtleCrypto(functionName);
    const start = headerLength + nonceLength;
    try {
        const bytes = await subtle.decrypt(
            {
                name: "AES-GCM",
                iv: encrypted.subarray(headerLength, start),
                additionalData,
            },
            key,
            encrypted.subarray(start),
        );
        return new Uint8Array(bytes);
    } catch {
        return undefined;
    }
}

/**
 * Reads a key from URL-safe or standard Base64.
 *
 * @throws {RangeError} When the text is not 32 bytes of Base64.
 */
async function importKey(
    functionName: string,
    name: string,
    key: string | undefined,
): Promise<CryptoKeyType> {
    // An environment variable that is not set is `undefined`.
    const bytes =
        typeof key === "string"
            ? (decodeBase64UrlToBytes(key) ?? decodeBase64ToBytes(key))
            : undefined;
    if (bytes?.length !== 32) {
        throw new RangeError(
            `${functionName}: ${name} must be 32 bytes as Base64 text, such as generateEncryptionKey returns`,
        );
    }

    return importAesKey(functionName, bytes);
}

/** Gives Web Crypto the 32 bytes of an AES-256-GCM key. */
function importAesKey(
    functionName: string,
    bytes: Uint8Array<ArrayBuffer>,
): Promise<CryptoKeyType> {
    return getSubtleCrypto(functionName).importKey(
        "raw",
        bytes,
        "AES-GCM",
        false,
        ["encrypt", "decrypt"],
    );
}
