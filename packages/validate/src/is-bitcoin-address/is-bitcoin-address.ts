import { sha256 } from "./sha256.js";
import { toAsciiLowerCase } from "../utils/ascii-case.util.js";

const base58Alphabet =
    "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const bech32Alphabet = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
const bech32Constant = 1;
const bech32mConstant = 0x2bc830a3;

/**
 * Reports whether text is a Bitcoin mainnet address.
 *
 * A P2PKH address starts with `1` and a P2SH address starts with `3`;
 * both are base58check with a 20-byte hash. A native SegWit address
 * starts with `bc1`: witness version 0 uses bech32 (BIP 173) and later
 * versions use bech32m (BIP 350). Mixed case in a bech32 address, a
 * testnet prefix, a failed checksum and empty text give `false`. Nothing
 * throws and no input is mutated.
 *
 * @example
 * isBitcoinAddress("1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa") // true
 * isBitcoinAddress("3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy") // true
 * isBitcoinAddress("bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4") // true
 * isBitcoinAddress("tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx") // false
 * @see {@link isEthereumAddress} Checks the shape of an Ethereum address.
 */
export function isBitcoinAddress(text: string): boolean {
    if (text.startsWith("bc1") || text.startsWith("BC1")) {
        return isSegwitAddress(text);
    }

    return isBase58Address(text);
}

/** Whether `text` is a mainnet bech32 or bech32m SegWit address. */
function isSegwitAddress(text: string): boolean {
    if (text.length < 8 || text.length > 90) return false;
    if (hasMixedCase(text)) return false;

    const data = decodeBech32Data(toAsciiLowerCase(text).slice(3));
    if (data === undefined) return false;

    const version = data[0]!;
    if (version > 16) return false;

    const program = convertBits(data.subarray(1, data.length - 6), 5, 8);
    if (program === undefined) return false;
    if (program.length < 2 || program.length > 40) return false;
    if (version === 0 && program.length !== 20 && program.length !== 32) {
        return false;
    }

    const expected = version === 0 ? bech32Constant : bech32mConstant;

    return polymod(hrpExpand("bc"), data) === expected;
}

/** Whether `text` is a mainnet P2PKH or P2SH base58check address. */
function isBase58Address(text: string): boolean {
    if (text.length < 26 || text.length > 35) return false;

    const decoded = decodeBase58(text);
    if (decoded === undefined || decoded.length !== 25) return false;
    if (decoded[0] !== 0x00 && decoded[0] !== 0x05) return false;

    const payload = decoded.subarray(0, 21);
    const checksum = decoded.subarray(21);
    const hash = sha256(sha256(payload));

    return (
        checksum[0] === hash[0] &&
        checksum[1] === hash[1] &&
        checksum[2] === hash[2] &&
        checksum[3] === hash[3]
    );
}

/** Decodes base58 into bytes, or `undefined` for an invalid character. */
function decodeBase58(text: string): Uint8Array | undefined {
    const bytes = [0];
    for (let index = 0; index < text.length; index += 1) {
        const value = base58Alphabet.indexOf(text.charAt(index));
        if (value === -1) return undefined;

        let carry = value;
        for (let digit = 0; digit < bytes.length; digit += 1) {
            carry += bytes[digit]! * 58;
            bytes[digit] = carry & 0xff;
            carry >>= 8;
        }

        while (carry > 0) {
            bytes.push(carry & 0xff);
            carry >>= 8;
        }
    }

    let leadingZeros = 0;
    while (leadingZeros < text.length && text.charAt(leadingZeros) === "1") {
        leadingZeros += 1;
    }

    const decoded = new Uint8Array(leadingZeros + bytes.length);
    for (let index = 0; index < bytes.length; index += 1) {
        decoded[decoded.length - 1 - index] = bytes[index]!;
    }

    return decoded;
}

/** Whether `text` holds both uppercase and lowercase letters. */
function hasMixedCase(text: string): boolean {
    let lower = false;
    let upper = false;
    for (let index = 0; index < text.length; index += 1) {
        const code = text.charCodeAt(index);
        if (code >= 97 && code <= 122) lower = true;
        if (code >= 65 && code <= 90) upper = true;
        if (lower && upper) return true;
    }

    return false;
}

/** Reads the bech32 data part, including the checksum. */
function decodeBech32Data(text: string): Uint8Array | undefined {
    const data = new Uint8Array(text.length);
    for (let index = 0; index < text.length; index += 1) {
        const value = bech32Alphabet.indexOf(text.charAt(index));
        if (value === -1) return undefined;

        data[index] = value;
    }

    return data;
}

/**
 * Converts `data` from `from` bits to `to` bits, or `undefined` when the
 * padding is invalid.
 */
function convertBits(
    data: Uint8Array,
    from: number,
    to: number,
): Uint8Array | undefined {
    let accumulator = 0;
    let bits = 0;
    const result: number[] = [];
    const maxValue = (1 << to) - 1;
    for (let index = 0; index < data.length; index += 1) {
        const value = data[index]!;
        accumulator = (accumulator << from) | value;
        bits += from;
        while (bits >= to) {
            bits -= to;
            result.push((accumulator >> bits) & maxValue);
        }
    }

    if (bits >= from || ((accumulator << (to - bits)) & maxValue) !== 0) {
        return undefined;
    }

    return Uint8Array.from(result);
}

/** Expands a human-readable part for the bech32 checksum. */
function hrpExpand(hrp: string): number[] {
    const expanded: number[] = [];
    for (let index = 0; index < hrp.length; index += 1) {
        expanded.push(hrp.charCodeAt(index) >> 5);
    }

    expanded.push(0);
    for (let index = 0; index < hrp.length; index += 1) {
        expanded.push(hrp.charCodeAt(index) & 31);
    }

    return expanded;
}

/** The bech32 polymod of `hrp` plus `data`. */
function polymod(hrp: number[], data: Uint8Array): number {
    let checksum = 1;
    for (const value of hrp) {
        checksum = nextPolymod(checksum, value);
    }

    for (let index = 0; index < data.length; index += 1) {
        checksum = nextPolymod(checksum, data[index]!);
    }

    return checksum;
}

/** One step of the bech32 polymod. */
function nextPolymod(checksum: number, value: number): number {
    const top = checksum >>> 25;
    let next = ((checksum & 0x1ffffff) << 5) ^ value;
    if ((top & 1) !== 0) next ^= 0x3b6a57b2;
    if ((top & 2) !== 0) next ^= 0x26508e6d;
    if ((top & 4) !== 0) next ^= 0x1ea119fa;
    if ((top & 8) !== 0) next ^= 0x3d4233dd;
    if ((top & 16) !== 0) next ^= 0x2a1462b3;

    return next >>> 0;
}
