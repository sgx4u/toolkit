/*
 * Derived from stdnum 1.17.5 (MIT). Its copyright and permission notice is in
 * `src/data/tax-id.data.ts`.
 *
 * Each function gets a number that already fits the pattern of its rule. The
 * code lists are text, and a code is looked up with `includes`: every code of
 * a list has the same width, so a space between two of them never matches.
 */

import { isCalendarDate, isCompactDate } from "./birth-date.util.js";
import { mod97, passesLuhn } from "./checksum.util.js";
import {
    extraCzRc,
    extraEcCi,
    extraInPan,
    extraRoCnp,
    extraRoCui,
    ieCheck,
    isEcProvince,
    oddPlaceValues,
} from "./id-extra-shared.util.js";
import { weightedSum } from "./weighted-sum.util.js";

/** Dominican RNCs that are in use although they fail the check digit. */
const doUnverifiedRncs =
    "101581601 101582245 101595422 101595785 10233317 131188691 401007374 " +
    "501341601 501378067 501620371 501651319 501651823 501651845 501651926 " +
    "501656006 501658167 501670785 501676936 501680158 504654542 504680029 " +
    "504681442 505038691";
const einPrefixes =
    "01 02 03 04 05 06 10 11 12 13 14 15 16 20 21 22 23 24 25 26 27 30 31 " +
    "32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47 48 50 51 52 53 54 55 " +
    "56 57 58 59 60 61 62 63 64 65 66 67 68 71 72 73 74 75 76 77 80 81 82 " +
    "83 84 85 86 87 88 90 91 92 93 94 95 98 99";
/** The San Marino numbers below 100 that are in use. */
const smLow = [
    2, 4, 6, 7, 8, 9, 10, 11, 13, 16, 18, 19, 20, 21, 25, 26, 30, 32, 33, 35,
    36, 37, 38, 39, 40, 42, 45, 47, 49, 51, 52, 55, 56, 57, 58, 59, 61, 62, 64,
    65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 79, 80, 81, 84, 85, 87, 88,
    91, 92, 94, 95, 96, 97, 99,
];
/** Words no RFC of a person starts with. */
const rfcBlocked =
    "BUEI BUEY CACA CACO CAGA CAGO CAKA CAKO COGE COJA COJE COJI COJO CULO " +
    "FETO GUEY JOTO KACA KACO KAGA KAGO KAKA KOGE KOJO KULO MAME MAMO MEAR " +
    "MEAS MEON MION MOCO MULA PEDA PEDO PENE PUTA PUTO QULO RATA RUIN";
// The states of the e-invoice master codes, checked 2026-12-25 at
// https://einvoice1.gst.gov.in/Others/MasterCodes. Code 28 is not in them, and
// 96 and 99 stand for other countries, which no regular GSTIN starts with.
// `parseGstin` of `@sgx4u/locale` names each, and a test there compares them.
const gstinStates =
    "01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16 17 18 19 20 21 22 23 " +
    "24 25 26 27 29 30 31 32 33 34 35 36 37 38 97";
const uenTypes =
    "CC CD CH CL CM CP CS CX DP FB FC FM FN GA GB GS HS LL LP MB MC MD MH " +
    "MM MQ NB NR PA PB PF RF RP SM SS TC TU VH XL";

/** Pads a 9-digit Belgian VAT number and strips `BE` / `(0)`. */
export function prepareBeVat(value: string): string {
    const number = value.replace(/^BE/, "").replace(/^\(0\)/, "0");

    return number.length === 9 ? `0${number}` : number;
}

/** Pads a 9-digit Azerbaijan TIN. */
export function prepareAzTin(value: string): string {
    return value.length === 9 ? `0${value}` : value;
}

/** Adds the `CHE` prefix when a Swiss UID is nine digits. */
export function prepareChUid(value: string): string {
    return /^\d{9}$/.test(value) ? `CHE${value}` : value;
}

/** Maps look-alike Cyrillic letters in a Belarus UNP. */
export function prepareByUnp(value: string): string {
    return value
        .replace(/^(?:УНП|UNP)/, "")
        .replace(/[АВЕКМНОРСТ]/g, (letter) =>
            "ABEKMHOPCT".charAt("АВЕКМНОРСТ".indexOf(letter)),
        );
}

/** Pads a Greek VAT number that is still eight digits. */
export function prepareGrVat(value: string): string {
    const number = value.replace(/^(?:GR|EL)/, "");

    return number.length === 8 ? `0${number}` : number;
}

/** Drops the leading zeros of a Liechtenstein PEID or a San Marino COE. */
export function dropLeadingZeros(value: string): string {
    return value.replace(/^0+/, "");
}

/** Pads a Dutch VAT body to nine digits. */
export function prepareNlBtw(value: string): string {
    const number = value.replace(/^NL/, "");

    return number.slice(0, -3).padStart(9, "0") + number.slice(-3);
}

/** Pads the digits a Tunisian matricule fiscal starts with to seven. */
export function prepareTnMf(value: string): string {
    return value.replace(/^\d+/, (digits) => digits.padStart(7, "0"));
}

/** Writes a Romanian trade-register number as `J40/123/1998`. */
export function prepareRoOnrc(value: string): string {
    return value
        .trim()
        .replace(/[ /\\-]+/g, "/")
        .replace(/^([A-Z])\//, "$1")
        .replace(/\/\d{2}[.]\d{2}[.](\d{4})$/, "/$1");
}

/** Albania NIPT date encoded in the number. */
export function extraAlNipt(value: string): boolean {
    const decade = value.charCodeAt(0) - 65;
    // A month above 12 counts on from 1 again.
    const month = ((Number(value.slice(2, 4)) - 1) % 12) + 1;

    return isCalendarDate(
        String(1900 + decade * 10 + Number(value[1])),
        String(month),
        value.slice(4, 6),
    );
}

/** Armenia TIN checksum that rejects remainders 0 and 10. */
export function extraAmTin(value: string): boolean {
    const sum = weightedSum(value.slice(0, 7), {
        weights: [2, 10, 5, 3, 3, 4, 9],
        modulus: 11,
    });

    return sum !== 0 && value[7] === String(sum);
}

/** Argentina CUIT check digit. */
export function extraArCuit(value: string): boolean {
    const sum = weightedSum(value.slice(0, 10), {
        weights: [5, 4, 3, 2, 7, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return value[10] === "09987654321"[sum];
}

/** Australia ABN two-digit check. */
export function extraAuAbn(value: string): boolean {
    const sum = weightedSum(value.slice(2), {
        weights: [3, 5, 7, 9, 11, 13, 15, 17, 19],
        modulus: 89,
    });

    return value.slice(0, 2) === String(11 + ((177 - sum) % 89));
}

/** Australia TFN checksum. */
export function extraAuTfn(value: string): boolean {
    return (
        weightedSum(value, {
            weights: [1, 4, 3, 7, 5, 8, 6, 9, 10],
            modulus: 11,
        }) === 0
    );
}

/** Azerbaijan TIN checksum. */
export function extraAzTin(value: string): boolean {
    const sum = weightedSum(value.slice(0, 8), {
        weights: [4, 1, 8, 6, 2, 7, 5, 3],
        modulus: 11,
    });

    return value[8] === String(sum);
}

/** Bosnia JIB check digit. A number that starts with 41, 5 or 6 has none. */
export function extraBaJib(value: string): boolean {
    if (!/^4[^1]/.test(value)) return true;

    const sum = weightedSum(value.slice(0, 12), {
        weights: [7, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return sum !== 0 && value[12] === String((11 - sum) % 10);
}

/** Bosnia VAT is a JIB without the leading 4. */
export function extraBaVat(value: string): boolean {
    return extraBaJib(`4${value}`);
}

/** Belgian VAT mod-97 check. */
export function extraBeVat(value: string): boolean {
    return 97 - (Number(value.slice(0, 8)) % 97) === Number(value.slice(8));
}

/** Bulgarian VAT: 9-digit companies have a check digit. */
export function extraBgVat(value: string): boolean {
    if (value.length === 10) return true;

    const front = value.slice(0, 8);
    let sum = weightedSum(front, {
        weights: [1, 2, 3, 4, 5, 6, 7, 8],
        modulus: 11,
    });
    if (sum === 10) {
        sum = weightedSum(front, {
            weights: [3, 4, 5, 6, 7, 8, 9, 10],
            modulus: 11,
        });
    }

    return value[8] === String(sum % 10);
}

/** Bahrain VAT Luhn when the second digit is 0. */
export function extraBhVat(value: string): boolean {
    return value[1] !== "0" || passesLuhn(value.slice(0, 10));
}

/** Brazilian CNPJ, including the 2026 alphanumeric form. */
export function extraBrCnpj(value: string): boolean {
    return (
        cnpjDigit(value.slice(0, 12)) === value[12] &&
        cnpjDigit(value.slice(0, 13)) === value[13]
    );
}

/** Belarus UNP checksum. A second letter counts as its place in the list. */
export function extraByUnp(value: string): boolean {
    const second = "ABCEHKMOPT".indexOf(value.charAt(1));
    const front =
        second === -1
            ? value.slice(0, 8)
            : `${value.charAt(0)}${second}${value.slice(2, 8)}`;
    const sum = weightedSum(front, {
        weights: [29, 23, 19, 17, 13, 7, 5, 3],
        modulus: 11,
    });

    return value[8] === String(sum);
}

/** Canadian BN, with an optional program suffix. */
export function extraCaBn(value: string): boolean {
    return passesLuhn(value.slice(0, 9));
}

/** Canadian QST checksum. */
export function extraCaQst(value: string): boolean {
    const sum = weightedSum(value.slice(0, 9), {
        weights: [4, 3, 2, 7, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return value[9] === String((11 - sum) % 10);
}

/** Swiss UID checksum, also of a VAT number with its language suffix. */
export function extraChUid(value: string): boolean {
    const sum = weightedSum(value.slice(3, 11), {
        weights: [5, 4, 3, 2, 7, 6, 5, 4],
        modulus: 11,
    });

    return value[11] === String((11 - sum) % 11);
}

/** China USCC checksum. */
export function extraCnUscc(value: string): boolean {
    const alphabet = "0123456789ABCDEFGHJKLMNPQRTUWXY";
    const sum = weightedSum(value.slice(0, 17), {
        weights: [
            1, 3, 9, 27, 19, 26, 16, 17, 20, 29, 25, 13, 8, 24, 10, 30, 28,
        ],
        modulus: 31,
        alphabet,
    });

    return value[17] === alphabet[(31 - sum) % 31];
}

/** Colombia NIT check digit. */
export function extraCoNit(value: string): boolean {
    const sum = weightedSum(value.slice(0, -1), {
        weights: [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71],
        reverse: true,
        modulus: 11,
    });

    return value.at(-1) === "01987654321"[sum];
}

/** Cyprus VAT check letter. */
export function extraCyVat(value: string): boolean {
    let sum = 0;
    for (let index = 0; index < 8; index += 1) {
        const digit = Number(value[index]);
        sum += index % 2 === 0 ? oddPlaceValues[digit]! : digit;
    }

    return value.charCodeAt(8) - 65 === sum % 26;
}

/** Czech DIČ: company, special, or birth number. */
export function extraCzDic(value: string): boolean {
    if (value.length === 8) return value[0] !== "9" && extraCzIco(value);
    if (value.length === 9 && value[0] === "6") {
        const sum = weightedSum(value.slice(1, 8), {
            weights: [8, 7, 6, 5, 4, 3, 2],
            modulus: 11,
        });

        return value[8] === String((8 + sum) % 10);
    }

    return extraCzRc(value);
}

/** Czech IČO checksum. */
export function extraCzIco(value: string): boolean {
    const sum = weightedSum(value.slice(0, 7), {
        weights: [8, 7, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return value[7] === "10987654321"[sum];
}

/** Danish CVR checksum. */
export function extraDkCvr(value: string): boolean {
    return (
        weightedSum(value, {
            weights: [2, 7, 6, 5, 4, 3, 2, 1],
            modulus: 11,
        }) === 0
    );
}

/** Dominican RNC checksum, or one of those that were issued without it. */
export function extraDoRnc(value: string): boolean {
    if (doUnverifiedRncs.includes(value)) return true;

    const sum = weightedSum(value.slice(0, 8), {
        weights: [7, 9, 8, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return value[8] === String(((10 - sum) % 9) + 1);
}

/** Ecuador RUC province, establishment and, for a person, the CI. */
export function extraEcRuc(value: string): boolean {
    const kind = Number(value[2]);
    if (kind < 6) {
        return !value.endsWith("000") && extraEcCi(value.slice(0, 10));
    }
    if (!isEcProvince(value)) return false;

    return kind === 6
        ? !value.endsWith("0000")
        : kind === 9 && !value.endsWith("000");
}

/** Estonian VAT checksum. */
export function extraEeKmkr(value: string): boolean {
    const sum = weightedSum(value.slice(0, 8), {
        weights: [3, 7, 1],
        modulus: 10,
    });

    return value[8] === String((10 - sum) % 10);
}

/** Finnish VAT and business number checksum. */
export function extraFiAlv(value: string): boolean {
    return (
        weightedSum(value, {
            weights: [7, 9, 10, 5, 8, 4, 2, 1],
            modulus: 11,
        }) === 0
    );
}

/** French SIRET: Luhn, or for La Poste a digit sum that 5 divides. */
export function extraFrSiret(value: string): boolean {
    const isPostOffice =
        value.startsWith("356000000") && value !== "35600000000048";

    return isPostOffice
        ? weightedSum(value, { weights: [1], modulus: 5 }) === 0
        : passesLuhn(value) && passesLuhn(value.slice(0, 9));
}

/** French VAT key, including alphanumeric keys. */
export function extraFrTva(value: string): boolean {
    const siren = value.slice(2);
    // A SIREN of Monaco starts with 000 and has no check digit.
    if (!siren.startsWith("000") && !passesLuhn(siren)) return false;

    if (/^\d{2}/.test(value)) {
        return (
            Number(value.slice(0, 2)) === (12 + 3 * (Number(siren) % 97)) % 97
        );
    }

    const alphabet = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    const first = alphabet.indexOf(value.charAt(0));
    const second = alphabet.indexOf(value.charAt(1));
    const key =
        first < 10 ? first * 24 + second - 10 : first * 34 + second - 100;

    return (Number(siren) + 1 + Math.floor(key / 11)) % 11 === key % 11;
}

/** UK UTR check digit. */
export function extraGbUtr(value: string): boolean {
    const sum = weightedSum(value.slice(1), {
        weights: [6, 7, 8, 9, 10, 5, 4, 3, 2],
        modulus: 11,
    });

    return value[0] === "21987654321"[sum];
}

/** UK VAT, including government and health-authority numbers. */
export function extraGbVat(value: string): boolean {
    if (value.length === 5) return true;
    if (value.length === 11) {
        return Number(value.slice(6, 9)) % 97 === Number(value.slice(9));
    }

    const sum = weightedSum(value.slice(0, 9), {
        weights: [8, 7, 6, 5, 4, 3, 2, 10, 1],
        modulus: 97,
    });

    return sum === 0 || (value[0] !== "0" && (sum === 42 || sum === 55));
}

/** Ghana TIN checksum. */
export function extraGhTin(value: string): boolean {
    const sum = weightedSum(value.slice(1, 10), {
        weights: [1, 2, 3, 4, 5, 6, 7, 8, 9],
        modulus: 11,
    });

    return value[10] === "0123456789X"[sum];
}

/** Greek VAT checksum. */
export function extraGrVat(value: string): boolean {
    const sum = weightedSum(value.slice(0, 8), {
        weights: [256, 128, 64, 32, 16, 8, 4, 2],
        modulus: 11,
    });

    return value[8] === String(sum % 10);
}

/** Guatemala NIT check character. */
export function extraGtNit(value: string): boolean {
    const sum = weightedSum(value.slice(0, -1), {
        reverse: true,
        weights: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        modulus: 11,
    });

    return value.at(-1) === "0K987654321"[sum];
}

/** Hungarian VAT checksum. */
export function extraHuAnum(value: string): boolean {
    return weightedSum(value, { weights: [9, 7, 3, 1], modulus: 10 }) === 0;
}

/** Irish VAT, including the old form with a letter or sign as its second character. */
export function extraIeVat(value: string): boolean {
    return /^\d{2}/.test(value)
        ? value[7] === ieCheck(value.slice(0, 7), value[8])
        : value[7] === ieCheck(value.slice(2, 7) + value.charAt(0));
}

/** Indian GSTIN state, PAN and mod-36 check. */
export function extraInGstin(value: string): boolean {
    if (!gstinStates.includes(value.slice(0, 2))) return false;
    if (!extraInPan(value.slice(2, 12))) return false;

    let sum = 0;
    for (let index = 0; index < 14; index += 1) {
        const place = Number.parseInt(value.charAt(index), 36);
        const product = index % 2 === 0 ? place : place * 2;
        sum += Math.floor(product / 36) + (product % 36);
    }

    return Number.parseInt(value.charAt(14), 36) === (36 - (sum % 36)) % 36;
}

/** Japan corporate number check digit. */
export function extraJpCn(value: string): boolean {
    const sum = weightedSum(value.slice(1), {
        weights: [1, 2],
        reverse: true,
        modulus: 9,
    });

    return value[0] === String(9 - sum);
}

/** Korea BRN checksum. */
export function extraKrBrn(value: string): boolean {
    const sum = weightedSum(value.slice(0, 9), {
        weights: [1, 3, 7, 1, 3, 7, 1, 3, 5],
        modulus: 10,
    });
    const carry = Math.floor((Number(value[8]) * 5) / 10);

    return value[9] === String((10 - ((sum + carry) % 10)) % 10);
}

/** Luxembourg VAT mod-89 check. */
export function extraLuTva(value: string): boolean {
    return Number(value.slice(0, 6)) % 89 === Number(value.slice(6));
}

/** Latvia VAT, personal or company. */
export function extraLvPvn(value: string): boolean {
    if (value.charAt(0) > "3") {
        return (
            weightedSum(value, {
                weights: [9, 1, 4, 8, 3, 10, 2, 5, 7, 6, 1],
                modulus: 11,
            }) === 3
        );
    }

    const year = `${18 + Number(value[6])}${value.slice(4, 6)}`;
    const hasDate =
        // A number issued since 2017 starts with 32 and has no birth date.
        value.startsWith("32") ||
        isCalendarDate(year, value.slice(2, 4), value.slice(0, 2), true);
    const sum = weightedSum(value.slice(0, 10), {
        weights: [10, 5, 8, 4, 2, 1, 6, 3, 7, 9],
        modulus: 11,
    });

    return hasDate && value[10] === String(((1 + sum) % 11) % 10);
}

/** Moroccan ICE mod-97 check. */
export function extraMaIce(value: string): boolean {
    return mod97(value) === 0;
}

/** Montenegro PIB checksum. */
export function extraMePib(value: string): boolean {
    const sum = weightedSum(value.slice(0, 7), {
        weights: [8, 7, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return value[7] === String(((11 - sum) % 11) % 10);
}

/** Maltese VAT checksum. */
export function extraMtVat(value: string): boolean {
    return (
        weightedSum(value, {
            weights: [3, 4, 6, 7, 8, 9, 10, 1],
            modulus: 37,
        }) === 0
    );
}

/** Mexican RFC date and, for a person, the blocked words. */
export function extraMxRfc(value: string): boolean {
    if (value.length === 12) return isCompactDate(value.slice(3, 9));

    return (
        !rfcBlocked.includes(value.slice(0, 4)) &&
        isCompactDate(value.slice(4, 10), true)
    );
}

/** Mozambique NUIT check digit. */
export function extraMzNuit(value: string): boolean {
    const sum = weightedSum(value.slice(0, 8), {
        weights: [8, 9, 4, 5, 6, 7, 8, 9],
        modulus: 11,
    });

    return value[8] === "01234567891"[sum];
}

/** Dutch VAT old weighted check or new mod-97 check. */
export function extraNlBtw(value: string): boolean {
    if (value.startsWith("000000000") || value.endsWith("00")) return false;

    return (
        weightedSum(value.slice(0, 9), {
            weights: [9, 8, 7, 6, 5, 4, 3, 2, -1],
            modulus: 11,
        }) === 0 || mod97(`NL${value}`) === 1
    );
}

/** Norwegian organisation number checksum, also with `MVA` behind it. */
export function extraNoOrgnr(value: string): boolean {
    return (
        weightedSum(value.slice(0, 9), {
            weights: [3, 2, 7, 6, 5, 4, 3, 2, 1],
            modulus: 11,
        }) === 0
    );
}

/** New Zealand IRD range and checksum, with other weights when it gives 10. */
export function extraNzIrd(value: string): boolean {
    const number = Number(value);
    if (number <= 10_000_000 || number >= 200_000_000) return false;

    const front = value.slice(0, -1).padStart(8, "0");
    let sum = weightedSum(front, {
        weights: [3, 2, 7, 6, 5, 4, 3, 2],
        modulus: 11,
    });
    if (sum === 1) {
        sum = weightedSum(front, {
            weights: [7, 4, 3, 2, 5, 2, 7, 6],
            modulus: 11,
        });
    }

    return value.at(-1) === String((11 - sum) % 11);
}

/** Peru RUC checksum. */
export function extraPeRuc(value: string): boolean {
    const sum = weightedSum(value.slice(0, 10), {
        weights: [5, 4, 3, 2, 7, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return value[10] === String((11 - sum) % 10);
}

/** Polish NIP checksum. */
export function extraPlNip(value: string): boolean {
    return (
        weightedSum(value, {
            weights: [6, 5, 7, 2, 3, 4, 5, 6, 7, -1],
            modulus: 11,
        }) === 0
    );
}

/** Poland REGON one or two check digits. */
export function extraPlRegon(value: string): boolean {
    const first = weightedSum(value.slice(0, 8), {
        weights: [8, 9, 2, 3, 4, 5, 6, 7],
        modulus: 11,
    });
    if (value[8] !== String(first % 10)) return false;
    if (value.length === 9) return true;

    const second = weightedSum(value.slice(0, 13), {
        weights: [2, 4, 8, 5, 0, 9, 7, 3, 6, 1, 2, 4, 8],
        modulus: 11,
    });

    return value[13] === String(second % 10);
}

/** Paraguay RUC checksum. */
export function extraPyRuc(value: string): boolean {
    const sum = weightedSum(value.slice(0, -1), {
        reverse: true,
        weights: [2, 3, 4, 5, 6, 7, 8, 9],
        modulus: 11,
    });

    return value.at(-1) === String(((11 - sum) % 11) % 10);
}

/** Romania CIF is a CUI or a CNP. */
export function extraRoCif(value: string): boolean {
    return value.length === 13 ? extraRoCnp(value) : extraRoCui(value);
}

/** Romanian trade-register number: `J40/123/1998`, or 14 characters since 2024. */
export function extraRoOnrc(value: string): boolean {
    const old = /^.(\d{1,2})\/\d{1,5}\/(\d{4})$/.exec(value);
    if (old !== null) {
        const year = Number(old[2]);
        return isOnrcCounty(Number(old[1])) && year >= 1990 && year <= 2024;
    }
    if (!/^.\d{13}$/.test(value)) return false;

    const year = Number(value.slice(1, 5));
    const county = Number(value.slice(11, 13));
    // The county is left out in the course of 2024.
    const isCountyRight =
        (year >= 2024 && county === 0) ||
        (year <= 2024 && isOnrcCounty(county));
    const sum = weightedSum(
        String(value.charCodeAt(0) % 10) + value.slice(1, 13),
        { weights: [1], modulus: 10 },
    );

    return (
        year >= 1990 &&
        year <= new Date().getFullYear() &&
        isCountyRight &&
        value[13] === String(sum)
    );
}

/** Russia INN one or two check digits. */
export function extraRuInn(value: string): boolean {
    const weights = [3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8];

    /** Whether the digit at `index` checks the ones before it. */
    function passesAt(index: number): boolean {
        const sum = weightedSum(value.slice(0, index), {
            weights: weights.slice(-index),
            modulus: 11,
        });

        return value[index] === String(sum % 10);
    }

    return value.length === 10 ? passesAt(9) : passesAt(10) && passesAt(11);
}

/** Swedish VAT is an organisation number plus `01`. */
export function extraSeVat(value: string): boolean {
    return passesLuhn(value.slice(0, 10));
}

/** Seychelles TIN checksum. */
export function extraScTin(value: string): boolean {
    const sum = weightedSum(value.slice(0, 8), {
        weights: [1, 4, 3, 7, 5, 8, 6, 9],
        modulus: 11,
    });

    return value[8] === String(sum);
}

/** Singapore UEN business, local or other. */
export function extraSgUen(value: string): boolean {
    if (value.length === 9) {
        const sum = weightedSum(value.slice(0, 8), {
            weights: [10, 4, 9, 3, 8, 2, 7, 1],
            modulus: 11,
        });

        return value[8] === "XMKECAWLJDB"[sum];
    }
    if (/^\d/.test(value)) {
        const sum = weightedSum(value.slice(0, 9), {
            weights: [10, 8, 6, 4, 9, 7, 5, 3, 1],
            modulus: 11,
        });

        return value[9] === "ZKCMDNERGWH"[sum];
    }

    const isFuture =
        value[0] === "T" &&
        Number(value.slice(1, 3)) > new Date().getFullYear() % 100;
    if (isFuture || !uenTypes.includes(value.slice(3, 5))) return false;

    const alphabet = "ABCDEFGHJKLMNPQRSTUVWX0123456789";
    const sum = weightedSum(value.slice(0, 9), {
        weights: [4, 3, 5, 3, 10, 2, 2, 5, 7],
        modulus: 11,
        alphabet,
    });

    return value[9] === alphabet[(sum + 6) % 11];
}

/** Slovenia VAT checksum that rejects a remainder of 0. */
export function extraSiDdv(value: string): boolean {
    const sum = weightedSum(value.slice(0, 7), {
        weights: [8, 7, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return sum !== 0 && value[7] === String((11 - sum) % 10);
}

/** Slovakia VAT is a multiple of 11. */
export function extraSkDph(value: string): boolean {
    return Number(value) % 11 === 0;
}

/** San Marino COE small-number list. */
export function extraSmCoe(value: string): boolean {
    return value.length > 2 || smLow.includes(Number(value));
}

/** El Salvador NIT checksum. */
export function extraSvNit(value: string): boolean {
    const front = value.slice(0, 13);
    const isOld = value.slice(10, 13) <= "100";
    const sum = isOld
        ? weightedSum(front, {
              weights: [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2],
              modulus: 11,
          })
        : weightedSum(front, {
              // The negative weights of 2, 7, 6, 5, 4 and 3.
              weights: [-2, -7, -6, -5, -4, -3],
              modulus: 11,
          });

    return value[13] === String(sum % 10);
}

/** Turkey VKN checksum. */
export function extraTrVkn(value: string): boolean {
    let sum = 0;
    for (let index = 0; index < 9; index += 1) {
        const place = 9 - index;
        const digit = (Number(value[index]) + place) % 10;
        if (digit !== 0) sum += (digit * 2 ** place) % 9 || 9;
    }

    return value[9] === String((10 - (sum % 10)) % 10);
}

/** Taiwan UBN checksum, including the 7-as-10 exception. */
export function extraTwUbn(value: string): boolean {
    const sum = [1, 2, 1, 2, 1, 2, 4, 1]
        .map((weight, index) => weight * Number(value[index]))
        .reduce(
            (total, product) =>
                total + Math.floor(product / 10) + (product % 10),
            0,
        );

    return sum % 5 === 0 || (value[6] === "7" && sum % 5 === 4);
}

/** Ukraine EDRPOU checksum, with 2 added to each weight when it gives 10. */
export function extraUaEdrpou(value: string): boolean {
    const front = value.slice(0, 7);
    const weights = /^[345]/.test(value)
        ? [7, 1, 2, 3, 4, 5, 6]
        : [1, 2, 3, 4, 5, 6, 7];
    let sum = weightedSum(front, { weights, modulus: 11 });
    if (sum === 10) {
        sum = weightedSum(front, {
            weights: weights.map((weight) => weight + 2),
            modulus: 11,
        });
    }

    return value[7] === String(sum % 10);
}

/** Ukraine RNTRC checksum. */
export function extraUaRntrc(value: string): boolean {
    const sum = weightedSum(value.slice(0, 9), {
        weights: [-1, 5, 7, 9, 4, 6, 10, 5, 7],
        modulus: 11,
    });

    return value[9] === String(sum % 10);
}

/** US EIN prefix list. */
export function extraUsEin(value: string): boolean {
    return einPrefixes.includes(value.slice(0, 2));
}

/** Uruguayan RUT checksum. */
export function extraUyRut(value: string): boolean {
    const sum = weightedSum(value.slice(0, 11), {
        weights: [4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return value[11] === String((11 - sum) % 11);
}

/** Venezuela RIF checksum. The letter counts as a digit with weight 4. */
export function extraVeRif(value: string): boolean {
    const kind = "VEJPG".indexOf(value.charAt(0)) + 1;
    const sum = weightedSum(kind + value.slice(1, 9), {
        weights: [4, 3, 2, 7, 6, 5, 4, 3, 2],
        modulus: 11,
    });

    return value[9] === "00987654321"[sum];
}

/** Vietnam MST checksum. */
export function extraVnMst(value: string): boolean {
    const sum = weightedSum(value.slice(0, 9), {
        weights: [31, 29, 23, 19, 17, 13, 7, 5, 3],
        modulus: 11,
    });

    return value[9] === String(10 - sum);
}

/** The next check digit of a Brazilian CNPJ. */
function cnpjDigit(front: string): string {
    let sum = 0;
    for (let index = 0; index < front.length; index += 1) {
        const weight = ((front.length - 1 - index) % 8) + 2;
        // A letter counts as its character code less 48, as a digit does.
        sum += (front.charCodeAt(index) - 48) * weight;
    }

    return String(sum % 11 < 2 ? 0 : 11 - (sum % 11));
}

/** Tells whether `county` is a county code of the Romanian trade register. */
function isOnrcCounty(county: number): boolean {
    return (county >= 1 && county <= 40) || county === 51 || county === 52;
}
