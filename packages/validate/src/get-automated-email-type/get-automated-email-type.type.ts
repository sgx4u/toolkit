/**
 * The headers of a mail: an object by name, or pairs of a name and a value,
 * such as a `Headers`, a `Map` or a list. Names are read without case.
 */
export type EmailHeadersType =
    | Iterable<readonly [string, string | readonly string[]]>
    | Readonly<Record<string, string | readonly string[] | undefined>>;

/** What sent a mail that no person wrote. */
export type AutomatedEmailTypeType = "reply" | "bounce" | "bulk" | "generated";
