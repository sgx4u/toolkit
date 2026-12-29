import { splitIntoUnits } from "../utils/units.util.js";
import type { FormatWithPatternArgumentsType } from "./format-with-pattern.type.js";

const digitExpression = /^\p{Nd}/u;
const slotExpressions: ReadonlyMap<string, RegExp> = new Map([
    ["#", /^\p{Nd}/u],
    ["A", /^\p{L}/u],
    ["*", /^[\p{L}\p{Nd}]/u],
]);

/** One place of a pattern: a slot to fill, or a character to write. */
type PatternPlaceType = { slot: RegExp | undefined; literal: string };

/** What the text holds of the literals before the first slot. */
type LeadMatchType = {
    /** How many characters of the text they are. */
    end: number;
    /** How many places there are up to the last one the text holds. */
    placeCount: number;
    /** How many characters of the text come before the pattern's digits. */
    digitsStart: number;
    /** Whether the text holds every digit among them. */
    hasAllDigits: boolean;
};

/**
 * Puts text into a shape such as `###-##-####`, also while it is typed.
 *
 * `#` takes a digit, `A` a letter and `*` either; `\` makes the next
 * character a literal one. Characters that do not fit the next slot are
 * skipped, and those past the last slot are dropped. Short text is formatted
 * as far as it goes, and a literal is written once a slot after it is filled.
 * A literal after the last slot, such as the `%` of `##%`, is written only when
 * the text has it or a later one. A character of the text that is the literal
 * at that place counts as that literal, so formatting a result again changes
 * nothing, unless the pattern has a line break.
 *
 * A pattern may begin with digits of its own, such as the 91 of `+91` or the 0
 * of `07`. Text that holds only the start of them gives the pattern up to that
 * point. Text that holds all of them uses them as the pattern's, and other
 * digits go into the slots. A number that holds all of them and has exactly as
 * many digits as there are slots for digits fills the slots, unless the text
 * already has what the pattern writes around its own digits, or a slot follows
 * them directly. So a result can be formatted again with each key typed. A
 * number that itself begins with the pattern's digits has to be pasted whole.
 * Digits that the pattern writes after a slot, such as the `20` of
 * `##/##/20##`, are not to be typed, because typed keys go into the slots.
 * Write the pattern so that the user types what the slots hold, such as
 * `+44 #### ######` for a number typed from its `7`. A digit further on in the
 * pattern takes a digit of the text only when the text also has what stands
 * before it, or has more digits than there are slots. Text that fills no slot
 * and starts none of this gives `""`. Case is kept. Nothing throws and no input
 * is mutated.
 *
 * @decision A literal after the last slot is written only when the text has it,
 * because one that came back when deleted would keep a user from editing the
 * field from its end.
 * @example
 * formatWithPattern({ text: "123456789", pattern: "###-##-####" }) // "123-45-6789"
 * formatWithPattern({ text: "1234", pattern: "###-##-####" }) // "123-4"
 * formatWithPattern({ text: "5551234567", pattern: "+1 (###) ###-####" }) // "+1 (555) 123-4567"
 * formatWithPattern({ text: "9", pattern: "+91 #####-#####" }) // "+9"
 * formatWithPattern({ text: "98", pattern: "+91 #####-#####" }) // "+91 98"
 * formatWithPattern({ text: "0", pattern: "07### ######" }) // "0"
 * formatWithPattern({ text: "50", pattern: "##%" }) // "50"
 * formatWithPattern({ text: "50%", pattern: "##%" }) // "50%"
 * formatWithPattern({ text: "ab12cd", pattern: "AA-##" }) // "ab-12"
 * @see {@link formatCreditCardNumber} Groups a card number.
 * @see {@link formatIban} Groups an IBAN.
 * @see {@link getFormattedCaret} Keeps the caret in place while formatting.
 */
export function formatWithPattern({
    text,
    pattern,
}: FormatWithPatternArgumentsType): string {
    const characters = splitIntoUnits(text);
    const places = readPattern(pattern);
    const firstSlot = places.findIndex((place) => place.slot !== undefined);
    const lead = places.slice(0, firstSlot === -1 ? places.length : firstSlot);
    const digitCount = countDigits(characters);
    const slotCount = countDigitSlots(places);
    const match = matchLead(characters, lead);
    let index = match.end;
    if (!match.hasAllDigits) {
        if (index === characters.length) {
            return joinLiterals(lead.slice(0, match.placeCount));
        }

        index = match.digitsStart;
    } else if (
        lead.some(isDigitPlace) &&
        digitCount === slotCount &&
        !hasWrittenLead(text, lead)
    ) {
        index = match.digitsStart;
    }

    const lastSlot = places
        .map(({ slot }) => slot !== undefined)
        .lastIndexOf(true);
    let hasPrevious = true;
    let result = "";
    let literals = joinLiterals(lead);
    // The literals after the last filled slot, up to the last the text has.
    let takenLiterals = "";
    for (const [position, place] of places.entries()) {
        if (position < lead.length) continue;

        const { slot, literal } = place;
        if (slot === undefined) {
            literals += literal;
            // Characters past the last slot are dropped, as the 3 of `123%`.
            if (position > lastSlot && !digitExpression.test(literal)) {
                const found = characters.indexOf(literal, index);
                if (found !== -1) index = found;
            }

            const isTaken: boolean =
                characters[index] === literal &&
                (!digitExpression.test(literal) ||
                    hasPrevious ||
                    digitCount > slotCount);
            if (isTaken) {
                index += 1;
                takenLiterals = literals;
            }

            hasPrevious = isTaken;
            continue;
        }

        while (index < characters.length && !slot.test(characters[index]!)) {
            index += 1;
        }

        if (index === characters.length) {
            if (result.length > 0) return result;
            break;
        }

        result += literals + characters[index]!;
        literals = "";
        takenLiterals = "";
        index += 1;
        hasPrevious = true;
    }

    if (result.length > 0) return result + takenLiterals;
    // The pattern's own digits are typed, and no slot is filled yet.
    const isOwnTyped = lead.some(isDigitPlace) && match.hasAllDigits;

    return isOwnTyped ? joinLiterals(lead.slice(0, match.placeCount)) : "";
}

/** The places of a pattern, in order. */
function readPattern(pattern: string): PatternPlaceType[] {
    const places: PatternPlaceType[] = [];
    let isEscaped = false;
    for (const character of splitIntoUnits(pattern)) {
        if (!isEscaped && character === "\\") {
            isEscaped = true;
            continue;
        }

        const slot = isEscaped ? undefined : slotExpressions.get(character);
        places.push({ slot, literal: character });
        isEscaped = false;
    }

    if (isEscaped) places.push({ slot: undefined, literal: "\\" });

    return places;
}

/** How many of the characters are digits. */
function countDigits(characters: readonly string[]): number {
    return characters.filter((character) => digitExpression.test(character))
        .length;
}

/** How many slots of the pattern can take a digit. */
function countDigitSlots(places: readonly PatternPlaceType[]): number {
    return places.filter((place) => place.slot?.test("0")).length;
}

/**
 * Reads the characters of the text that are the literals before the first
 * slot. A literal that is no digit may be left out, and characters that are
 * no digits are skipped before a digit of the pattern.
 */
function matchLead(
    characters: readonly string[],
    lead: readonly PatternPlaceType[],
): LeadMatchType {
    let end = 0;
    let placeCount = 0;
    let digitsStart: number | undefined;
    let hasAllDigits = true;
    for (const [position, place] of lead.entries()) {
        if (isDigitPlace(place)) {
            digitsStart ??= end;
            // Such as a `+` the pattern does not write.
            while (
                end < characters.length &&
                characters[end] !== place.literal &&
                !digitExpression.test(characters[end]!)
            ) {
                end += 1;
            }
        }
        if (characters[end] === place.literal) {
            end += 1;
            placeCount = position + 1;
        } else if (isDigitPlace(place)) {
            hasAllDigits = false;
            break;
        }
    }

    return { end, placeCount, digitsStart: digitsStart ?? end, hasAllDigits };
}

/**
 * Whether the text writes the pattern around its own digits, such as the `+`
 * before `91` or the space after it, so that they are not part of a number.
 * Digits that a slot follows directly are always read as the pattern's.
 */
function hasWrittenLead(
    text: string,
    lead: readonly PatternPlaceType[],
): boolean {
    let lastDigit = 0;
    for (const [position, place] of lead.entries()) {
        if (isDigitPlace(place)) lastDigit = position;
    }

    if (lastDigit === lead.length - 1) return true;

    const first = lead[0]!;
    if (!isDigitPlace(first) && text.startsWith(first.literal)) return true;

    return text.startsWith(joinLiterals(lead.slice(0, lastDigit + 2)));
}

/** The characters that literal places write. */
function joinLiterals(places: readonly PatternPlaceType[]): string {
    return places.map((place) => place.literal).join("");
}

/** Whether the place writes a digit of the pattern. */
function isDigitPlace({ slot, literal }: PatternPlaceType): boolean {
    return slot === undefined && digitExpression.test(literal);
}
