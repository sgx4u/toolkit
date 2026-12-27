/** A phone number or an email address of a contact. */
export type VcardValueType = {
    /** The number or the address as it was written. */
    value: string;
    /** What it is for, in lower case, such as `["work", "cell"]`. */
    types?: string[];
    /** Set on the one to use first. */
    isPreferred?: boolean;
};

/** A postal address of a contact. */
export type VcardAddressType = {
    postOfficeBox?: string;
    /** An apartment, a suite or a floor. */
    unit?: string;
    /** The street with the number, one or more lines. */
    street?: string;
    city?: string;
    /** A state, a province or a county. */
    region?: string;
    postalCode?: string;
    country?: string;
    /** What it is for, in lower case, such as `["home"]`. */
    types?: string[];
    /** Set on the one to use first. */
    isPreferred?: boolean;
};

/** The parts of a person's name. */
export type VcardNamePartsType = {
    /** Such as `"Dr."`. */
    prefix?: string;
    given?: string;
    middle?: string;
    family?: string;
    /** Such as `"Jr."`. */
    suffix?: string;
};

/** One contact. */
export type VcardType = {
    /** The name to show: of a person, or of a company. */
    name: string;
    /** The same name in parts, for sorting and greeting. */
    nameParts?: VcardNamePartsType;
    nickname?: string;
    organization?: string;
    department?: string;
    /** The job title. */
    title?: string;
    phones?: VcardValueType[];
    emails?: VcardValueType[];
    addresses?: VcardAddressType[];
    urls?: string[];
    /** Such as `"1990-04-15"`, or `"--04-15"` when the year is not known. */
    birthday?: string;
    /** A web address or a `data:` URL. */
    photo?: string;
    /** Groups the contact is in. */
    categories?: string[];
    note?: string;
    /** An id that stays the same when the contact is exported again. */
    id?: string;
};
