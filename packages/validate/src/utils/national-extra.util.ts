/*
 * Derived from stdnum 1.17.5 (MIT). Its copyright and permission notice is in
 * `src/data/tax-id.data.ts`.
 *
 * Each function gets a number that already fits the pattern of its rule. The
 * code lists are text, and a code is looked up with `includes`: every code of
 * a list has the same width, so a space between two of them never matches.
 */

import { unverifiedCedulas } from "../data/unverified-cedulas.data.js";
import { isCalendarDate, isCompactDate } from "./birth-date.util.js";
import { passesLuhn } from "./checksum.util.js";
import { passesVerhoeff } from "./verhoeff.util.js";
import { weightedSum } from "./weighted-sum.util.js";

const cnProvinces =
    "11 12 13 14 15 21 22 23 31 32 33 34 35 36 37 41 42 43 44 45 46 50 51 " +
    "52 53 54 61 62 63 64 65 71 81 82";
/** Words no CURP starts with. */
const curpBlocked =
    "BACA BAKA BUEI BUEY CACA CACO CAGA CAGO CAKA CAKO COGE COGI COJA COJE " +
    "COJI COJO COLA CULO FALO FETO GETA GUEI GUEY JETA JOTO KACA KACO KAGA " +
    "KAGO KAKA KAKO KOGE KOGI KOJA KOJE KOJI KOJO KOLA KULO LILO LOCA LOCO " +
    "LOKA LOKO MAME MAMO MEAR MEAS MEON MIAR MION MOCO MOKO MULA MULO NACA " +
    "NACO PEDA PEDO PENE PIPI PITO POPO PUTA PUTO QULO RATA ROBA ROBE ROBO " +
    "RUIN SENO TETA VACA VAGA VAGO VAKA VUEI VUEY WUEI WUEY";
const curpStates =
    "AS BC BS CC CH CL CM CS DF DG GR GT HG JC MC MN MS NE NL NT OC PL QR " +
    "QT SL SP SR TC TL TS VZ YN ZS";
const myUnassigned = "00 17 18 19 20 69 70 73 80 81 94 95 96 97";
const deAreas =
    "02 03 04 08 09 10 11 12 13 14 15 16 17 18 19 20 21 23 24 25 26 28 29 " +
    "38 39 40 42 43 44 45 46 47 48 49 50 51 52 53 54 55 56 57 58 59 60 61 " +
    "62 63 64 65 66 67 68 69 70 71 72 73 74 75 76 77 78 79 80 81 82 89";

/** Austria VNR checksum, whose check digit is the fourth. */
export function extraAtVnr(value: string): boolean {
    const sum = weightedSum(value.slice(0, 3) + value.slice(4), {
        weights: [3, 7, 9, 5, 8, 4, 2, 1, 6],
        modulus: 11,
    });

    return value[3] === String(sum);
}

/** Balkan JMBG date and checksum. The year has three digits. */
export function extraBaJmbg(value: string): boolean {
    const shortYear = value.slice(4, 7);
    const year = (Number(shortYear) < 800 ? "2" : "1") + shortYear;
    if (!isCalendarDate(year, value.slice(2, 4), value.slice(0, 2), true)) {
        return false;
    }

    const sum = weightedSum(value.slice(0, 12), {
        weights: [7, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return value[12] === String(((11 - sum) % 11) % 10);
}

/** Bulgaria PNF checksum. */
export function extraBgPnf(value: string): boolean {
    const sum = weightedSum(value.slice(0, 9), {
        weights: [21, 19, 17, 13, 11, 9, 7, 3, 1],
        modulus: 10,
    });

    return value[9] === String(sum);
}

/** British Columbia health number checksum. */
export function extraCaBcBhn(value: string): boolean {
    const sum = weightedSum(value.slice(1, 9), {
        weights: [2, 4, 8, 5, 10, 9, 7, 3],
        modulus: 11,
    });

    return value[9] === String((11 - sum) % 11);
}

/** China resident identity card province, date and checksum. */
export function extraCnRic(value: string): boolean {
    const sum = weightedSum(value.slice(0, 17), {
        weights: [7, 9, 10, 5, 8, 4, 2, 1, 6, 3],
        modulus: 11,
    });

    return (
        value[17] === "10X98765432"[sum] &&
        cnProvinces.includes(value.slice(0, 2)) &&
        isCompactDate(value.slice(6, 14), true)
    );
}

/** Cuba NI century digit and date. */
export function extraCuNi(value: string): boolean {
    const centuryDigit = Number(value[6]);
    let century = "18";
    if (centuryDigit < 6) century = "19";
    else if (centuryDigit < 9) century = "20";

    return isCompactDate(century + value.slice(0, 6), true);
}

/** German SVNR area and checksum over the digits of each product. */
export function extraDeSvnr(value: string): boolean {
    if (!deAreas.includes(value.slice(0, 2))) return false;

    // The letter counts as its two-digit place in the alphabet.
    const letter = String(value.charCodeAt(8) - 64).padStart(2, "0");
    const digits = value.slice(0, 8) + letter + value.slice(9, 11);
    const sum = [2, 1, 2, 5, 7, 1, 2, 1, 2, 1, 2, 1]
        .map((weight, index) => weight * Number(digits[index]))
        .reduce(
            (total, product) =>
                total + Math.floor(product / 10) + (product % 10),
            0,
        );

    return value[11] === String(sum % 10);
}

/** Dominican cedula Luhn, or one of those that were issued without it. */
export function extraDoCedula(value: string): boolean {
    return (
        (value.length === 11 && passesLuhn(value)) ||
        unverifiedCedulas.split(" ").includes(value)
    );
}

/**
 * Spain NSS mod-97. A serial below ten million is added to the province times
 * ten million, so its leading zero is not part of the number.
 */
export function extraEsNss(value: string): boolean {
    const serial = Number(value.slice(2, 10));
    const shift = serial < 10_000_000 ? 10_000_000 : 100_000_000;

    return (
        (Number(value.slice(0, 2)) * shift + serial) % 97 ===
        Number(value.slice(10))
    );
}

/** Greece AMKA date and Luhn. */
export function extraGrAmka(value: string): boolean {
    return (
        isCalendarDate(
            value.slice(4, 6),
            value.slice(2, 4),
            value.slice(0, 2),
        ) && passesLuhn(value)
    );
}

/** Hong Kong identity card checksum. */
export function extraHkHkid(value: string): boolean {
    const front = value.slice(0, -1);
    // A single letter has a space before it, which adds 324, or 5 modulo 11.
    const sum =
        weightedSum(front, {
            reverse: true,
            weights: [2, 3, 4, 5, 6, 7, 8, 9],
            modulus: 11,
        }) + (front.length === 7 ? 5 : 0);

    return value.at(-1) === "0A987654321"[sum % 11];
}

/** India Aadhaar and VID: no palindrome, and Verhoeff. */
export function extraInAadhaar(value: string): boolean {
    return [...value].reverse().join("") !== value && passesVerhoeff(value);
}

/** India EPIC Luhn on the digits. */
export function extraInEpic(value: string): boolean {
    return passesLuhn(value.slice(3));
}

/** Korea RRN date and checksum. A foreigner or a birth from 2020 on has no check digit. */
export function extraKrRrn(value: string): boolean {
    const kind = value.charAt(6);
    let century = "20";
    if ("09".includes(kind)) century = "18";
    else if ("1256".includes(kind)) century = "19";

    const birth = century + value.slice(0, 6);
    if (!isCompactDate(birth, true)) return false;
    if (birth >= "2020" || "5678".includes(kind)) return true;
    if (Number(value.slice(7, 9)) > 96) return false;

    const sum = weightedSum(value.slice(0, 12), {
        weights: [2, 3, 4, 5, 6, 7, 8, 9],
        modulus: 11,
    });

    return value[12] === String((11 - sum) % 10);
}

/** Mauritius NID checksum and date. */
export function extraMuNid(value: string): boolean {
    const sum = weightedSum(value.slice(0, 13), {
        weights: [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2],
        modulus: 17,
    });

    return (
        value[13] === "0GFEDCBA987654321"[sum] &&
        isCalendarDate(
            `20${value.slice(5, 7)}`,
            value.slice(3, 5),
            value.slice(1, 3),
        )
    );
}

/** Mexico CURP blocked words, date, state and checksum. */
export function extraMxCurp(value: string): boolean {
    const sum = weightedSum(value.slice(0, 17), {
        weights: [18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2],
        modulus: 10,
        alphabet: "0123456789ABCDEFGHIJKLMN&OPQRSTUVWXYZ",
    });

    return (
        value[17] === String((10 - sum) % 10) &&
        !curpBlocked.includes(value.slice(0, 4)) &&
        curpStates.includes(value.slice(11, 13)) &&
        isCompactDate(value.slice(4, 10), true)
    );
}

/** Malaysia NRIC date and place code. */
export function extraMyNric(value: string): boolean {
    return (
        !myUnassigned.includes(value.slice(6, 8)) &&
        isCompactDate(value.slice(0, 6), true)
    );
}

/** Dutch onderwijsnummer checksum. */
export function extraNlOnderwijsnummer(value: string): boolean {
    return (
        weightedSum(value, {
            weights: [9, 8, 7, 6, 5, 4, 3, 2, -1],
            modulus: 11,
        }) === 5
    );
}

/** Norway fødselsnummer date and two check digits. */
export function extraNoFodselsnummer(value: string): boolean {
    const first = weightedSum(value.slice(0, 9), {
        weights: [3, 7, 6, 1, 8, 9, 4, 5, 2],
        modulus: 11,
    });
    const second = weightedSum(value.slice(0, 10), {
        weights: [5, 4, 3, 2, 7, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return (
        value[9] === String((11 - first) % 11) &&
        value[10] === String((11 - second) % 11) &&
        hasNorwegianDate(value)
    );
}

/** Poland PESEL date, whose month names the century, and checksum. */
export function extraPlPesel(value: string): boolean {
    const month = Number(value.slice(2, 4));
    const century = ["19", "20", "21", "22", "18"][Math.floor(month / 20)]!;
    const sum = weightedSum(value.slice(0, 10), {
        weights: [1, 3, 7, 9],
        modulus: 10,
    });

    return (
        value[10] === String((10 - sum) % 10) &&
        isCalendarDate(
            century + value.slice(0, 2),
            String(month % 20),
            value.slice(4, 6),
            true,
        )
    );
}

/** Portugal citizen card Luhn, where a letter counts from 10 on. */
export function extraPtCc(value: string): boolean {
    let sum = 0;
    for (let index = 0; index < value.length; index += 1) {
        let digit = Number.parseInt(value.charAt(index), 36);
        if (index % 2 === 0) {
            digit *= 2;
            if (digit > 9) digit -= 9;
        }

        sum += digit;
    }

    return sum % 10 === 0;
}

/** Turkey T.C. Kimlik two check digits. */
export function extraTrTckimlik(value: string): boolean {
    const front = value.slice(0, 9);
    const first =
        (10 - weightedSum(front, { weights: [3, 1], modulus: 10 })) % 10;
    const second =
        (first + weightedSum(front, { weights: [1], modulus: 10 })) % 10;

    return value.slice(9) === `${first}${second}`;
}

/** Taiwan national ID and UI number checksum. */
export function extraTwNatid(value: string): boolean {
    const alphabet = "0123456789ABCDEFGHJKLMNPQRSTUVXYWZIO";
    // The first letter counts as two digits, 10 to 35, with weights 1 and 9.
    const first = alphabet.indexOf(value.charAt(0));
    const sum = weightedSum(value.slice(1), {
        weights: [8, 7, 6, 5, 4, 3, 2, 1, 1],
        alphabet,
        modulus: 10,
    });

    return (sum + Math.floor(first / 10) + (first % 10) * 9) % 10 === 0;
}

/** Taiwan tax code date forms: `9yymmdd`, or `yyyymmdd` and two letters. */
export function extraTwTaxCode(value: string): boolean {
    return isCompactDate(
        value.length === 7 ? value.slice(1) : value.slice(0, 8),
        true,
    );
}

/** Uruguay cédula checksum. */
export function extraUyCedula(value: string): boolean {
    const sum = weightedSum(value.slice(0, 7), {
        weights: [2, 9, 8, 7, 6, 3, 4],
        modulus: 10,
    });

    return value[7] === String((10 - sum) % 10);
}

/**
 * Tells whether a Norwegian number starts with a birth date, in the century
 * its serial number names. A temporary number has 40 added to the day or the
 * month.
 */
function hasNorwegianDate(value: string): boolean {
    const day = Number(value.slice(0, 2));
    const month = Number(value.slice(2, 4));
    const year = Number(value.slice(4, 6));
    const serial = Number(value.slice(6, 9));
    let century: number;
    if (serial < 500) century = 1900;
    else if (serial < 750 && year > 54) century = 1800;
    else if (year < 40) century = 2000;
    else if (serial >= 900) century = 1900;
    else return false;

    return isCalendarDate(
        String(century + year),
        String(month > 40 ? month - 40 : month),
        String(day > 40 ? day - 40 : day),
        true,
    );
}
