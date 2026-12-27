import type { ParseLocaleNumberArgumentsType } from "./parse-locale-number.type.js";
import {
    readLocalizedNumber,
    readNumberRules,
} from "../utils/locale-number.util.js";

/**
 * Reads a number written for `locale`.
 *
 * Digits, the group separator, the decimal separator and the minus sign are
 * those `Intl.NumberFormat` writes, so `de` reads `1.234,56`, `fr` reads its
 * narrow no-break space groups, and `ar-EG` reads Arabic-Indic digits. The
 * digits 0 to 9 are read in every locale, with the separators of the locale, but
 * not mixed with its own digits. When the group separator is a space, a plain
 * space, a no-break space and a narrow no-break space are all accepted, and
 * either apostrophe when it is one. A leading `+`, `-` or the locale minus sign
 * is read. The invisible marks that set the direction of text, such as U+200E
 * and U+061C, are skipped, so what `Intl.NumberFormat` writes is read back.
 * Spaces around the number are ignored.
 *
 * Groups may be left out. When they are written, the last has three digits and
 * those before it have three, or two as in `12,34,567`, so a decimal comma such
 * as `1,50` is refused and not read as 150. A group separator that is not
 * between two digits, two decimal separators, or any other text gives
 * `undefined`. So does a locale that is not a valid language tag, such as
 * `de_DE`.
 *
 * @decision The digits 0 to 9 are read in every locale, because people type them where the locale writes its own.
 * @example
 * parseLocaleNumber({ text: "1,234.5", locale: "en" }) // 1234.5
 * parseLocaleNumber({ text: "1.234,56", locale: "de" }) // 1234.56
 * parseLocaleNumber({ text: "1234", locale: "bn" }) // 1234
 * parseLocaleNumber({ text: "12a", locale: "en" }) // undefined
 * parseLocaleNumber({ text: "1,50", locale: "en" }) // undefined
 * parseLocaleNumber({ text: "1,234", locale: "de_DE" }) // undefined
 * @see {@link extractNumbers} Finds numbers written with English separators.
 */
export function parseLocaleNumber({
    text,
    locale,
}: ParseLocaleNumberArgumentsType): number | undefined {
    const rules = readNumberRules(locale);
    if (rules === undefined) return undefined;

    return readLocalizedNumber(text, rules);
}
