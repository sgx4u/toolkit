import { readInteger } from "../utils/integer.util.js";
import { readTime } from "../utils/time.util.js";
import type { CreateSnowflakeFactoryArgumentsType } from "./create-snowflake-factory.type.js";

const functionName = "createSnowflakeFactory";
/** The largest time after the epoch, so that an id fits a signed 64 bits: 2^41 - 1. */
const maximumElapsed = 2_199_023_255_551;

/**
 * Makes a function that creates 64-bit snowflake ids.
 *
 * An id is 41 bits of milliseconds since `epoch`, 10 bits of `workerId` and a
 * 12-bit counter, and fits a signed `BIGINT` column. It is a `bigint`, because
 * it is past the safe range of `number`: send it as text, with `String(id)`.
 * Each id of one function is larger than the one before. When 4096 ids are
 * used in one millisecond, or the clock steps back, the time in the id stays
 * ahead of the clock instead of waiting. A restart within that lead, or a
 * clock set back across a restart, can repeat ids.
 *
 * @throws {RangeError} When `workerId` is not from 0 to 1023 or `epoch` is not
 * a whole number in the range of `Date`. The returned function throws when
 * `now` gives a time before `epoch`, more than 41 bits after it, or `NaN`.
 * @example
 * const createId = createSnowflakeFactory({
 *     workerId: 1,
 *     epoch: 1420070400000,
 *     now: () => 1462015105796,
 * });
 * createId() // 175928847298990080n
 * createId() // 175928847298990081n
 * @see {@link parseSnowflake} Reads an id back.
 */
export function createSnowflakeFactory({
    epoch,
    now,
    workerId,
}: CreateSnowflakeFactoryArgumentsType): () => bigint {
    const worker = BigInt(
        readInteger({
            functionName,
            name: "workerId",
            value: workerId,
            minimum: 0,
            maximum: 1023,
        }),
    );
    const start = readInteger({
        functionName,
        name: "epoch",
        value: epoch,
        minimum: -8_640_000_000_000_000,
        maximum: 8_640_000_000_000_000,
    });
    let lastTime = -1;
    let sequence = 0;

    /** Creates the next id, larger than the last. */
    return function createNextSnowflake(): bigint {
        const elapsed =
            readTime({
                functionName,
                now,
                minimum: start,
                maximum: start + maximumElapsed,
            }) - start;
        if (elapsed > lastTime) {
            lastTime = elapsed;
            sequence = 0;
        } else if (sequence < 4095) {
            sequence += 1;
        } else {
            lastTime += 1;
            sequence = 0;
        }

        return (BigInt(lastTime) << 22n) | (worker << 12n) | BigInt(sequence);
    };
}
