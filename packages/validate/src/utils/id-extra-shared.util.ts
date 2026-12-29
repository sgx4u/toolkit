/*
 * Derived from stdnum 1.17.5 (MIT). Its copyright and permission notice is in
 * `src/data/tax-id.data.ts`.
 *
 * Each function gets a number that already fits the pattern of its rule. The
 * code lists are text, and a code is looked up with `includes`: every code of
 * a list has the same width, so a space between two of them never matches.
 */

import { isCalendarDate, isCompactDate } from "./birth-date.util.js";
import { passesGtin, passesLuhn } from "./checksum.util.js";
import { passesMod1110 } from "./mod11-10.util.js";
import { weightedSum } from "./weighted-sum.util.js";

// The letters of the Income Tax Department's PAN guide, checked 2026-12-25. `K`
// is in some lists elsewhere and not in that one. `parsePan` of
// `@sgx4u/locale` names the holder of each, and a test there compares them.
const panHolders = "ABCFGHJLPT";
const atOffices =
    "03 04 06 07 08 09 10 12 15 16 18 22 23 29 33 38 41 46 51 52 53 54 57 " +
    "59 61 65 67 68 69 71 72 81 82 83 84 90 91 93 97 98";
const idProvinces =
    "11 12 13 14 15 16 17 18 19 21 31 32 33 34 35 36 51 52 53 61 62 63 64 " +
    "65 71 72 73 74 75 76 81 82 91 92 93 94 95 96";
/** Numbers that were printed in an advertisement or are otherwise not in use. */
const usInvalidSsns =
    "111111111 222222222 333333333 444444444 555555555 777777777 888888888 " +
    "999999999 123123123 002281852 042103580 062360749 078051120 095073645 " +
    "128036045 135016629 141186941 165167999 165187999 165207999 165227999 " +
    "165247999 189092294 212097694 212099999 219099999 306302348 308125070 " +
    "457555462 468288779 549241889";
/** How many municipalities each department of Guatemala has, from `01` on. */
const gtCities = [
    17, 8, 16, 16, 13, 14, 19, 8, 24, 21, 9, 30, 32, 21, 8, 17, 14, 5, 11, 11,
    7, 17,
];

/**
 * What a character in an odd place adds to the check letter of an Italian
 * codice fiscale and a Cypriot VAT number: `0` and `A` first, then `1` and `B`.
 */
export const oddPlaceValues: readonly number[] = [
    1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16,
    10, 22, 25, 24, 23,
];

/** Pads a Costa Rica CPF written with hyphens. */
export function prepareCrCpf(value: string): string {
    const parts = value.split("-");
    const widths = parts.length === 3 ? [2, 4, 4] : [];
    const number = parts
        .map((part, index) => part.padStart(widths[index] ?? 0, "0"))
        .join("");

    return number.length === 9 ? `0${number}` : number;
}

/** Restores the Swedish personnummer separator. */
export function prepareSePersonnummer(value: string): string {
    const separated =
        (value.length === 10 || value.length === 12) &&
        !"-+".includes(value.charAt(value.length - 5))
            ? `${value.slice(0, -4)}-${value.slice(-4)}`
            : value;

    return `${separated.slice(0, -5).replace(/[-+]/g, "")}${separated.slice(-5)}`;
}

/** French tax number mod-511 check. */
export function extraFrNif(value: string): boolean {
    const prefix = Number(value.slice(0, 10));

    return (
        prefix > 0 && value.slice(10) === String(prefix % 511).padStart(3, "0")
    );
}

/** Austrian tax office list and Luhn. */
export function extraAtTin(value: string): boolean {
    return atOffices.includes(value.slice(0, 2)) && passesLuhn(value);
}

/** Austrian VAT check digit. */
export function extraAtUid(value: string): boolean {
    // The rule adds 4 to the Luhn sum, as a 2 in a doubled place does.
    return passesLuhn(`${value.slice(1, 8)}2${value.slice(8)}`);
}

/** Belgian national number date and checksum. */
export function extraBeNn(value: string): boolean {
    return passesBelgianCheck(value, Number(value.slice(2, 4)));
}

/** Belgian BIS number, whose month has 20 or 40 added. */
export function extraBeBis(value: string): boolean {
    const month = Number(value.slice(2, 4));

    return passesBelgianCheck(value, month < 40 ? month - 20 : month - 40);
}

/** Brazilian CPF two check digits. */
export function extraBrCpf(value: string): boolean {
    return (
        cpfDigit(value.slice(0, 9)) === value[9] &&
        cpfDigit(value.slice(0, 10)) === value[10]
    );
}

/** Czech and Slovak birth number. */
export function extraCzRc(value: string): boolean {
    const month = (Number(value.slice(2, 4)) % 50) % 20;
    let year = Number(value.slice(0, 2)) + 1900;
    if (value.length === 9) {
        if (year >= 1980) year -= 100;
        if (year > 1953) return false;
    } else if (year < 1954) {
        year += 100;
    }
    if (!isCalendarDate(String(year), String(month), value.slice(4, 6), true)) {
        return false;
    }
    if (value.length === 9) return true;

    const remainder = Number(value.slice(0, 9)) % 11;

    return value[9] === String(year < 1985 ? remainder % 10 : remainder);
}

/** German IdNr: one digit is there two or three times, and Mod 11,10. */
export function extraDeIdnr(value: string): boolean {
    const digits = value.slice(0, 10);
    const repeated = [..."0123456789"]
        .map((digit) => digits.split(digit).length - 1)
        .filter((count) => count > 1);

    return repeated.length === 1 && repeated[0]! <= 3 && passesMod1110(value);
}

/** Danish CPR birth date with century digit. */
export function extraDkCpr(value: string): boolean {
    const shortYear = Number(value.slice(4, 6));
    const centuryDigit = value.charAt(6);
    let century = 2000;
    if ("5678".includes(centuryDigit) && shortYear >= 58) century = 1800;
    else if (
        "0123".includes(centuryDigit) ||
        ("49".includes(centuryDigit) && shortYear >= 37)
    ) {
        century = 1900;
    }

    return isCalendarDate(
        String(century + shortYear),
        value.slice(2, 4),
        value.slice(0, 2),
        true,
    );
}

/** Estonian personal code date and checksum. */
export function extraEeIk(value: string): boolean {
    return hasBalticDate(value) && ikCheck(value);
}

/** Spanish DNI, NIE or K, L or M number: a letter after the number modulo 23. */
export function extraEsDni(value: string): boolean {
    if (!/^[0-9KLMXYZ]\d{7}[A-Z]$/.test(value)) return false;

    const number = value
        .slice(0, 8)
        .replace(/^[KLMX]/, "0")
        .replace("Y", "1")
        .replace("Z", "2");

    return "TRWAGMYFPDXBNJZSQVHLCKE"[Number(number) % 23] === value[8];
}

/** Spanish NIF: a DNI, an NIE, a K, L or M number, or a CIF of a company. */
export function extraEsNif(value: string): boolean {
    return extraEsDni(value) || passesCif(value);
}

/** Finnish personal identity code. */
export function extraFiHetu(value: string): boolean {
    const mark = value.charAt(6);
    let century = "20";
    if (mark === "+") century = "18";
    else if ("-UVWXY".includes(mark)) century = "19";

    return (
        isCalendarDate(
            century + value.slice(4, 6),
            value.slice(2, 4),
            value.slice(0, 2),
            true,
        ) &&
        Number(value.slice(7, 10)) >= 2 &&
        value[10] ===
            "0123456789ABCDEFHJKLMNPRSTUVWXY"[
                Number(value.slice(0, 6) + value.slice(7, 10)) % 31
            ]
    );
}

/** French NIR including Corsica departments. */
export function extraFrNir(value: string): boolean {
    const number = value.slice(0, 13).replace("2A", "19").replace("2B", "18");
    const check = 97 - (Number(number) % 97);

    return value.slice(13) === String(check).padStart(2, "0");
}

/** UK National Insurance prefix rules. */
export function extraGbNino(value: string): boolean {
    return !/^(?:.?[DFIQUV]|.O|BG|GB|KN|NK|NT|TN|ZZ)/.test(value);
}

/** Guatemala CUI region and check digit. */
export function extraGtCui(value: string): boolean {
    const cityCount = gtCities[Number(value.slice(9, 11)) - 1] ?? -1;
    if (Number(value.slice(11)) > cityCount) return false;

    const sum = weightedSum(value.slice(0, 8), {
        weights: [2, 3, 4, 5, 6, 7, 8, 9],
        modulus: 11,
    });

    return value[8] === String(sum % 10);
}

/** Irish PPS check letter. */
export function extraIePps(value: string): boolean {
    const letter = value.charAt(8);

    return (
        value[7] ===
        ieCheck(value.slice(0, 7), /[ABH]/.test(letter) ? letter : undefined)
    );
}

/** Iceland kennitala date and checksum. A company has 40 added to the day. */
export function extraIsKennitala(value: string): boolean {
    const day = Number(value.slice(0, 2));
    const century = value[9] === "9" ? "19" : "20";

    return (
        isCalendarDate(
            century + value.slice(4, 6),
            value.slice(2, 4),
            String(day > 40 ? day - 40 : day),
        ) &&
        weightedSum(value.slice(0, 9), {
            weights: [3, 2, 7, 6, 5, 4, 3, 2, 1],
            modulus: 11,
        }) === 0
    );
}

/** Italian codice fiscale of a person: check letter and birth date. */
export function extraItCodiceFiscale(value: string): boolean {
    let sum = 0;
    for (let index = 0; index < 15; index += 1) {
        // `A` to `J` count as `0` to `9` do.
        const place = Number.parseInt(value.charAt(index), 36);
        const rank = place < 10 ? place : place - 10;
        sum += index % 2 === 0 ? oddPlaceValues[rank]! : rank;
    }

    if (value.charCodeAt(15) - 65 !== sum % 26) return false;

    // Two people with one code get a letter in place of a digit.
    const digits = value.replace(/[LMNP-V]/g, (letter) =>
        String("LMNPQRSTUV".indexOf(letter)),
    );

    return isCalendarDate(
        digits.slice(6, 8),
        String("ABCDEHLMPRST".indexOf(value.charAt(8)) + 1),
        String(Number(digits.slice(9, 11)) % 40),
    );
}

/** Italian VAT office code and Luhn. */
export function extraItIva(value: string): boolean {
    const office = Number(value.slice(7, 10));

    return (
        ((office >= 1 && office <= 100) ||
            [120, 121, 888, 999].includes(office)) &&
        passesLuhn(value)
    );
}

/** Lithuanian personal code. One that starts with 9 has no birth date. */
export function extraLtAsmens(value: string): boolean {
    return (value[0] === "9" || hasBalticDate(value)) && ikCheck(value);
}

/** Dutch BSN, padded to nine digits. */
export function extraNlBsn(value: string): boolean {
    return (
        weightedSum(value.padStart(9, "0"), {
            weights: [9, 8, 7, 6, 5, 4, 3, 2, -1],
            modulus: 11,
        }) === 0
    );
}

/** Portuguese NIF / NIPC. */
export function extraPtNif(value: string): boolean {
    const sum = weightedSum(value.slice(0, 8), {
        weights: [9, 8, 7, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return value[8] === String(((11 - sum) % 11) % 10);
}

/** Romanian CUI padded checksum. */
export function extraRoCui(value: string): boolean {
    const padded = value.padStart(10, "0");
    const sum = weightedSum(padded.slice(0, 9), {
        weights: [7, 5, 3, 2, 1, 7, 5, 3, 2],
        modulus: 11,
    });

    return padded[9] === String(((10 * sum) % 11) % 10);
}

/** Swedish personnummer date and Luhn. A coordination number has 60 added to the day. */
export function extraSePersonnummer(value: string): boolean {
    const digits = value.slice(0, -5) + value.slice(-4);
    const year =
        digits.length === 12
            ? digits.slice(0, 4)
            : findSwedishCentury(value) + digits.slice(0, 2);
    const day = Number(digits.slice(-6, -4));

    return (
        Number(year) >= 1800 &&
        isCalendarDate(
            year,
            digits.slice(-8, -6),
            String(day > 60 ? day - 60 : day),
            true,
        ) &&
        passesLuhn(digits.slice(-10))
    );
}

/** Thai personal and company number checksum. */
export function extraThIdnr(value: string): boolean {
    const sum = weightedSum(value.slice(0, 12), {
        weights: [13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return value[12] === String((11 - sum) % 10);
}

/** US SSN reserved and advertising numbers. */
export function extraUsSsn(value: string): boolean {
    return (
        !/^(?:000|666|9|.{3}00|.{5}0000)/.test(value) &&
        !usInvalidSsns.includes(value)
    );
}

/** Uruguayan NIE check digit. */
export function extraUyNie(value: string): boolean {
    const sum = weightedSum(value.slice(0, 8), {
        weights: [5, 4, 3, 2, 9, 8, 7, 6],
        modulus: 11,
    });

    return value[8] === String((11 - sum) % 10);
}

/** South African ID date and Luhn. */
export function extraZaIdnr(value: string): boolean {
    return isCompactDate(value.slice(0, 6), true) && passesLuhn(value);
}

/** Chilean RUT check character. */
export function extraClRut(value: string): boolean {
    const sum = weightedSum(value.slice(0, -1), {
        reverse: true,
        weights: [9, 8, 7, 6, 5, 4],
        modulus: 11,
    });

    return value.at(-1) === "0123456789K"[sum];
}

/** Bulgarian EGN date and checksum. */
export function extraBgEgn(value: string): boolean {
    let year = 1900 + Number(value.slice(0, 2));
    let month = Number(value.slice(2, 4));
    if (month > 40) {
        year += 100;
        month -= 40;
    } else if (month > 20) {
        year -= 100;
        month -= 20;
    }
    if (!isCalendarDate(String(year), String(month), value.slice(4, 6))) {
        return false;
    }

    const sum = weightedSum(value.slice(0, 9), {
        weights: [2, 4, 8, 5, 10, 9, 7, 3, 6],
        modulus: 11,
    });

    return value[9] === String(sum % 10);
}

/** Swiss SSN: an EAN-13 of country 756. */
export function extraChSsn(value: string): boolean {
    return value.startsWith("756") && passesGtin(value);
}

/** Indonesian NPWP or NIK. */
export function extraIdNpwp(value: string): boolean {
    if (value.length === 16 && value[0] !== "0") return extraIdNik(value);

    return passesLuhn(value.slice(-15, -6));
}

/** Indonesian NIK. A woman has 40 added to the day. */
export function extraIdNik(value: string): boolean {
    if (!idProvinces.includes(value.slice(0, 2))) return false;

    const day = String(Number(value.slice(6, 8)) % 40);
    const month = value.slice(8, 10);
    const year = value.slice(10, 12);

    return (
        isCalendarDate(`19${year}`, month, day) ||
        isCalendarDate(`20${year}`, month, day)
    );
}

/** Indian PAN holder and serial. */
export function extraInPan(value: string): boolean {
    return panHolders.includes(value.charAt(3)) && value.slice(5, 9) !== "0000";
}

/** Peru CUI optional check character. */
export function extraPeCui(value: string): boolean {
    if (value.length === 8) return true;

    const sum = weightedSum(value.slice(0, 8), {
        weights: [3, 2, 7, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return value[8] === "65432110987"[sum] || value[8] === "KJIHGFEDCBA"[sum];
}

/** Ecuador CI province, third digit and Luhn. */
export function extraEcCi(value: string): boolean {
    return isEcProvince(value) && Number(value[2]) <= 6 && passesLuhn(value);
}

/** Tells whether an Ecuadorian number starts with a province code that is in use. */
export function isEcProvince(value: string): boolean {
    return /^(?:0[1-9]|1\d|2[0-4]|30|50)/.test(value);
}

/** Romania CNP date and checksum. */
export function extraRoCnp(value: string): boolean {
    let century = "19";
    if ("34".includes(value.charAt(0))) century = "18";
    else if ("56".includes(value.charAt(0))) century = "20";
    if (!isCompactDate(century + value.slice(1, 7), true)) return false;

    const sum = weightedSum(value.slice(0, 12), {
        weights: [2, 7, 9, 1, 4, 6, 3, 5, 8, 2, 7, 9],
        modulus: 11,
    });

    return value[12] === "01234567891"[sum];
}

/** Checks the last digit of a Baltic personal code. */
export function ikCheck(value: string): boolean {
    const front = value.slice(0, -1);
    let sum = weightedSum(front, {
        weights: [1, 2, 3, 4, 5, 6, 7, 8, 9],
        modulus: 11,
    });
    if (sum === 10) {
        sum = weightedSum(front, {
            weights: [3, 4, 5, 6, 7, 8, 9, 1, 2],
            modulus: 11,
        });
    }

    return value.at(-1) === String(sum % 10);
}

/**
 * The check letter of an Irish PPS or VAT number. A `W` as the second letter
 * counts as 0, the same as no letter.
 */
export function ieCheck(digits: string, secondLetter = "W"): string {
    const alphabet = "WABCDEFGHIJKLMNOPQRSTUV";
    const sum = weightedSum(digits.padStart(7, "0"), {
        weights: [8, 7, 6, 5, 4, 3, 2],
        modulus: 23,
    });

    return alphabet.charAt((sum + 9 * alphabet.indexOf(secondLetter)) % 23);
}

/**
 * Checks the birth date and the mod-97 check digits of a Belgian number. A
 * person born from 2000 on has a 2 before the number. The month or the day is
 * 0 when it is not known.
 */
function passesBelgianCheck(value: string, month: number): boolean {
    if (month < 0 || month > 12) return false;

    const front = value.slice(0, 9);
    const day = Number(value.slice(4, 6));
    const isKnown = month > 0 && day > 0;

    return ["19", "20"].some((century) => {
        const year = century + value.slice(0, 2);
        if (Number(year) > new Date().getFullYear()) return false;
        if (isKnown && !isCalendarDate(year, String(month), String(day))) {
            return false;
        }

        const base = Number(century === "19" ? front : `2${front}`);

        return 97 - (base % 97) === Number(value.slice(9));
    });
}

/** The next check digit of a Brazilian CPF. */
function cpfDigit(front: string): string {
    const sum = weightedSum(front, {
        reverse: true,
        weights: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
        modulus: 11,
    });

    return String(sum < 2 ? 0 : 11 - sum);
}

/** Tells whether the first seven digits of a Baltic personal code are a birth date. */
function hasBalticDate(value: string): boolean {
    const first = Number(value[0]);
    if (first === 0 || first === 9) return false;

    // 1 and 2 stand for the 1800s, 3 and 4 for the 1900s, and so on.
    return isCompactDate(
        `${17 + Math.ceil(first / 2)}${value.slice(1, 7)}`,
        true,
    );
}

/** Checks a Spanish CIF, whose Luhn check digit may be written as a letter. */
function passesCif(value: string): boolean {
    if (!/^[A-HJNP-SUVW]\d{7}[0-9A-J]$/.test(value)) return false;

    const digit = "JABCDEFGHI".indexOf(value.charAt(8));

    return passesLuhn(
        value.slice(1, 8) + (digit === -1 ? value.charAt(8) : String(digit)),
    );
}

/** The century of a Swedish number with a two-digit year. A `+` stands for 100 years or more. */
function findSwedishCentury(value: string): number {
    const now = new Date().getFullYear();
    const century = Math.floor(now / 100);
    const isPast = Number(value.slice(0, 2)) > now % 100;

    return century - (isPast ? 1 : 0) - (value.at(-5) === "+" ? 1 : 0);
}
