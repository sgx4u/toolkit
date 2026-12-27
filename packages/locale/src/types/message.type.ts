/** A value that a message can show or choose by. */
export type MessageValueType =
    string | number | bigint | boolean | Date | null | undefined;

/**
 * The messages of one locale, nested as deeply as you like. Declare your own
 * catalog type with `type`: TypeScript does not accept an `interface` here,
 * because it has no index signature.
 */
export type MessageCatalogType = {
    readonly [key: string]: string | MessageCatalogType;
};
