import { readInteger } from "../utils/integer.util.js";
import type {
    ParseSnowflakeArgumentsType,
    SnowflakeType,
} from "./parse-snowflake.type.js";

const maximumDate = 8_640_000_000_000_000;

/**
 * Reads the time, worker and counter of a snowflake id.
 *
 * The layout is 42 bits of time, 10 of worker and 12 of counter, as Discord
 * and X use it. Text must be decimal digits only. An id that is negative or
 * past 64 bits, other text, and a time past the range of `Date` give
 * `undefined`. A wrong `epoch` gives a wrong date without any sign, so pass
 * the one of the service that made the id.
 *
 * @throws {RangeError} When `epoch` is not a whole number in the range of
 * `Date`.
 * @example
 * const parts = parseSnowflake({
 *     id: "175928847299117063",
 *     epoch: 1420070400000,
 * });
 * parts?.timestamp.toISOString() // "2016-04-30T11:18:25.796Z"
 * parts?.workerId // 32
 * parts?.sequence // 7
 * @see {@link createSnowflakeFactory} Creates such ids.
 */
export function parseSnowflake({
    epoch,
    id,
}: ParseSnowflakeArgumentsType): SnowflakeType | undefined {
    const start = readInteger({
        functionName: "parseSnowflake",
        name: "epoch",
        value: epoch,
        minimum: -maximumDate,
        maximum: maximumDate,
    });
    if (typeof id === "string" && !/^\d{1,20}$/.test(id)) return undefined;

    const value = BigInt(id);
    if (value < 0n || value >= 1n << 64n) return undefined;

    const time = start + Number(value >> 22n);
    if (time > maximumDate) return undefined;

    return {
        timestamp: new Date(time),
        workerId: Number((value >> 12n) & 1023n),
        sequence: Number(value & 4095n),
    };
}
