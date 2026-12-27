import { commonPasswords } from "../data/common-passwords.data.js";

let ranks: ReadonlyMap<string, number> | undefined;

/**
 * The common passwords in lowercase, each with its place in the list, counted
 * from 1. The map is built on the first call.
 */
export function readCommonPasswordRanks(): ReadonlyMap<string, number> {
    ranks ??= new Map(
        commonPasswords
            .split("\n")
            .map((password, index) => [password, index + 1]),
    );

    return ranks;
}
