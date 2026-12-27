import type { GetTotpCodeArgumentsType } from "../get-totp-code/get-totp-code.type.js";

/** The arguments of `verifyTotpCode`. */
export type VerifyTotpCodeArgumentsType = GetTotpCodeArgumentsType & {
    /** The code a person typed. White space in it is ignored. */
    code: string;
    /**
     * How many periods before and after the current one are also accepted,
     * for a slow typist or a clock that is off: a whole number from 0 to 10.
     *
     * @defaultValue 1
     */
    window?: number;
};
