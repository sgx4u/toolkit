import { findMessages, listCandidates } from "../utils/message-catalog.util.js";
import type {
    GetMessageArgumentsType,
    GetMessageResultType,
} from "./get-message.type.js";

/**
 * Finds a message in the catalogs of a locale, its parents and the fallback
 * locale, and says which locale it came from.
 *
 * The locales of `getLocaleFallbacks` for `locale` are tried, then the other
 * catalogs of its language and script, then both for `fallbackLocale`, so the
 * fallback `en` takes an `en-US` catalog when there is no `en` one.
 * So `zh-SG` takes a `zh-CN` catalog, and `zh-MO` a `zh-HK` one before a
 * `zh-TW` one, rather than the fallback. `Intl.Locale` supplies a script that
 * is not written; a name with a variant or extension serves only its own tag
 * and those that list it. Catalog names match ignoring case, and another tag
 * for the same language matches too, so an `iw` or `tl` catalog serves `he` or
 * `fil`. A parent is read for its child and not the other way round: `nb` takes
 * a `no` catalog, but `no`, being another language tag, does not take an `nb`
 * one. The returned `locale` is the catalog's own name. In each catalog the key
 * is looked up whole and then as a dotted path, own properties only; a group
 * name may hold dots, and the path through the shortest name wins. `""` means
 * untranslated and is skipped; it is returned only when no locale has anything
 * else. Format the message with the returned `locale`, because English text
 * needs English plurals, or with your own `locale` when it is of the same
 * language and script, as `createTranslator` does. `undefined` when no catalog
 * has the key.
 *
 * @throws `RangeError` when `locale`, `fallbackLocale` or a catalog name, such as
 * `pt_BR`, is not a BCP 47 language tag.
 *
 * @decision A catalog name that is not a language tag is an error, because its messages would never be found.
 * @decision The fallback locale takes another region of its language as `locale` does, because its text is better than a missing message.
 *
 * @example
 * const catalogs = { en: { cart: { title: "Cart" } }, fr: { cart: { title: "" } } };
 * getMessage({ catalogs, key: "cart.title", locale: "fr-CA", fallbackLocale: "en" });
 * // { message: "Cart", locale: "en" }
 *
 * @example
 * getMessage({ catalogs: { en: {} }, key: "cart.none", locale: "fr" });
 * // undefined
 *
 * @see {@link getLocaleFallbacks}
 * @see {@link createTranslator}
 */
export function getMessage({
    catalogs,
    key,
    locale,
    fallbackLocale,
}: GetMessageArgumentsType): GetMessageResultType | undefined {
    return findMessages(
        catalogs,
        key,
        listCandidates("getMessage", catalogs, locale, fallbackLocale),
    )[0];
}
