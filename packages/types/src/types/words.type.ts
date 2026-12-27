import type { IsOpenKeyType } from "./keys.type.js";

/*
 * The word rules of `splitWords` of `@sgx4u/string`, for a string literal. Only
 * ASCII characters and the apostrophe `’` separate words here, and only ASCII
 * digits are digits.
 */

type SeparatorType =
    | " "
    | "\t"
    | "\n"
    | "\r"
    | "\v"
    | "\f"
    | "!"
    | '"'
    | "#"
    | "$"
    | "%"
    | "&"
    | "'"
    | "’"
    | "("
    | ")"
    | "*"
    | "+"
    | ","
    | "-"
    | "."
    | "/"
    | ":"
    | ";"
    | "<"
    | "="
    | ">"
    | "?"
    | "@"
    | "["
    | "\\"
    | "]"
    | "^"
    | "_"
    | "`"
    | "{"
    | "|"
    | "}"
    | "~";

type DigitType = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";

type CharacterClassType =
    "upper" | "lower" | "uncased" | "digit" | "separator" | "none";

type ClassOfType<Character extends string> = Character extends SeparatorType
    ? "separator"
    : Character extends DigitType
      ? "digit"
      : Uppercase<Character> extends Lowercase<Character>
        ? "uncased"
        : Character extends Uppercase<Character>
          ? "upper"
          : "lower";

/** The class of the next character. */
type NextClassType<Text extends string> =
    Text extends `${infer Character}${string}`
        ? ClassOfType<Character>
        : "none";

/**
 * The class `StartsWordType` reads after the next character. A lone `s` that
 * ends a word is a plural, as in `IDs`, so nothing is lowercase after it.
 */
type AfterClassType<Text extends string> = Text extends `s${infer Rest}`
    ? NextClassType<Rest>
    : NextClassType<Text>;

type LetterClassType = "upper" | "lower" | "uncased";

/**
 * Whether a word starts between two characters that are not separators. Nothing
 * starts after `"none"`, the class at the start of a word.
 */
type StartsWordType<
    Previous extends CharacterClassType,
    Next extends CharacterClassType,
    After extends CharacterClassType,
> = Previous extends "none"
    ? false
    : Previous extends "upper"
      ? Next extends "upper"
          ? After extends "lower"
              ? true
              : false
          : Next extends "lower"
            ? false
            : true
      : Previous extends Next
        ? false
        : true;

type AddWordType<
    Words extends string[],
    Current extends string,
> = Current extends "" ? Words : [...Words, Current];

/** Reads one character at a time. It stops at 200 characters. */
type ReadWordsType<
    Text extends string,
    Words extends string[],
    Current extends string,
    Previous extends CharacterClassType,
    Count extends 0[],
> = Count["length"] extends 200
    ? never
    : Text extends `${infer Character}${infer Rest}`
      ? ClassOfType<Character> extends "separator"
          ? [Character, Previous, NextClassType<Rest>] extends [
                "'" | "’",
                LetterClassType,
                LetterClassType,
            ]
              ? // The word goes on: `"none"` starts no new one.
                ReadWordsType<Rest, Words, Current, "none", [...Count, 0]>
              : ReadWordsType<
                    Rest,
                    AddWordType<Words, Current>,
                    "",
                    "none",
                    [...Count, 0]
                >
          : StartsWordType<
                  Previous,
                  ClassOfType<Character>,
                  AfterClassType<Rest>
              > extends true
            ? ReadWordsType<
                  Rest,
                  AddWordType<Words, Current>,
                  Character,
                  ClassOfType<Character>,
                  [...Count, 0]
              >
            : ReadWordsType<
                  Rest,
                  Words,
                  `${Current}${Character}`,
                  ClassOfType<Character>,
                  [...Count, 0]
              >
      : AddWordType<Words, Current>;

/** The words of a literal, or `never` for one of 200 characters or more. */
type WordsType<Text extends string> = ReadWordsType<Text, [], "", "none", []>;

/**
 * Lowercases the first word that is not a number and capitalizes the words
 * after it. A word that starts with a digit holds only digits.
 */
type JoinCamelType<
    Words extends string[],
    Joined extends string,
> = Words extends [infer Word extends string, ...infer Rest extends string[]]
    ? Word extends `${DigitType}${string}`
        ? JoinCamelType<Rest, `${Joined}${Word}`>
        : JoinCapitalType<Rest, `${Joined}${Lowercase<Word>}`>
    : Joined;

/** Lowercases each word, uppercases its first letter and joins them. */
type JoinCapitalType<
    Words extends string[],
    Joined extends string,
> = Words extends [infer Word extends string, ...infer Rest extends string[]]
    ? JoinCapitalType<Rest, `${Joined}${Capitalize<Lowercase<Word>>}`>
    : Joined;

/** Lowercases each word and joins them with the separator. */
type JoinLowerType<
    Words extends string[],
    Separator extends string,
    Joined extends string,
> = Words extends [infer Word extends string, ...infer Rest extends string[]]
    ? JoinLowerType<
          Rest,
          Separator,
          Joined extends ""
              ? Lowercase<Word>
              : `${Joined}${Separator}${Lowercase<Word>}`
      >
    : Joined;

/** The case a converter writes. */
export type CaseType = "camel" | "pascal" | "snake" | "kebab";

/**
 * One literal written in a case; the caller goes through a union. A text that
 * is not one literal, or that has 200 characters or more, gives `string`.
 */
export type ToCaseType<Text extends string, Case extends CaseType> =
    IsOpenKeyType<Text> extends true
        ? string
        : [WordsType<Text>] extends [never]
          ? string
          : JoinCaseType<WordsType<Text>, Case>;

type JoinCaseType<
    Words extends string[],
    Case extends CaseType,
> = Case extends "camel"
    ? JoinCamelType<Words, "">
    : Case extends "pascal"
      ? JoinCapitalType<Words, "">
      : JoinLowerType<Words, Case extends "snake" ? "_" : "-", "">;
