/**
 * Named alphabets for ids, such as URL-safe, Base58 and no look-alikes.
 *
 * Pass one to `createNanoId`. `urlSafe` has 64 characters that need no
 * escaping in an address. `base62` is digits and letters. `base58` leaves out
 * `0`, `O`, `I` and `l`. `lowercase` is digits and lowercase letters, for
 * names that ignore case. `digits` is `0` to `9`. `noLookAlikes` is uppercase
 * letters and digits without `0`, `O`, `1`, `I` and `L`.
 *
 * @example
 * ID_ALPHABETS.digits // "0123456789"
 */
export const ID_ALPHABETS: Readonly<{
    urlSafe: string;
    base62: string;
    base58: string;
    lowercase: string;
    digits: string;
    noLookAlikes: string;
}> = /* @__PURE__ */ Object.freeze({
    urlSafe: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-",
    base62: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
    base58: "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz",
    lowercase: "0123456789abcdefghijklmnopqrstuvwxyz",
    digits: "0123456789",
    noLookAlikes: "23456789ABCDEFGHJKMNPQRSTUVWXYZ",
});
