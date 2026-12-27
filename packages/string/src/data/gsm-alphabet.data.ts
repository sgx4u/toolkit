/**
 * The GSM 7-bit default alphabet, without the national language shift tables.
 *
 * Source: 3GPP TS 23.038, sections 6.2.1 and 6.2.1.1.
 */

/** The characters of the basic table, each one septet. */
export const gsmBasicCharacters =
    "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";

/** The characters of the extension table, each two septets. */
export const gsmExtensionCharacters = "\f^{}\\[~]|€";
