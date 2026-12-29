import { multiplyDecimal } from "./multiply-decimal.util.js";

/** The options and scale that a number skeleton stands for. */
export type NumberSkeletonType = {
    options: Intl.NumberFormatOptions;
    scale: number;
};

/** What the stems of a skeleton have said so far. */
type SkeletonStateType = {
    options: OptionsType;
    scale: number;
    groups: Set<string>;
    unitWidth: string | undefined;
    hasScale: boolean;
};

/**
 * Options as they are gathered. Some, such as `roundingMode`, are newer than
 * the `Intl` types of the ES2022 library, so they are typed loosely here.
 */
type OptionsType = Record<string, string | number | boolean>;

type StemType = [group: string, options: OptionsType];

const notations: Record<string, OptionsType> = {
    "notation-simple": { notation: "standard" },
    "compact-short": { notation: "compact", compactDisplay: "short" },
    K: { notation: "compact", compactDisplay: "short" },
    "compact-long": { notation: "compact", compactDisplay: "long" },
    KK: { notation: "compact", compactDisplay: "long" },
    scientific: { notation: "scientific" },
    E0: { notation: "scientific" },
    engineering: { notation: "engineering" },
    EE0: { notation: "engineering" },
};

const signs: [string, string, OptionsType][] = [
    ["sign-auto", "", { signDisplay: "auto" }],
    ["sign-always", "+!", { signDisplay: "always" }],
    ["sign-never", "+_", { signDisplay: "never" }],
    ["sign-except-zero", "+?", { signDisplay: "exceptZero" }],
    ["sign-negative", "+-", { signDisplay: "negative" }],
    ["sign-accounting", "()", { currencySign: "accounting" }],
    [
        "sign-accounting-always",
        "()!",
        { currencySign: "accounting", signDisplay: "always" },
    ],
    [
        "sign-accounting-except-zero",
        "()?",
        { currencySign: "accounting", signDisplay: "exceptZero" },
    ],
    [
        "sign-accounting-negative",
        "()-",
        { currencySign: "accounting", signDisplay: "negative" },
    ],
];

const otherStems: Record<string, StemType> = {
    "group-off": ["grouping", { useGrouping: false }],
    ",_": ["grouping", { useGrouping: false }],
    "group-min2": ["grouping", { useGrouping: "min2" }],
    ",?": ["grouping", { useGrouping: "min2" }],
    "group-auto": ["grouping", {}],
    "group-on-aligned": ["grouping", { useGrouping: "always" }],
    ",!": ["grouping", { useGrouping: "always" }],
    "rounding-mode-ceiling": ["rounding", { roundingMode: "ceil" }],
    "rounding-mode-floor": ["rounding", { roundingMode: "floor" }],
    "rounding-mode-down": ["rounding", { roundingMode: "trunc" }],
    "rounding-mode-up": ["rounding", { roundingMode: "expand" }],
    "rounding-mode-half-even": ["rounding", { roundingMode: "halfEven" }],
    "rounding-mode-half-down": ["rounding", { roundingMode: "halfTrunc" }],
    "rounding-mode-half-up": ["rounding", { roundingMode: "halfExpand" }],
    "precision-integer": [
        "precision",
        { minimumFractionDigits: 0, maximumFractionDigits: 0 },
    ],
};

/** What each unit width is called for a currency and for a unit. */
const unitWidths: Record<string, { currency: string; unit?: string }> = {
    narrow: { currency: "narrowSymbol", unit: "narrow" },
    short: { currency: "symbol", unit: "short" },
    "full-name": { currency: "name", unit: "long" },
    "iso-code": { currency: "code" },
};

/** What stands for "no maximum" of fraction and significant digits. */
const openFractionDigits = 20;
const openSignificantDigits = 21;

/** What ICU keeps without a precision stem; `Intl` keeps 3, or 0 for percent. */
const defaultFractionDigits = 6;

/**
 * Reads an ICU number skeleton, without its `::`, into `Intl` options, or
 * gives the reason it is refused.
 */
export function readNumberSkeleton(
    skeleton: string,
): NumberSkeletonType | string {
    const state: SkeletonStateType = {
        options: {},
        scale: 1,
        groups: new Set(),
        unitWidth: undefined,
        hasScale: false,
    };

    const tokens = skeleton
        .split(/\p{Pattern_White_Space}+/u)
        .filter((token) => token !== "");
    if (tokens.length === 0) return "The number skeleton is empty.";

    for (const token of tokens) {
        if (!readToken(state, token)) {
            return `The number skeleton part "${token.slice(0, 40)}" is not supported.`;
        }
    }

    return finishSkeleton(state);
}

/** Adds one stem and its options to the state; `false` when it cannot. */
function readToken(state: SkeletonStateType, token: string): boolean {
    const [stem = "", ...rest] = token.split("/");
    const option = rest.join("/");

    if (stem === "currency") {
        return (
            /^[A-Za-z]{3}$/.test(option) &&
            add(state, "unit", { style: "currency", currency: option })
        );
    }
    if (stem === "unit" || stem === "measure-unit") {
        // A measure unit starts with its type, as in `length-meter`.
        const unit =
            stem === "unit" ? option : option.slice(option.indexOf("-") + 1);
        return unit !== "" && add(state, "unit", { style: "unit", unit });
    }
    if (stem === "scale") return readScale(state, option);
    if (stem === "integer-width") {
        return addIntegerWidth(state, /^[*+](0+)$/.exec(option)?.[1]);
    }
    if (stem.startsWith(".") || stem.startsWith("@")) {
        return (
            (option === "" || option === "w") && readDigits(state, stem, option)
        );
    }
    if (stem === "precision-integer" && option === "w") {
        return (
            readToken(state, stem) &&
            add(state, "trailing", { trailingZeroDisplay: "stripIfInteger" })
        );
    }
    if (rest.length > 0) return false;

    return readPlainStem(state, stem);
}

/** Takes the options of a stem, unless its group was already said. */
function add(
    state: SkeletonStateType,
    group: string,
    options: OptionsType,
): boolean {
    if (state.groups.has(group)) return false;
    state.groups.add(group);
    Object.assign(state.options, options);

    return true;
}

/** Reads the factor of `scale/n`. */
function readScale(state: SkeletonStateType, text: string): boolean {
    if (state.hasScale || !/^-?\d+(\.\d+)?([Ee][+-]?\d+)?$/.test(text))
        return false;

    state.hasScale = true;
    state.scale = Number(text);

    return Number.isFinite(state.scale);
}

/** Adds the least number of integer digits. */
function addIntegerWidth(
    state: SkeletonStateType,
    zeros: string | undefined,
): boolean {
    return (
        zeros !== undefined &&
        add(state, "integer", { minimumIntegerDigits: zeros.length })
    );
}

/** Reads `.00##` fraction digits or `@@#` significant digits. */
function readDigits(
    state: SkeletonStateType,
    stem: string,
    option: string,
): boolean {
    const parts = stem.startsWith(".")
        ? /^\.(0*)(#*|[*+])$/.exec(stem)
        : /^(@+)(#*|[*+])$/.exec(stem);
    if (parts === null || stem === ".") return false;

    const [, fixed = "", optional = ""] = parts;
    const isOpen = optional === "*" || optional === "+";
    const most = fixed.length + optional.length;
    const digits: OptionsType = stem.startsWith(".")
        ? {
              minimumFractionDigits: fixed.length,
              maximumFractionDigits: isOpen
                  ? Math.max(openFractionDigits, fixed.length)
                  : most,
          }
        : {
              minimumSignificantDigits: fixed.length,
              maximumSignificantDigits: isOpen ? openSignificantDigits : most,
          };

    if (option === "w") digits.trailingZeroDisplay = "stripIfInteger";

    return add(state, "precision", digits);
}

/** Adds a stem that takes no option. */
function readPlainStem(state: SkeletonStateType, stem: string): boolean {
    if (stem.startsWith("unit-width-")) {
        const width = stem.slice("unit-width-".length);
        if (!Object.hasOwn(unitWidths, width)) return false;
        state.unitWidth = width;
        return add(state, "width", {});
    }
    if (stem === "percent" || stem === "%") {
        return add(state, "unit", { style: "percent" });
    }
    if (stem === "%x100") {
        return (
            add(state, "unit", { style: "percent" }) && readScale(state, "100")
        );
    }
    if (/^0+$/.test(stem)) return addIntegerWidth(state, stem);

    if (Object.hasOwn(notations, stem)) {
        return add(state, "notation", notations[stem]!);
    }

    const sign = signs.find(([long, short]) => stem === long || stem === short);
    if (sign !== undefined) return add(state, "sign", sign[2]);

    return Object.hasOwn(otherStems, stem) && add(state, ...otherStems[stem]!);
}

/** Settles what depends on several stems and checks the options. */
function finishSkeleton(state: SkeletonStateType): NumberSkeletonType | string {
    const { options, unitWidth } = state;
    let { scale } = state;

    if (options.style === "percent") {
        // ICU shows 0.25 as 0.25% where FormatJS shows 25%.
        if (!state.hasScale) {
            return 'The number skeleton "percent" without a scale is read two ways; use the style percent or ::%x100.';
        }
        // The percent style of `Intl` has no width; its unit `percent` does.
        if (unitWidth === "full-name") {
            return 'The number skeleton "percent" cannot write the full name; use ::unit/percent unit-width-full-name.';
        }

        // `Intl` multiplies a percent by 100 itself.
        scale = multiplyDecimal(scale, 0.01);
    }

    // `Intl` ignores accounting signs, codes and full names where they do not fit.
    // A narrow or short width is read anywhere: a number without a unit looks the
    // same with it.
    if (
        (options.currencySign !== undefined && options.style !== "currency") ||
        (unitWidth === "iso-code" && options.style !== "currency") ||
        (unitWidth === "full-name" &&
            options.style !== "currency" &&
            options.style !== "unit")
    ) {
        return "The number skeleton asks for something Intl.NumberFormat cannot do.";
    }

    if (unitWidth !== undefined) {
        const { currency, unit } = unitWidths[unitWidth]!;
        if (options.style === "currency") options.currencyDisplay = currency;
        if (options.style === "unit") options.unitDisplay = unit!;
    }

    // A compact notation and a currency have their own digits in ICU too.
    if (
        !state.groups.has("precision") &&
        options.notation !== "compact" &&
        options.style !== "currency"
    ) {
        options.maximumFractionDigits = defaultFractionDigits;
    }

    const formatOptions = options as Intl.NumberFormatOptions;
    try {
        new Intl.NumberFormat("en", formatOptions);
    } catch {
        return "The number skeleton asks for something Intl.NumberFormat cannot do.";
    }

    return { options: formatOptions, scale };
}
