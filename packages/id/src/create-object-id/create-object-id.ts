import { encodeHex } from "@sgx4u/string";
import { readRandomBytes } from "../utils/random.util.js";
import { readTime } from "../utils/time.util.js";
import type { CreateObjectIdArgumentsType } from "./create-object-id.type.js";

const functionName = "createObjectId";

/** The random value of this process and its counter, drawn on first use. */
let processState: Uint8Array | undefined;

/**
 * Creates a 24-character hexadecimal id in the layout of a MongoDB ObjectId.
 *
 * The id is 4 bytes of seconds since 1970, 5 random bytes kept for the life of
 * the process, and a 3-byte counter that starts at a random value and goes up
 * by one. Each worker thread, and each of the ESM and CommonJS builds, has its
 * own random bytes and counter. So ids of one of them sort in the order they
 * were made, while the clock does not step back and the counter does not pass
 * 16777215 and start again at zero. It is not a secret: the next id can be
 * guessed. With `random` given, the 8 bytes after the time come from it on each
 * call and there is no counter.
 *
 * @throws {RangeError} When `now` gives a time before 1970, past the 4 bytes
 * of seconds or `NaN`.
 * @throws {Error} When the runtime has no `crypto.getRandomValues`.
 * @example
 * createObjectId({
 *     now: () => 1645557742000,
 *     random: (byteLength) => new Uint8Array(byteLength),
 * }) // "621537ee0000000000000000"
 * @see {@link getObjectIdTimestamp} Reads the time back.
 */
export function createObjectId({
    now,
    random,
}: CreateObjectIdArgumentsType = {}): string {
    const time = readTime({
        functionName,
        now,
        minimum: 0,
        maximum: 2 ** 32 * 1000 - 1,
    });
    const bytes = new Uint8Array(12);
    new DataView(bytes.buffer).setUint32(0, Math.floor(time / 1000));
    bytes.set(
        random === undefined
            ? readNextState()
            : readRandomBytes({ byteLength: 8, functionName, random }),
        4,
    );

    return encodeHex(bytes);
}

/** Counts up the process state and returns it. */
function readNextState(): Uint8Array {
    if (processState === undefined) {
        processState = readRandomBytes({ byteLength: 8, functionName });

        return processState;
    }

    // Only the last 3 bytes are the counter; the carry stops before the rest.
    for (let index = 7; index >= 5; index -= 1) {
        processState[index] = (processState[index] as number) + 1;
        if (processState[index] !== 0) break;
    }

    return processState;
}
