/**
 * Picks `length` characters of `alphabet`, each equally likely.
 *
 * A byte is cut to the smallest power of two that covers the alphabet, and a
 * value past the alphabet is drawn again, so no character is favoured.
 *
 * @throws {RangeError} When `random` gives no usable byte.
 * @example
 * pickCharacters({
 *     alphabet: ["a", "b"],
 *     length: 3,
 *     functionName: "createNanoId",
 *     random: (byteLength) => new Uint8Array(byteLength),
 * }) // "aaa"
 */
export function pickCharacters({
    alphabet,
    functionName,
    length,
    random,
}: {
    alphabet: readonly string[];
    functionName: string;
    length: number;
    random?: ((byteLength: number) => Uint8Array) | undefined;
}): string {
    let mask = 1;
    while (mask < alphabet.length - 1) mask = mask * 2 + 1;

    let picked = "";
    let count = 0;
    while (count < length) {
        // More than half the bytes are usable, so 64 spare bytes make a batch
        // with none impossible for a real random source.
        const bytes = readRandomBytes({
            byteLength: (length - count) * 2 + 64,
            functionName,
            random,
        });
        const before = count;
        for (
            let index = 0;
            index < bytes.length && count < length;
            index += 1
        ) {
            const character = alphabet[(bytes[index] as number) & mask];
            if (character === undefined) continue;

            picked += character;
            count += 1;
        }

        if (count === before) {
            throw new RangeError(
                `${functionName}: random must be a function that returns random bytes, received bytes that pick no character`,
            );
        }
    }

    return picked;
}

/**
 * Returns `byteLength` bytes from `random`, or from the secure random source,
 * which gives at most 65536 in one call.
 *
 * @throws {Error} When there is no `random` and the runtime has no
 * `crypto.getRandomValues`.
 * @throws {RangeError} When `random` returns fewer bytes than asked.
 * @example
 * readRandomBytes({ byteLength: 4, functionName: "createToken" }).length // 4
 */
export function readRandomBytes({
    byteLength,
    functionName,
    random,
}: {
    byteLength: number;
    functionName: string;
    random?: ((byteLength: number) => Uint8Array) | undefined;
}): Uint8Array {
    if (random !== undefined) {
        const given = random(byteLength);
        if (given.length < byteLength) {
            throw new RangeError(
                `${functionName}: random must be a function that returns ${byteLength} bytes, received ${given.length}`,
            );
        }

        return given.subarray(0, byteLength);
    }
    if (typeof globalThis.crypto?.getRandomValues !== "function") {
        throw new Error(
            `${functionName}: crypto.getRandomValues is missing, so there is no secure random source`,
        );
    }

    return globalThis.crypto.getRandomValues(new Uint8Array(byteLength));
}

/**
 * Splits an alphabet into its characters.
 *
 * @throws {RangeError} When it does not have 2 to 256 different characters.
 * @example
 * readAlphabet({ alphabet: "ab", functionName: "createNanoId" }) // ["a", "b"]
 */
export function readAlphabet({
    alphabet,
    functionName,
}: {
    alphabet: string;
    functionName: string;
}): string[] {
    const characters = [...alphabet];
    if (
        characters.length < 2 ||
        characters.length > 256 ||
        new Set(characters).size !== characters.length
    ) {
        throw new RangeError(
            `${functionName}: alphabet must be 2 to 256 different characters, received ${JSON.stringify(alphabet.slice(0, 80))}`,
        );
    }

    return characters;
}
