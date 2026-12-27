/** The yes words and the no words of one language, the main word first. */
export type LocaleWordsType = {
    /** Words that mean yes, in lower case. */
    readonly truthy: readonly string[];
    /** Words that mean no, in lower case. */
    readonly falsy: readonly string[];
};

/**
 * Yes and no words by language code, such as `fr` or `hi`.
 *
 * The first word of each list is the one `formatBoolean` writes. A second
 * spelling is one people type without the accent, such as `si` for `sí`.
 * Norwegian is listed as both `nb` and `no`.
 */
export const localeWordsByLanguage: Readonly<Record<string, LocaleWordsType>> =
    {
        ar: { truthy: ["نعم"], falsy: ["لا"] },
        bg: { truthy: ["да"], falsy: ["не"] },
        bn: { truthy: ["হ্যাঁ"], falsy: ["না"] },
        cs: { truthy: ["ano"], falsy: ["ne"] },
        da: { truthy: ["ja"], falsy: ["nej"] },
        de: { truthy: ["ja"], falsy: ["nein"] },
        el: { truthy: ["ναι"], falsy: ["όχι", "οχι"] },
        en: { truthy: ["yes"], falsy: ["no"] },
        es: { truthy: ["sí", "si"], falsy: ["no"] },
        fa: { truthy: ["بله", "آره"], falsy: ["خیر", "نه"] },
        fi: { truthy: ["kyllä"], falsy: ["ei"] },
        fr: { truthy: ["oui"], falsy: ["non"] },
        gu: { truthy: ["હા"], falsy: ["નહીં", "ના"] },
        he: { truthy: ["כן"], falsy: ["לא"] },
        hi: { truthy: ["हाँ", "हां", "जी"], falsy: ["नहीं", "ना"] },
        hr: { truthy: ["da"], falsy: ["ne"] },
        hu: { truthy: ["igen"], falsy: ["nem"] },
        id: { truthy: ["ya"], falsy: ["tidak"] },
        it: { truthy: ["sì", "si"], falsy: ["no"] },
        ja: { truthy: ["はい"], falsy: ["いいえ"] },
        kn: { truthy: ["ಹೌದು"], falsy: ["ಇಲ್ಲ", "ಅಲ್ಲ"] },
        ko: { truthy: ["네", "예"], falsy: ["아니요", "아니오"] },
        ml: { truthy: ["അതെ"], falsy: ["അല്ല", "ഇല്ല"] },
        mr: { truthy: ["हो", "होय"], falsy: ["नाही"] },
        ms: { truthy: ["ya"], falsy: ["tidak"] },
        nb: { truthy: ["ja"], falsy: ["nei"] },
        nl: { truthy: ["ja"], falsy: ["nee"] },
        no: { truthy: ["ja"], falsy: ["nei"] },
        pa: { truthy: ["ਹਾਂ"], falsy: ["ਨਹੀਂ"] },
        pl: { truthy: ["tak"], falsy: ["nie"] },
        pt: { truthy: ["sim"], falsy: ["não", "nao"] },
        ro: { truthy: ["da"], falsy: ["nu"] },
        ru: { truthy: ["да"], falsy: ["нет"] },
        sk: { truthy: ["áno", "ano"], falsy: ["nie"] },
        sv: { truthy: ["ja"], falsy: ["nej"] },
        sw: { truthy: ["ndiyo"], falsy: ["hapana"] },
        ta: { truthy: ["ஆம்"], falsy: ["இல்லை"] },
        te: { truthy: ["అవును"], falsy: ["కాదు"] },
        th: { truthy: ["ใช่"], falsy: ["ไม่", "ไม่ใช่"] },
        tr: { truthy: ["evet"], falsy: ["hayır", "hayir"] },
        uk: { truthy: ["так"], falsy: ["ні"] },
        ur: { truthy: ["ہاں"], falsy: ["نہیں"] },
        vi: { truthy: ["có"], falsy: ["không"] },
        zh: { truthy: ["是", "对", "對"], falsy: ["否", "不是"] },
    };
