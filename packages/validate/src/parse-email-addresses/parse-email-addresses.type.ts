import type { EmailAddressType } from "../format-email-address/format-email-address.type.js";

/** One address read from a list. */
export type ParsedEmailAddressType = EmailAddressType & {
    /** The name of the header group the address is in, such as `Friends`. */
    group?: string;
};

/** What a list of recipients holds. */
export type ParsedEmailAddressesType = {
    /** The addresses `isEmail` accepts, in the order of the text. */
    addresses: ParsedEmailAddressType[];
    /** The entries that hold no accepted address, as typed, in order. */
    invalid: string[];
};
