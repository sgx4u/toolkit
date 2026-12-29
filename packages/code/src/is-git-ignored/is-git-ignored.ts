import type { IsGitIgnoredArgumentsType } from "./is-git-ignored.type.js";

/** One part of a rule that matches inside one name. */
type TokenType =
    | { kind: "literal"; value: string }
    | { kind: "any" }
    | { kind: "star"; isDouble: boolean }
    | { kind: "class"; isNegated: boolean; items: ClassItemType[] }
    | { kind: "slash" };

/** A range of characters, or a named POSIX class, inside `[...]`. */
type ClassItemType = { from: string; to: string } | { pattern: RegExp };

/** One rule line. A `"**"` segment stands for any number of folders. */
type RuleType = {
    isNegated: boolean;
    isFolderOnly: boolean;
    isNameOnly: boolean;
    segments: (TokenType[] | "**")[];
};

/** How many rule texts keep their parsed rules. */
const maximumCachedTexts = 32;

const parsedRules = new Map<string, RuleType[]>();

const posixClasses: Record<string, RegExp> = {
    alnum: /[0-9A-Za-z]/u,
    alpha: /[A-Za-z]/u,
    blank: /[\t ]/u,
    cntrl: /\p{Cc}/u,
    digit: /[0-9]/u,
    graph: /[!-~]/u,
    lower: /[a-z]/u,
    print: /[ -~]/u,
    punct: /[!-/:-@[-`{-~]/u,
    space: /[\t\n\r ]/u,
    upper: /[A-Z]/u,
    xdigit: /[0-9A-Fa-f]/u,
};

/**
 * Reports whether the rules of a `.gitignore` file ignore a path.
 *
 * The rules are read as git reads them. The last rule that matches wins,
 * and `!` brings a path back. A path inside an ignored folder stays
 * ignored, whatever a later `!` rule says. A rule that ends in `/` matches
 * only a folder. A rule with a `/` at its start or inside it starts at the
 * folder of the rules; any other rule matches a name at every depth. `*`,
 * `?` and `[...]` never match `/`, and they match a leading `.`. `**`
 * matches any number of folders when it is a whole part between `/`, and
 * works as `*` anywhere else. Lines that start with `#` and empty lines
 * are skipped, spaces at the end of a line are dropped unless escaped,
 * and `\` escapes the next character. A rule with an unclosed `[` matches
 * nothing.
 *
 * A rule is not turned into a regular expression, so a rule with many
 * stars cannot make a call backtrack for a long time. The time of a call
 * can grow with the length of the rules times the length of the path, so
 * limit both when they come from someone you do not trust. Where git's answer
 * differs from its documentation, such as for `**` inside a part of a
 * path, the documentation is followed.
 *
 * `?` and `[...]` match one character, where git counts UTF-8 bytes. The
 * answer covers this one set of rules: it does not read other ignore
 * files, and it does not know which files git already tracks. An empty
 * path is not ignored. The rules of the last 32 texts are kept parsed, so
 * many paths can be tested against one text quickly. Nothing throws and no
 * input is mutated.
 *
 * @returns Whether git would ignore the path.
 * @example
 * isGitIgnored({ path: "logs/app.log", rules: "*.log" }) // true
 * isGitIgnored({ path: "keep.log", rules: "*.log\n!keep.log" }) // false
 * isGitIgnored({ path: "dist/keep.js", rules: "dist/\n!dist/keep.js" }) // true
 * isGitIgnored({ path: "build", rules: "build/" }) // false
 * isGitIgnored({ path: "build/", rules: "build/" }) // true
 */
export function isGitIgnored({
    path,
    rules,
    ignoreCase = false,
}: IsGitIgnoredArgumentsType): boolean {
    const names = path
        .split("/")
        .filter((name) => name !== "" && name !== ".")
        .map((name) => Array.from(name));
    const isFolder = path.endsWith("/");
    // verdicts[i] is the answer of the last rule that matches names 0 to i.
    const verdicts: boolean[] = [];

    for (const rule of readRules(rules)) {
        for (const index of listMatchedPrefixes(rule, names, ignoreCase)) {
            if (rule.isFolderOnly && index === names.length - 1 && !isFolder) {
                continue;
            }

            verdicts[index] = !rule.isNegated;
        }
    }

    return verdicts.includes(true);
}

/** The parsed rules of `rules`, from the cache when the text was seen. */
function readRules(rules: string | readonly string[]): RuleType[] {
    const text = typeof rules === "string" ? rules : rules.join("\n");
    const cached = parsedRules.get(text);
    if (cached !== undefined) {
        // Moved to the end, so the text used longest ago is dropped first.
        parsedRules.delete(text);
        parsedRules.set(text, cached);

        return cached;
    }

    const parsed: RuleType[] = [];
    for (const line of text.replace(/^\uFEFF/u, "").split("\n")) {
        const rule = parseRule(line.endsWith("\r") ? line.slice(0, -1) : line);
        if (rule !== undefined) parsed.push(rule);
    }

    if (parsedRules.size >= maximumCachedTexts) {
        parsedRules.delete(parsedRules.keys().next().value as string);
    }

    parsedRules.set(text, parsed);

    return parsed;
}

/** The indexes of the names where `rule` matches the path up to that name. */
function listMatchedPrefixes(
    rule: RuleType,
    names: string[][],
    ignoreCase: boolean,
): number[] {
    const matched: number[] = [];
    const { segments } = rule;
    if (rule.isNameOnly) {
        const tokens = segments[0] as TokenType[];
        names.forEach((name, index) => {
            if (matchesName(tokens, name, ignoreCase)) matched.push(index);
        });

        return matched;
    }

    // Each state is a count of rule segments used up by the names so far.
    let states = addSkippedGlobstars(new Set([0]), segments);
    for (let index = 0; index < names.length && states.size > 0; index += 1) {
        const next = new Set<number>();
        for (const state of states) {
            const segment = segments[state];
            if (segment === "**") next.add(state);
            else if (
                segment !== undefined &&
                matchesName(segment, names[index] as string[], ignoreCase)
            ) {
                next.add(state + 1);
            }
        }

        states = addSkippedGlobstars(next, segments);
        if (states.has(segments.length)) matched.push(index);
    }

    return matched;
}

/** One rule from a line, or `undefined` for a blank line or a comment. */
function parseRule(line: string): RuleType | undefined {
    let pattern = trimTrailingSpaces(line);
    if (pattern.startsWith("#")) return undefined;
    const isNegated = pattern.startsWith("!");
    if (isNegated) pattern = pattern.slice(1);
    const isFolderOnly = pattern.endsWith("/");
    if (isFolderOnly) pattern = pattern.slice(0, -1);
    const isNameOnly = !pattern.includes("/");
    if (pattern.startsWith("/")) pattern = pattern.slice(1);
    if (pattern === "") return undefined;

    const tokens = readTokens(pattern);
    if (tokens === undefined) return undefined;
    const segments = splitSegments(tokens).map((segment) => {
        const [first] = segment;
        const isGlobstar =
            !isNameOnly &&
            segment.length === 1 &&
            first?.kind === "star" &&
            first.isDouble;

        return isGlobstar ? "**" : segment;
    });
    // `a/**` means everything inside `a`, not `a` itself.
    if (segments.at(-1) === "**") {
        segments.push([{ kind: "star", isDouble: false }]);
    }

    return { isNegated, isFolderOnly, isNameOnly, segments };
}

/** Whether the tokens of one segment match one name. */
function matchesName(
    tokens: TokenType[],
    name: string[],
    ignoreCase: boolean,
): boolean {
    let token = 0;
    let character = 0;
    let star = -1;
    let resume = 0;

    while (character < name.length) {
        const current = tokens[token];
        if (current?.kind === "star") {
            star = token;
            resume = character;
            token += 1;
        } else if (
            current !== undefined &&
            matchesCharacter(current, name[character] as string, ignoreCase)
        ) {
            token += 1;
            character += 1;
        } else if (star === -1) {
            return false;
        } else {
            // Give the last star one more character and try again.
            token = star + 1;
            resume += 1;
            character = resume;
        }
    }
    while (tokens[token]?.kind === "star") token += 1;

    return token === tokens.length;
}

/** `states` with every `**` segment also counted as matching no folder. */
function addSkippedGlobstars(
    states: Set<number>,
    segments: (TokenType[] | "**")[],
): Set<number> {
    // A set visits the values added during the loop, so runs of `**` pass.
    for (const state of states) {
        if (segments[state] === "**") states.add(state + 1);
    }

    return states;
}

/** `line` without the spaces at its end that no `\` escapes. */
function trimTrailingSpaces(line: string): string {
    let end = 0;
    for (let index = 0; index < line.length; index += 1) {
        if (line[index] === "\\") {
            index += 1;
            end = index + 1;
        } else if (line[index] !== " ") {
            end = index + 1;
        }
    }

    return line.slice(0, end);
}

/** The tokens of a pattern, or `undefined` when it can never match. */
function readTokens(pattern: string): TokenType[] | undefined {
    const characters = Array.from(pattern);
    const tokens: TokenType[] = [];

    for (let index = 0; index < characters.length; index += 1) {
        const character = characters[index] as string;
        const previous = tokens.at(-1);
        if (character === "*") {
            if (previous?.kind === "star") previous.isDouble = true;
            else tokens.push({ kind: "star", isDouble: false });
        } else if (character === "?") {
            tokens.push({ kind: "any" });
        } else if (character === "/") {
            tokens.push({ kind: "slash" });
        } else if (character === "[") {
            const read = readClass(characters, index);
            if (read === undefined) return undefined;
            tokens.push(read.token);
            index = read.end;
        } else if (character === "\\") {
            index += 1;
            const escaped = characters[index];
            if (escaped === undefined) return undefined;
            tokens.push(
                escaped === "/"
                    ? { kind: "slash" }
                    : { kind: "literal", value: escaped },
            );
        } else {
            tokens.push({ kind: "literal", value: character });
        }
    }

    return tokens;
}

/** The tokens between the `/` of a pattern, one list for each segment. */
function splitSegments(tokens: TokenType[]): TokenType[][] {
    let segment: TokenType[] = [];
    const segments = [segment];
    for (const token of tokens) {
        if (token.kind === "slash") {
            segment = [];
            segments.push(segment);
        } else {
            segment.push(token);
        }
    }

    return segments;
}

/** Whether one token that is not a star matches one character. */
function matchesCharacter(
    token: TokenType,
    character: string,
    ignoreCase: boolean,
): boolean {
    if (token.kind === "any") return true;
    // Like git, only the letters A to Z have two cases.
    const forms =
        ignoreCase && /^[A-Za-z]$/u.test(character)
            ? [character.toLowerCase(), character.toUpperCase()]
            : [character];
    if (token.kind === "literal") return forms.includes(token.value);
    if (token.kind !== "class") return false;
    const isListed = token.items.some((item) =>
        forms.some((form) =>
            "pattern" in item
                ? item.pattern.test(form)
                : form >= item.from && form <= item.to,
        ),
    );

    return isListed !== token.isNegated;
}

/**
 * The `[...]` class that opens at `start` and the index of its `]`, or
 * `undefined` when it is not closed or names an unknown POSIX class.
 */
function readClass(
    characters: string[],
    start: number,
): { token: TokenType; end: number } | undefined {
    let index = start + 1;
    const isNegated = characters[index] === "!" || characters[index] === "^";
    if (isNegated) index += 1;
    const items: ClassItemType[] = [];
    let rangeStart: string | undefined;
    // Where the next `]` is. Kept, so many `[:` do not each search for it.
    let close = -1;

    // The first character is part of the class even when it is `]`.
    for (let isFirst = true; index < characters.length; isFirst = false) {
        let character = characters[index] as string;
        if (character === "]" && !isFirst) {
            return { token: { kind: "class", isNegated, items }, end: index };
        }

        const next = characters[index + 1];
        if (character === "[" && next === ":" && close < index + 2) {
            close = characters.indexOf("]", index + 2);
            if (close === -1) return undefined;
        }
        // `[:name:]`, where the name is all up to the next `]`, as in git.
        if (
            character === "[" &&
            next === ":" &&
            close > index + 2 &&
            characters[close - 1] === ":"
        ) {
            const name = characters.slice(index + 2, close - 1).join("");
            if (!Object.hasOwn(posixClasses, name)) return undefined;
            items.push({ pattern: posixClasses[name] as RegExp });
            rangeStart = undefined;
            index = close + 1;
        } else if (
            character === "-" &&
            rangeStart !== undefined &&
            next !== undefined &&
            next !== "]"
        ) {
            index += next === "\\" ? 2 : 1;
            items.push({ from: rangeStart, to: characters[index] ?? "" });
            rangeStart = undefined;
            index += 1;
        } else {
            if (character === "\\") {
                index += 1;
                character = characters[index] ?? "";
            }

            items.push({ from: character, to: character });
            rangeStart = character;
            index += 1;
        }
    }

    return undefined;
}
