import type { AddressFieldNameType } from "../utils/address-format.util.js";

export type { AddressFieldNameType } from "../utils/address-format.util.js";

/** Arguments of `getAddressFields`. */
export type GetAddressFieldsArgumentsType = {
    /** The ISO 3166-1 alpha-2 code of the country, in any letter case. */
    country: string;
    /**
     * Whether the address is filled in with Latin letters. China, Japan and a
     * few other countries then use another order.
     *
     * @defaultValue `true`
     */
    isLatin?: boolean;
};

/** One field of an address form. */
export type AddressFieldType = {
    /** The name of the field in `formatAddress`. */
    name: AddressFieldNameType;
    /** What the country calls it, in English, such as `ZIP code`. */
    label: string;
    /** Whether mail needs it. The recipient is never marked. */
    isRequired: boolean;
};
