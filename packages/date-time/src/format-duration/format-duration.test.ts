import { describe, expect, it } from "vitest";
import { formatDuration } from "./format-duration.js";

describe("formatDuration", () => {
    it("writes a long English list by default", () => {
        expect(
            formatDuration({
                duration: { hours: 1, minutes: 30 },
                locale: "en",
            }),
        ).toBe("1 hour, 30 minutes");
        expect(
            formatDuration({
                duration: { hours: 1, minutes: 30 },
                locale: "en",
                style: "long",
            }),
        ).toBe("1 hour, 30 minutes");
        expect(formatDuration({ duration: { hours: -1 }, locale: "en" })).toBe(
            "-1 hour",
        );
        expect(formatDuration({ duration: {}, locale: "en" })).toBe(
            "0 seconds",
        );
    });

    it("shortens the units and uses a clock for digital style", () => {
        expect(
            formatDuration({
                duration: { hours: 1, minutes: 30 },
                locale: "en",
                style: "short",
            }),
        ).toBe("1 hr, 30 min");
        const digital = formatDuration({
            duration: { hours: 1, minutes: 2, seconds: 3 },
            style: "digital",
        });
        expect(digital).toBe("01:02:03");
        expect(
            formatDuration({
                duration: { days: 366 },
                locale: "en",
                style: "long",
            }),
        ).toBe("366 days");
    });

    it("returns undefined for a value that is not a duration", () => {
        expect(
            formatDuration({ duration: { hours: 1, days: -1 } }),
        ).toBeUndefined();
    });
});

describe("formatDuration with Intl.DurationFormat available", () => {
    function installDurationFormat(
        DurationFormat: new (
            locale?: string,
            formatOptions?: { style?: string },
        ) => { format: (value: unknown) => string },
    ): () => void {
        const original = Object.getOwnPropertyDescriptor(
            Intl,
            "DurationFormat",
        );
        Object.defineProperty(Intl, "DurationFormat", {
            value: DurationFormat,
            configurable: true,
            writable: true,
        });
        return () => {
            if (original === undefined) {
                Reflect.deleteProperty(Intl, "DurationFormat");
            } else {
                Object.defineProperty(Intl, "DurationFormat", original);
            }
        };
    }

    it("does not ask the runtime formatter for zero or a negative duration", () => {
        const restore = installDurationFormat(
            class {
                format(): string {
                    return "";
                }
            },
        );
        try {
            expect(formatDuration({ duration: {}, locale: "en" })).toBe(
                "0 seconds",
            );
            expect(
                formatDuration({
                    duration: { days: -1, hours: -2 },
                    locale: "en",
                }),
            ).toBe("-1 day, -2 hours");
        } finally {
            restore();
        }
    });

    it("uses the runtime formatter when it works", () => {
        const restore = installDurationFormat(
            class {
                format(): string {
                    return "runtime text";
                }
            },
        );
        try {
            expect(
                formatDuration({ duration: { hours: 1 }, locale: "en" }),
            ).toBe("runtime text");
        } finally {
            restore();
        }
    });

    it("falls back when the runtime formatter throws", () => {
        const restore = installDurationFormat(
            class {
                format(): string {
                    throw new RangeError("unsupported");
                }
            },
        );
        try {
            expect(
                formatDuration({ duration: { hours: 1 }, locale: "en" }),
            ).toBe("1 hour");
        } finally {
            restore();
        }
    });
});

describe("formatDuration digital style", () => {
    it("writes the same ASCII clock in every locale", () => {
        const duration = { hours: 1, minutes: 5, seconds: 9 };

        for (const locale of ["en", "ar-EG", "fa", "de", "hi-IN-u-nu-deva"]) {
            expect(formatDuration({ duration, style: "digital", locale })).toBe(
                "01:05:09",
            );
        }
        expect(
            formatDuration({ duration: {}, style: "digital", locale: "ar-EG" }),
        ).toBe("00:00:00");
        expect(
            formatDuration({
                duration: { hours: 1, milliseconds: 5 },
                style: "digital",
            }),
        ).toBe("01:00:00.005");
        expect(
            formatDuration({
                duration: { hours: -1, minutes: -5 },
                style: "digital",
            }),
        ).toBe("-01:05:00");
    });

    it("has no clock for years or months", () => {
        expect(
            formatDuration({ duration: { months: 1 }, style: "digital" }),
        ).toBeUndefined();
    });
});

describe("formatDuration options and fractions", () => {
    it("returns undefined for an unusable locale", () => {
        expect(
            formatDuration({
                duration: { hours: 1 },
                locale: "not a locale!!",
            }),
        ).toBeUndefined();
    });

    it("shows a fraction of a second in the digital style", () => {
        expect(
            formatDuration({ duration: { seconds: 1.5 }, style: "digital" }),
        ).toBe("00:00:01.500");
        expect(
            formatDuration({ duration: { seconds: 2 }, style: "digital" }),
        ).toBe("00:00:02");
    });
});

describe("formatDuration zero and negative durations", () => {
    it("writes zero as 0 seconds", () => {
        expect(formatDuration({ duration: {}, locale: "en" })).toBe(
            "0 seconds",
        );
        expect(formatDuration({ duration: { hours: 0 }, locale: "en" })).toBe(
            "0 seconds",
        );
    });

    it("signs each negative unit", () => {
        expect(
            formatDuration({ duration: { days: -1, hours: -2 }, locale: "en" }),
        ).toBe("-1 day, -2 hours");
    });

    it.each(["ar", "he", "so", "fa", "sv"])(
        "keeps the sign of a unit that %s writes without a number",
        (locale) => {
            const minus = new Intl.NumberFormat(locale)
                .formatToParts(-1)
                .find(({ type }) => type === "minusSign")?.value as string;
            for (const unit of ["years", "days", "hours", "minutes"]) {
                for (const style of ["long", "short", "narrow"] as const) {
                    for (const amount of [1, 2, 3]) {
                        const text = formatDuration({
                            duration: { [unit]: -amount },
                            locale,
                            style,
                        }) as string;
                        expect(text.split(minus)).toHaveLength(2);
                    }
                }
            }
            expect(
                formatDuration({
                    duration: { hours: -1, minutes: -2 },
                    locale,
                })?.split(minus),
            ).toHaveLength(3);
        },
    );

    it("does not change a frozen duration", () => {
        const duration = Object.freeze({ hours: 1, minutes: 30 });

        expect(formatDuration({ duration, locale: "en" })).toBe(
            "1 hour, 30 minutes",
        );
        expect(duration).toEqual({ hours: 1, minutes: 30 });
    });

    it("takes the duration itself", () => {
        expect(formatDuration({ hours: 1, minutes: 30 })).toBe(
            formatDuration({ duration: { hours: 1, minutes: 30 } }),
        );
    });
});
