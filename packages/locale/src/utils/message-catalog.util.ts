import { maximumDepth } from "../constants/limit.constant.js";
import { getLocaleFallbacks } from "../get-locale-fallbacks/get-locale-fallbacks.js";
import type { MessageCatalogType } from "../types/message.type.js";
import { assertLocale } from "./assert-locale.util.js";

/** A message and the locale of the catalog it came from. */
export type FoundMessageType = { message: string; locale: string };

/** What the catalogs for one locale are found by. */
type SearchType = {
    /** The locale and its parents. */
    locales: string[];
    /** The likely script and region of each, to rank other regions. */
    likely: string[];
    /** The language and script of the locale. */
    writing: string;
};

/** The searches for a message, and the region to format it for. */
export type CandidatesType = {
    /** The search for `locale`. */
    own: SearchType;
    /** The search for `fallbackLocale`. */
    fallback: SearchType | undefined;
    /** `locale` when it names a region, whose numbers and dates apply. */
    regional: string | undefined;
};

/**
 * Reads `locale` and `fallbackLocale` into the locales to try, and throws a
 * `RangeError` for a catalog whose name is not a language tag.
 */
export function listCandidates(
    functionName: string,
    catalogs: Readonly<Record<string, MessageCatalogType>>,
    locale: string,
    fallbackLocale: string | undefined,
): CandidatesType {
    const tag = assertLocale(functionName, "locale", locale);
    if (fallbackLocale !== undefined) {
        assertLocale(functionName, "fallbackLocale", fallbackLocale);
    }

    for (const name of Object.keys(catalogs)) {
        if (readName(name).canonical === "") {
            assertLocale(functionName, "a catalog name", name);
        }
    }

    return {
        own: toSearch(locale),
        fallback:
            fallbackLocale === undefined ? undefined : toSearch(fallbackLocale),
        regional: tag.region === undefined ? undefined : locale,
    };
}

/** What the catalogs for `locale` are found by. */
function toSearch(locale: string): SearchType {
    const locales = getLocaleFallbacks(locale);

    return {
        locales,
        likely: locales.map((candidate) => readName(candidate).likely),
        writing: readName(locale).writing,
    };
}

/**
 * The messages for a key, best locale first: `locale` and its parents, then
 * other regions of its language and script, then the same for the fallback.
 * Untranslated `""` messages are left out, unless there is nothing else.
 */
export function findMessages(
    catalogs: Readonly<Record<string, MessageCatalogType>>,
    key: string,
    candidates: CandidatesType,
): FoundMessageType[] {
    const searches = [candidates.own, candidates.fallback];
    const names = new Set(
        searches.flatMap((search) =>
            search === undefined ? [] : listNames(catalogs, search),
        ),
    );
    const found: FoundMessageType[] = [];
    let empty: FoundMessageType | undefined;

    for (const name of names) {
        const message = readKey(catalogs[name]!, key);
        if (message === "") empty ??= { message, locale: name };
        else if (message !== undefined) found.push({ message, locale: name });
    }

    return found.length === 0 && empty !== undefined ? [empty] : found;
}

/**
 * The locale to format a message of a catalog with: the one the user asked
 * for when it names a region and the catalog is in its language and script,
 * and else that of the catalog.
 */
export function pickFormatLocale(
    catalogName: string,
    { own, regional }: CandidatesType,
): string {
    return regional !== undefined &&
        readName(catalogName).writing === own.writing
        ? regional
        : catalogName;
}

/** The names of the catalogs that one search finds, best first. */
function listNames(
    catalogs: Readonly<Record<string, MessageCatalogType>>,
    { locales, likely, writing }: SearchType,
): string[] {
    const names = Object.keys(catalogs);

    /**
     * The name of the catalog of a locale to try: the locale itself, or else
     * another tag for it, such as `EN-us` for `en-US` or `iw` for `he`.
     */
    const match = (candidate: string) =>
        Object.hasOwn(catalogs, candidate)
            ? candidate
            : names.find((name) => readName(name).canonical === candidate);

    /**
     * The place of another region: a catalog that says what a parent says, such
     * as `zh-HK` for `zh-Hant-HK`, comes before the rest.
     */
    const rank = (name: string) => {
        const index = likely.indexOf(readName(name).likely);

        return index === -1 ? likely.length : index;
    };
    const otherRegions = names
        .filter((name) => {
            const read = readName(name);

            return read.isPlain && read.writing === writing;
        })
        .sort((first, second) => rank(first) - rank(second));

    return [...locales.map(match), ...otherRegions].filter(
        (name) => name !== undefined,
    );
}

/** What a tag says, or `""` and `false` for a name that is not one. */
type NameType = {
    canonical: string;
    writing: string;
    likely: string;
    /** `true` for a language with at most a script and a region. */
    isPlain: boolean;
};

/** The tags that were read, so that each is read once. */
const readNames = new Map<string, NameType>();
const readNamesLimit = 1000;

/**
 * The canonical form of a tag, its language and script, and those with its
 * region, where `Intl` supplies what is not written.
 */
function readName(name: string): NameType {
    let read = readNames.get(name);

    if (read === undefined) {
        try {
            const tag = new Intl.Locale(name);
            const { language, script, region } = tag.maximize();
            const writing = `${language}-${script ?? ""}`;
            const plain = [tag.language, tag.script, tag.region];
            read = {
                canonical: String(tag),
                writing,
                likely: `${writing}-${region ?? ""}`,
                isPlain: String(tag) === plain.filter(Boolean).join("-"),
            };
        } catch {
            read = {
                canonical: "",
                writing: "",
                likely: "",
                isPlain: false,
            };
        }

        if (readNames.size >= readNamesLimit) readNames.clear();
        readNames.set(name, read);
    }

    return read;
}

/**
 * The text under a whole key, or else under a dotted path. A group name may
 * hold dots too; the path through the shortest name wins.
 */
export function readKey(level: unknown, key: string): string | undefined {
    if (typeof level !== "object" || level === null) return undefined;

    const record = level as Record<string, unknown>;
    const whole = Object.hasOwn(record, key) ? record[key] : undefined;
    if (typeof whole === "string") return whole;

    // The number of names tried is bounded, so that a long key stays linear.
    let dot = key.indexOf(".");
    for (let tried = 0; dot !== -1 && tried < maximumDepth; tried++) {
        const name = key.slice(0, dot);
        if (Object.hasOwn(record, name)) {
            const found = readKey(record[name], key.slice(dot + 1));
            if (found !== undefined) return found;
        }

        dot = key.indexOf(".", dot + 1);
    }

    return undefined;
}
