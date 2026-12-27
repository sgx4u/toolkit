import { parseVersion } from "@sgx4u/code";
import { readTextArguments } from "../utils/arguments.util.js";
import type { IsSemVerArgumentsType } from "./is-sem-ver.type.js";

/**
 * Reports whether the text is a Semantic Versioning 2.0.0 version.
 *
 * The call takes the text itself or one arguments object. Major, minor and
 * patch are numeric identifiers without leading zeros. A pre-release and a
 * build suffix are optional. A number above the safe integer range is refused.
 * A leading `v` is rejected unless `allowPrefixV` is `true`. Empty text gives
 * `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isSemVer("1.2.3") // true
 * isSemVer("1.2.3-alpha.1+build") // true
 * isSemVer("v1.2.3") // false
 * isSemVer({ text: "v1.2.3", allowPrefixV: true }) // true
 * isSemVer("1.2") // false
 * @see {@link isNumericString} Checks a single ASCII number.
 */
export function isSemVer(input: string | IsSemVerArgumentsType): boolean {
    const { text, allowPrefixV = false } =
        readTextArguments<IsSemVerArgumentsType>(input);

    // `parseVersion` reads the prefix of a Git tag, as in `v1.2.3`.
    return (
        (allowPrefixV || !/^v/i.test(text)) && parseVersion(text) !== undefined
    );
}
