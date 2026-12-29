import { escapeRegExp } from "@sgx4u/string";
import { getChoiceLabel, maxChoices } from "../utils/choice.util.js";
import type {
    ParseChoiceArgumentsType,
    ParsedChoiceType,
} from "./parse-choice.type.js";

/** A choice the reply states or names, and where in the text it does. */
type MentionType = {
    index: number;
    at: number;
    end: number;
};

/** A choice the reply states as its answer. */
type PickType = MentionType & {
    /** Whether it is a last line such as `Answer: B`, which ends the reasoning. */
    isClosing: boolean;
};

/** A letter the reply starts with, alone or behind `Option` or `Choice`. */
const leadingPattern =
    /^[\s*_([]*(?:(?:[Oo]ption|[Cc]hoice)[\s*_([]+([A-Z])(?![\p{L}\p{N}'])|([A-Z])(?=[*_]*[).:\]](?!\p{L}\.)|[*_]*[ \t]*\r?\n|[*_]*[ \t]+is[ \t]+(?:the[ \t]+)?(?:correct|right)\b))/u;

/** Words that announce an answer, such as `answer is` or `I choose option`. */
const announcementPattern =
    /\b(?:[Aa]nswer(?:\s+(?:is|would\s+be)\b|(?=[\s*_]*:))|[Cc]orrect\s+(?:option|choice)\s+is\b|(?:[Cc]hoose|[Pp]ick|[Ss]elect|[Gg]o\s+with)\b)[\s*_:]*(?:(?:[Oo]ption|[Cc]hoice)\s+)?[\s*_([]*/g;

/** What stands before `answer` when the sentence gives the reply's own answer. */
const answerLeadPattern =
    /(?:^|[.!?\n]|[,:;][ \t])[\s*_#>([-]{0,10}(?:(?:so|thus|therefore|hence|no|yes|but),?[ \t]{1,5}){0,2}(?:(?:the|my)[ \t]{1,5})?(?:(?:final|correct|right|best|short)[ \t]{1,5}){0,2}$/i;

/** What stands before `choose` or `go with` in the reply's own choice. */
const chooseLeadPattern =
    /(?:^|[.!?\n,;:])[\s*_]{0,10}(?:(?:so|then),?[ \t]{1,5})?I(?:['’](?:d|ll)|[ \t]{1,5}(?:would|will))?[ \t]{1,5}$/;

/** What may follow a stated choice that no `)`, `.` or `:` marks as a label. */
const statementEndPattern =
    /^[*_)\]"']{0,5}[ \t]{0,20}(?:$|[.,;:!(/&\r\n–—-]|(?:because|since|as|here|though)\b|is[ \t]{1,5}(?:the[ \t]{1,5})?(?:correct|right)\b)/;

/** A verdict behind a pick that turns it down, as in `A: Incorrect` or `A) ✗`. */
const rejectionPattern =
    /^[\s*_)\]:.,([=–—-]{0,20}(?:(?:that(?:['’]s|[ \t]is)[ \t])?(?:wrong|incorrect|false|not (?:correct|right|true))(?=[*_)\]]{0,5}[ \t]{0,20}(?:$|[.,;!\r\n–—]|-\s|because\b))|(?:no|nope)(?=[*_)\]]{0,5}[ \t]{0,20}(?:$|[.;!\r\n]))|[✗✘✖❌×])|^[^.!?,;\r\n]{0,60}?(?:[ \t][-–—]|[:(])[ \t]{0,20}(?:(?:wrong|incorrect|not (?:correct|right))(?=[*_)\]]{0,5}[ \t]{0,20}(?:$|[.,;!\r\n]))|[✗✘✖❌])/iu;

/** A clause behind a stated choice that takes it back, as in `, which is wrong`. */
const afterthoughtPattern =
    /^[\s*_)\]]{0,5}(?:[,.;(]|[ \t][-–—])?\s{0,5}(?:(?:which|(?:(?:but|however|actually),?[ \t]{1,5})?(?:that|this|it)(?:[ \t]{1,5}(?:answer|option|choice))?)(?:[ \t]{1,5}is|['’]s)|is)[ \t]{1,5}(?:not[ \t]{1,5}(?:right|correct|true)|wrong|incorrect|false)\b(?![ \t]{1,5}(?:to|that)\b)/i;

/** An aside between a choice and its verdict, as in `, however,` or `(the usual guess)`. */
const asidePattern =
    /^[*_)\]"']{0,5}[ \t]{0,5}(?:,[ \t]{0,5}(?:however|though|although|while|whilst|albeit|despite|even|in|on)\b[^,.!?;\n]{0,40},|\([^()\n]{0,40}\)|[—–][^—–.!?\n]{0,40}[—–])/i;

/** A reason behind a name that rules it out, as in `is too far north`. */
const dismissalPattern =
    /^[*_)\]"']{0,5}[ \t]{0,5}(?:(?:is|are|was|were|would[ \t]{1,5}be)(?:n['’]t|(?:[ \t]{1,5}(?:also|actually|simply))?[ \t]{1,5}(?:not\b|(?:wrong|incorrect|false)\b(?![ \t]+to\b)|too[ \t]{1,5}\p{L}+(?![\p{L}]|[ \t]+to\b)|(?:a[ \t]{1,5})?(?:trap|distractor|tempting)\b))(?![ \t]{1,5}(?:(?:a|the|entirely|completely|totally|wholly|necessarily|strictly|really|quite|exactly)[ \t]{1,5})?(?:wrong|incorrect|false|bad|worst|only|just)\b))/iu;

/** A `not` right before a name, as in `not London` or `I don't think B`. */
const negationPattern =
    /(?<!\bwhy )(?:\b(?:not|never|neither|nor)|n['’]t)[ \t]{1,5}(?:(?:choose|pick|select|think|say|even)[ \t]{1,5})?(?:(?:option|choice)[ \t]{1,5})?[*_([\]"']{0,5}$/i;

/** What joins two names of a list, as in `B, C and D`. */
const listJoinPattern =
    /^[*_)\]"']{0,5}[ \t]{0,5}(,?[ \t]{0,5}(?:and|or|nor)\b|,|\/)[ \t]{0,5}(?:(?:option|choice)[ \t]{1,5})?[([*_"']{0,5}$/i;

/**
 * A letter that stands alone, and so names a choice. `A` and `I` are also
 * words, so before a lower case word they count only ahead of a few such as
 * `is`. A small letter counts only where it ends its clause.
 */
const letterPattern =
    /(?<![\p{L}\p{N}'’°-]|\p{L}\.)(?:[B-HJ-Z](?![\p{L}\p{N}'’-]|\.\p{L})|[AI](?![\p{L}\p{N}'’-]|\.\p{L}|[ \t]+(?!(?:is|are|was|or|and|would|should|also|too|instead)\b)\p{Ll})|[b-hj-z](?=[)\]*_"']{0,5}[ \t]{0,5}(?:$|[!?;,\r\n]|\.(?!\p{L}))))/gu;

/**
 * Returns which option of a multiple-choice question a reply picked, or
 * `undefined` when that is not clear.
 *
 * A reply is read in two cases. It is only a letter or only the text of a
 * choice. Case and marks such as `**` or quotes are ignored unless two choices
 * differ only in them, as `string` and `String` or `init` and `__init__` do:
 * the reply must then write the choice as it is, or the result is `undefined`.
 * A letter that is the text of one choice and the letter of another, such as
 * `C` when the second choice is `C`, gives `undefined` too. Or it states one
 * answer in a plain form, and every other choice it names is clearly not an
 * answer. Every other reply gives `undefined`, so wording it does not know
 * gives no result rather than a wrong one.
 *
 * The plain forms are:
 *
 * - a capital letter at the start written `B)`, `B.`, `B:`, alone on its line
 *   or before `is correct`,
 * - `Option B` at the start, and
 * - a sentence with `the answer is B`, `Answer: (B)`, `the correct option is B`
 *   or `I choose B`, with the letter or the text of the choice.
 *
 * The last two must end there or go on with punctuation or a word such as
 * `because`. `I would go with B` is read as `I choose B` is. In a sentence,
 * `C++`, `C#` or `B+` is the text of its choice, and so is a letter such as `R`
 * that labels no choice.
 *
 * Another choice is clearly not an answer when `not` stands right before it, as
 * in `not London`, or when it is called out behind it, as in `London is wrong`,
 * `C is too small`, `A: Incorrect` or `B, C and D are wrong`. A fact such as
 * `London is older` is not enough. What stands before a last line such as
 * `Answer: B` is taken as reasoning, unless it states another answer in one of
 * the forms. The result is also `undefined` when the reply turns its own answer
 * down, as in `B is wrong`, `B, however, is wrong`, `B. This is incorrect` or
 * `B?`. A change of mind that names no choice, such as `scratch that` or
 * `right? No.`, is not seen.
 *
 * `A` and `I` are also words, so before a lower case word such as `city` they
 * do not name a choice. A choice without letters, such as a number, is picked
 * by its letter, or when its text is the whole reply. No choices, or more than
 * 26, give `undefined`.
 *
 * @example
 * parseChoice({ text: "The answer is **B**.", choices: ["Paris", "London"] })
 * // { index: 1, label: "B", choice: "London" }
 * parseChoice({ text: "Answer: A. It should be B.", choices: ["Paris", "London"] }) // undefined
 * parseChoice({ text: "C", choices: ["Java", "C", "Python"] }) // undefined
 * @see {@link formatChoices} Writes the lettered options.
 */
export function parseChoice({
    text,
    choices,
}: ParseChoiceArgumentsType): ParsedChoiceType | undefined {
    if (choices.length > maxChoices || isTwoChoices(text, choices)) {
        return undefined;
    }

    const index = readWholeReply(text, choices) ?? readPick(text, choices);
    if (index === undefined) return undefined;

    return { index, label: getChoiceLabel(index), choice: choices[index]! };
}

/**
 * Whether a reply that is one letter is the text of one choice and the letter
 * of another, such as `C` when the second choice is `C`.
 */
function isTwoChoices(text: string, choices: readonly string[]): boolean {
    const reply = trimMarks(text).toLowerCase();
    if (!/^[a-z]$/.test(reply)) return false;

    const index = findLabel(reply.toUpperCase(), choices);

    return (
        index !== undefined &&
        trimMarks(choices[index]!).toLowerCase() !== reply &&
        choices.some((choice) => trimMarks(choice).toLowerCase() === reply)
    );
}

/** The choice a reply is, by its text or its letter. */
function readWholeReply(
    text: string,
    choices: readonly string[],
): number | undefined {
    // The choice as written comes first, as marks and case may tell two apart.
    const written = choices.indexOf(text.trim());
    if (text.trim() !== "" && written !== -1) return written;

    const bare = trimMarks(text);
    if (bare === "") return undefined;

    const reply = bare.toLowerCase();
    let found = findIndexes(choices, (choice) => trimMarks(choice) === bare);
    if (found.length === 0) {
        found = findIndexes(
            choices,
            (choice) => trimMarks(choice).toLowerCase() === reply,
        );
    }
    if (found.length > 0) return pickOne(found, choices);

    return /^[a-z]$/.test(reply)
        ? findLabel(reply.toUpperCase(), choices)
        : undefined;
}

/** The one choice the reply states, when nothing else in it competes. */
function readPick(
    text: string,
    choices: readonly string[],
): number | undefined {
    const picks = findPicks(text, choices).filter(
        (pick) => !isTurnedDown(text, pick),
    );
    const winner = picks.find((pick) => pick.isClosing) ?? picks[0];
    if (!winner || picks.some((pick) => pick.index !== winner.index)) {
        return undefined;
    }

    const mentions = findMentions(text, choices);
    const dismissed = findDismissed(text, mentions);
    const isDisputed = mentions.some((mention) => {
        if (mention.index === winner.index) return isTurnedDown(text, mention);
        if (winner.isClosing && mention.at < winner.at) return false;

        return !dismissed.has(mention);
    });

    return isDisputed ? undefined : winner.index;
}

/** The answers the reply states in a plain form. */
function findPicks(text: string, choices: readonly string[]): PickType[] {
    const picks: PickType[] = [];
    const leading = readLeadingPick(text, choices);
    if (leading) picks.push(leading);
    for (const match of text.matchAll(announcementPattern)) {
        const before = text.slice(Math.max(0, match.index - 80), match.index);
        const isChoosing = /^(?:choose|pick|select|go)/i.test(match[0]);
        const lead = isChoosing ? chooseLeadPattern : answerLeadPattern;
        if (!lead.test(before)) continue;

        const start = findNameStart(text, match, choices);
        const named = readName(text, start, choices);
        if (!named || !statementEndPattern.test(text.slice(named.end))) {
            continue;
        }

        picks.push({
            ...named,
            at: match.index,
            isClosing:
                !isChoosing &&
                /(?:^|\n)[\s*_#>]*(?:[\p{L}]+,?[ \t]+){0,3}$/u.test(before) &&
                /^[\s*_)\]."'!]*$/.test(text.slice(named.end)),
        });
    }

    return picks;
}

/** The answer the reply starts with. */
function readLeadingPick(
    text: string,
    choices: readonly string[],
): PickType | undefined {
    const match = leadingPattern.exec(text);
    if (!match) return undefined;

    const label = (match[1] ?? match[2])!;
    const start = match[0].length - label.length;
    const spelled = findSpelledChoice(text.slice(start), choices);
    if (match[2] !== undefined && spelled !== undefined) {
        const end = start + choices[spelled]!.length;

        return { index: spelled, at: 0, end, isClosing: false };
    }

    const index = findLabel(label, choices);
    if (index === undefined) return undefined;

    const end =
        match[1] === undefined
            ? skipText(text, match[0].length, choices[index]!)
            : findStatedEnd(text, match[0].length, choices[index]!);
    // `Option B` with no mark behind it may go on as any sentence does.
    if (match[1] !== undefined && !statementEndPattern.test(text.slice(end))) {
        return undefined;
    }

    return { index, at: 0, end, isClosing: false };
}

/**
 * Where the name behind an announcement starts: behind it, or at a mark it took
 * that a choice starts with, as in `__init__` or `(x)`.
 */
function findNameStart(
    text: string,
    match: RegExpExecArray,
    choices: readonly string[],
): number {
    const end = match.index + match[0].length;
    const marks = /[*_([]{0,10}$/.exec(match[0])![0];
    for (let from = end - marks.length; from < end; from += 1) {
        const after = text.slice(from, from + 1000);
        if (findText(after, choices) !== undefined) return from;
    }

    return end;
}

/** The choice named at `start`, by its letter or its text. */
function readName(
    text: string,
    start: number,
    choices: readonly string[],
): MentionType | undefined {
    const after = text.slice(start, start + 1000);
    const label = /^([A-Z])(?![\p{L}\p{N}'])/u.exec(after)?.[1];
    // `A` before a lower case word is most often the article. A letter that
    // labels no choice may be the text of one, such as `R`.
    const isLabel =
        label !== undefined &&
        findLabel(label, choices) !== undefined &&
        !/^A\s+(?!(?:because|since|as|or|and)\b)\p{Ll}/u.test(after) &&
        findSpelledChoice(after, choices) === undefined;
    const index = isLabel
        ? findLabel(label, choices)
        : findText(after, choices);
    if (index === undefined) return undefined;
    // A number is not picked by its text, as `4` may be a count or a step.
    if (!isLabel && !/\p{L}/u.test(choices[index]!)) return undefined;

    const end = isLabel
        ? findStatedEnd(text, start + 1, choices[index]!)
        : start + choices[index]!.length;

    return { index, at: start, end };
}

/**
 * The choice whose own text starts the reply with a single letter, such as
 * `E. coli`, `B. F. Skinner`, `C++` or `B+`, where the letter is not a label.
 */
function findSpelledChoice(
    text: string,
    choices: readonly string[],
): number | undefined {
    const index = findText(text, choices);

    return index !== undefined &&
        /^\p{L}(?:[^\p{L}\p{N}]+[\p{L}\p{N}]|[-+#*−]+$)/u.test(choices[index]!)
        ? index
        : undefined;
}

/**
 * The end of a stated letter: behind the text of its choice when the statement
 * ends there, as in `B. Paris.`, and else behind the letter, as in `B. Paris is
 * the capital.`, where that text starts a sentence of its own.
 */
function findStatedEnd(text: string, from: number, choice: string): number {
    const end = skipText(text, from, choice);

    return statementEndPattern.test(text.slice(end)) ? end : from;
}

/** Whether the words just before or after a choice take it back. */
function isTurnedDown(text: string, { at, end }: MentionType): boolean {
    // An aside that itself says no stays, to be read as the verdict.
    const after = text
        .slice(end, end + 120)
        .replace(asidePattern, (aside) =>
            /\b(?:wrong|incorrect|false)\b/i.test(aside) ? aside : "",
        );

    return (
        isDenied(text, at) ||
        rejectionPattern.test(after) ||
        afterthoughtPattern.test(after) ||
        /^[\s*_)\]]*(?:(?:is|would\s+be)\s+(?:not|wrong|incorrect|false)\b|isn['’]t\b|\?)/i.test(
            after,
        )
    );
}

/** Every place the reply names a choice, by its text or letter, in order. */
function findMentions(text: string, choices: readonly string[]): MentionType[] {
    const texts: MentionType[] = [];
    let rest = text;
    // Longest first, so `York` is not found inside `New York`.
    const byLength = choices
        .map((choice, index) => ({ choice, index }))
        .filter(({ choice }) => choice !== "")
        .sort((first, second) => second.choice.length - first.choice.length);
    for (const { choice, index } of byLength) {
        // A short choice such as `No` is also a word, so its case must match.
        // A number is not one in `4.5`, `1,000` or a sum such as `2 + 2`.
        const value = escapeRegExp(choice);
        const pattern = /\p{L}/u.test(choice)
            ? `(?<![\\p{L}\\p{N}])${value}(?![\\p{L}\\p{N}])`
            : `(?<![\\p{L}\\p{N}]|\\p{N}[.,]|[+×] ?)${value}(?![\\p{L}\\p{N}]|[.,]\\p{N}| ?[+×])`;
        const lower = choice.toLowerCase();
        const hasCaseTwin = choices.some(
            (other) => other !== choice && other.toLowerCase() === lower,
        );
        const flags = choice.length > 3 && !hasCaseTwin ? "giu" : "gu";
        rest = rest.replace(
            new RegExp(pattern, flags),
            (found: string, at: number) => {
                texts.push({ index, at, end: at + found.length });

                return " ".repeat(found.length);
            },
        );
    }

    const letters: MentionType[] = [];
    for (const match of rest.matchAll(letterPattern)) {
        const index = findLabel(match[0].toUpperCase(), choices);
        if (index === undefined) continue;
        const end = skipText(text, match.index + 1, choices[index]!);
        letters.push({ index, at: match.index, end });
    }

    // A letter and the text behind it, as in `B) Paris`, are one mention.
    const mentions: MentionType[] = [];
    for (const mention of [...letters, ...texts].sort((a, b) => a.at - b.at)) {
        const last = mentions.at(-1);
        if (last?.index === mention.index && mention.at < last.end) continue;
        mentions.push(mention);
    }

    return mentions;
}

/** The mentions that are clearly not an answer. */
function findDismissed(
    text: string,
    mentions: readonly MentionType[],
): Set<MentionType> {
    const dismissed = new Set<MentionType>();
    let list: MentionType[] = [];
    mentions.forEach((mention, position) => {
        const before = text.slice(Math.max(0, mention.at - 40), mention.at);
        const previous = mentions[position - 1];
        const isAlsoOut =
            previous !== undefined &&
            dismissed.has(previous) &&
            /\bso (?:is|are) (?:(?:option|choice) )?[(*]*$/i.test(before);
        // A question such as `Is it not B?` suggests the name it negates.
        const isNegatedName =
            negationPattern.test(before) &&
            !/^[^.!\n]{0,40}\?/.test(text.slice(mention.end, mention.end + 50));
        if (isNegatedName || isAlsoOut || isCalledOut(text, mention)) {
            dismissed.add(mention);
        }

        list.push(mention);
        const next = mentions[position + 1];
        const between = next && text.slice(mention.end, next.at);
        if (between !== undefined && listJoinPattern.test(between)) return;

        if (isListOut(text, list)) {
            for (const member of list) dismissed.add(member);
        }

        list = [];
    });

    return dismissed;
}

/** Whether one `not` or one verdict covers a list closed by `and` or `or`. */
function isListOut(text: string, list: readonly MentionType[]): boolean {
    const [first] = list;
    const last = list.at(-1)!;
    const join = list.at(-2) && text.slice(list.at(-2)!.end, last.at);
    if (!join || !/\b(?:and|or|nor)\b/i.test(join)) return false;

    return (
        isCalledOut(text, last) ||
        (negationPattern.test(
            text.slice(Math.max(0, first!.at - 40), first!.at),
        ) &&
            /^[)\]*_"']{0,5}[ \t]{0,5}(?:$|[.!;,\r\n])/.test(
                text.slice(last.end, last.end + 20),
            ))
    );
}

/** Whether what follows a name rules it out. */
function isCalledOut(text: string, { end }: MentionType): boolean {
    const after = text.slice(end, end + 100);

    return rejectionPattern.test(after) || dismissalPattern.test(after);
}

/** Whether the clause up to `at` says no, as in `I don't think B is right`. */
function isDenied(text: string, at: number): boolean {
    const clause = text
        .slice(Math.max(0, at - 80), at)
        .split(/[.!?;,:\n]/)
        .at(-1)!;

    return /n['’]t\b|\b(?:not|never|cannot|dont)\b/i.test(clause);
}

/** The end of a letter's pick: behind the text of its choice when it follows. */
function skipText(text: string, from: number, choice: string): number {
    const gap = /^[\s*_()\]:.–—-]*/.exec(text.slice(from, from + 40))![0];
    const start = from + gap.length;

    return findText(text.slice(start, start + choice.length + 1), [choice]) ===
        0
        ? start + choice.length
        : from;
}

/** The text without surrounding marks and a closing full stop. */
function trimMarks(text: string): string {
    const marks = new Set([" ", "\n", "\r", "\t", "*", "_", '"', "'"]);
    for (const mark of ["(", ")", "[", "]", ".", "`"]) marks.add(mark);
    let start = 0;
    let end = text.length;
    while (start < end && marks.has(text[start]!)) start += 1;
    while (end > start && marks.has(text[end - 1]!)) end -= 1;

    return text.slice(start, end);
}

/** The position of a letter, when there is a choice for it. */
function findLabel(
    label: string,
    choices: readonly string[],
): number | undefined {
    const index = label.charCodeAt(0) - 65;

    return index < choices.length ? index : undefined;
}

/**
 * The longest choice the text starts with. Of choices that differ only by case,
 * it is the one written as in the text, and none when no one is.
 */
function findText(
    text: string,
    choices: readonly string[],
): number | undefined {
    const start = text.toLowerCase();
    const found = findIndexes(choices, (choice) => {
        const value = choice.toLowerCase();

        return (
            value !== "" &&
            start.startsWith(value) &&
            !/[\p{L}\p{N}]/u.test(start.charAt(value.length))
        );
    });
    const longest = Math.max(...found.map((index) => choices[index]!.length));
    const longestOnes = found.filter(
        (index) => choices[index]!.length === longest,
    );
    const written = longestOnes.find((index) =>
        text.startsWith(choices[index]!),
    );

    return written ?? pickOne(longestOnes, choices);
}

/** The positions of the choices that pass the test. */
function findIndexes(
    choices: readonly string[],
    isMatch: (choice: string) => boolean,
): number[] {
    return choices.flatMap((choice, index) => (isMatch(choice) ? [index] : []));
}

/** The first of the positions, unless they hold different choices. */
function pickOne(
    indexes: readonly number[],
    choices: readonly string[],
): number | undefined {
    const [first] = indexes;
    const isOne = indexes.every((index) => choices[index] === choices[first!]);

    return isOne ? first : undefined;
}
