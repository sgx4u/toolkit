import { describe, expect, it } from "vitest";
import { namedColorByName } from "../data/named-colors.data.js";
import { parseColor } from "./parse-color.js";

const namedColorRows = `
aliceblue f0f8ff
antiquewhite faebd7
aqua 00ffff
aquamarine 7fffd4
azure f0ffff
beige f5f5dc
bisque ffe4c4
black 000000
blanchedalmond ffebcd
blue 0000ff
blueviolet 8a2be2
brown a52a2a
burlywood deb887
cadetblue 5f9ea0
chartreuse 7fff00
chocolate d2691e
coral ff7f50
cornflowerblue 6495ed
cornsilk fff8dc
crimson dc143c
cyan 00ffff
darkblue 00008b
darkcyan 008b8b
darkgoldenrod b8860b
darkgray a9a9a9
darkgreen 006400
darkgrey a9a9a9
darkkhaki bdb76b
darkmagenta 8b008b
darkolivegreen 556b2f
darkorange ff8c00
darkorchid 9932cc
darkred 8b0000
darksalmon e9967a
darkseagreen 8fbc8f
darkslateblue 483d8b
darkslategray 2f4f4f
darkslategrey 2f4f4f
darkturquoise 00ced1
darkviolet 9400d3
deeppink ff1493
deepskyblue 00bfff
dimgray 696969
dimgrey 696969
dodgerblue 1e90ff
firebrick b22222
floralwhite fffaf0
forestgreen 228b22
fuchsia ff00ff
gainsboro dcdcdc
ghostwhite f8f8ff
gold ffd700
goldenrod daa520
gray 808080
green 008000
greenyellow adff2f
grey 808080
honeydew f0fff0
hotpink ff69b4
indianred cd5c5c
indigo 4b0082
ivory fffff0
khaki f0e68c
lavender e6e6fa
lavenderblush fff0f5
lawngreen 7cfc00
lemonchiffon fffacd
lightblue add8e6
lightcoral f08080
lightcyan e0ffff
lightgoldenrodyellow fafad2
lightgray d3d3d3
lightgreen 90ee90
lightgrey d3d3d3
lightpink ffb6c1
lightsalmon ffa07a
lightseagreen 20b2aa
lightskyblue 87cefa
lightslategray 778899
lightslategrey 778899
lightsteelblue b0c4de
lightyellow ffffe0
lime 00ff00
limegreen 32cd32
linen faf0e6
magenta ff00ff
maroon 800000
mediumaquamarine 66cdaa
mediumblue 0000cd
mediumorchid ba55d3
mediumpurple 9370db
mediumseagreen 3cb371
mediumslateblue 7b68ee
mediumspringgreen 00fa9a
mediumturquoise 48d1cc
mediumvioletred c71585
midnightblue 191970
mintcream f5fffa
mistyrose ffe4e1
moccasin ffe4b5
navajowhite ffdead
navy 000080
oldlace fdf5e6
olive 808000
olivedrab 6b8e23
orange ffa500
orangered ff4500
orchid da70d6
palegoldenrod eee8aa
palegreen 98fb98
paleturquoise afeeee
palevioletred db7093
papayawhip ffefd5
peachpuff ffdab9
peru cd853f
pink ffc0cb
plum dda0dd
powderblue b0e0e6
purple 800080
rebeccapurple 663399
red ff0000
rosybrown bc8f8f
royalblue 4169e1
saddlebrown 8b4513
salmon fa8072
sandybrown f4a460
seagreen 2e8b57
seashell fff5ee
sienna a0522d
silver c0c0c0
skyblue 87ceeb
slateblue 6a5acd
slategray 708090
slategrey 708090
snow fffafa
springgreen 00ff7f
steelblue 4682b4
tan d2b48c
teal 008080
thistle d8bfd8
tomato ff6347
turquoise 40e0d0
violet ee82ee
wheat f5deb3
white ffffff
whitesmoke f5f5f5
yellow ffff00
yellowgreen 9acd32
`;

/** Builds the result `parseColor` gives for a color: its channels and an alpha, 1 unless given. */
function color(red: number, green: number, blue: number, alpha = 1) {
    return { red, green, blue, alpha };
}

/** Expects a string to parse to channels within half a step of the expected ones. */
function expectChannelsNear(
    value: string,
    expected: readonly [number, number, number],
): void {
    const parsed = parseColor(value);
    expect(parsed, value).toBeDefined();
    expect(parsed!.red).toBeCloseTo(expected[0], 0);
    expect(parsed!.green).toBeCloseTo(expected[1], 0);
    expect(parsed!.blue).toBeCloseTo(expected[2], 0);
}

describe("parseColor", () => {
    describe("hex colors", () => {
        it("reads 3, 4, 6 and 8 digits in any letter case", () => {
            expect(parseColor("#f00")).toEqual(color(255, 0, 0));
            expect(parseColor("#F00F")).toEqual(color(255, 0, 0));
            expect(parseColor("#00ff00")).toEqual(color(0, 255, 0));
            expect(parseColor("#abcd")).toEqual(
                color(0xaa, 0xbb, 0xcc, 0xdd / 255),
            );
            expect(parseColor("#0000ff80")).toEqual(
                color(0, 0, 255, 128 / 255),
            );
            expect(parseColor("#0000")).toEqual(color(0, 0, 0, 0));
        });

        it("reads the largest and smallest 8 digit colors", () => {
            expect(parseColor("#ffffffff")).toEqual(color(255, 255, 255));
            expect(parseColor("#00000000")).toEqual(color(0, 0, 0, 0));
        });

        it("ignores CSS whitespace around the color", () => {
            expect(parseColor("  #00ff00\t\n")).toEqual(color(0, 255, 0));
        });

        it("rejects a hex color with another digit count or a bad digit", () => {
            for (const value of [
                "#",
                "#12",
                "#12345",
                "#1234567",
                "#123456789",
                "#gg0000",
                "ff0000",
            ]) {
                expect(parseColor(value), value).toBeUndefined();
            }
        });
    });

    describe("named colors", () => {
        it("reads all 148 names in lower and upper case", () => {
            const rows = namedColorRows.trim().split("\n");
            expect(rows).toHaveLength(148);
            expect(Object.keys(namedColorByName)).toHaveLength(148);

            for (const row of rows) {
                const [name, hex] = row.split(" ") as [string, string];
                const expected = color(
                    Number.parseInt(hex.slice(0, 2), 16),
                    Number.parseInt(hex.slice(2, 4), 16),
                    Number.parseInt(hex.slice(4, 6), 16),
                );
                expect(parseColor(name), name).toEqual(expected);
                expect(parseColor(name.toUpperCase()), name).toEqual(expected);
            }
        });

        it("reads transparent as a fully see-through black", () => {
            expect(parseColor("transparent")).toEqual(color(0, 0, 0, 0));
            expect(parseColor("TRANSPARENT")).toEqual(color(0, 0, 0, 0));
        });

        it("rejects keywords that are not fixed sRGB colors", () => {
            for (const value of [
                "currentcolor",
                "Canvas",
                "LinkText",
                "none",
                "red blue",
                "",
                "   ",
                "constructor",
                "CONSTRUCTOR",
            ]) {
                expect(parseColor(value), value).toBeUndefined();
            }
        });
    });

    describe("rgb and rgba", () => {
        it("reads comma and space syntax", () => {
            expect(parseColor("rgb(255, 0, 0)")).toEqual(color(255, 0, 0));
            expect(parseColor("rgba(255, 0, 0, 0.5)")).toEqual(
                color(255, 0, 0, 0.5),
            );
            expect(parseColor("rgba(255 0 0 / 50%)")).toEqual(
                color(255, 0, 0, 0.5),
            );
            expect(parseColor("rgb(255, 0, 0, 50%)")).toEqual(
                color(255, 0, 0, 0.5),
            );
            expect(parseColor("hsla(0, 100%, 50%, 50%)")).toEqual(
                color(255, 0, 0, 0.5),
            );
            expect(parseColor("RGB(255 0 0)")).toEqual(color(255, 0, 0));
            expect(parseColor("rgb(255 0 0 / 50%)")).toEqual(
                color(255, 0, 0, 0.5),
            );
            expect(parseColor("rgb(255 0 0 /.5)")).toEqual(
                color(255, 0, 0, 0.5),
            );
            expect(parseColor("rgb(255 0% 0)")).toEqual(color(255, 0, 0));
        });

        it("reads percentages without rounding", () => {
            expect(parseColor("rgb(100%, 0%, 0%)")).toEqual(color(255, 0, 0));
            expect(parseColor("rgb(50%, 0%, 0%)")).toEqual(color(127.5, 0, 0));
        });

        it("reads signs, fractions and exponents", () => {
            expect(parseColor("rgb(+255, 0, 0)")).toEqual(color(255, 0, 0));
            expect(parseColor("rgb(2.55e2, 0, 0)")).toEqual(color(255, 0, 0));
            expect(parseColor("rgb(.5, 0, 0)")).toEqual(color(0.5, 0, 0));
            expect(parseColor("rgb(1e-2, 0, 0)")).toEqual(color(0.01, 0, 0));
            expect(parseColor("rgb(5.0e1, 0, 0)")).toEqual(color(50, 0, 0));
        });

        it("clamps channels and alpha", () => {
            expect(parseColor("rgb(300, -10, 0)")).toEqual(color(255, 0, 0));
            expect(parseColor("rgb(-20%, 0%, 120%)")).toEqual(color(0, 0, 255));
            expect(parseColor("rgb(0 0 0 / 2)")).toEqual(color(0, 0, 0, 1));
            expect(parseColor("rgb(0 0 0 / -0.2)")).toEqual(color(0, 0, 0, 0));
            expect(parseColor("rgb(0 0 0 / 150%)")).toEqual(color(0, 0, 0, 1));
        });

        it("mixes numbers and percentages only in space syntax", () => {
            expect(parseColor("rgb(255, 0%, 0)")).toBeUndefined();
            expect(parseColor("rgb(100%, 0%, 0)")).toBeUndefined();
            expect(parseColor("rgb(100%, 0, 0%)")).toBeUndefined();
        });

        it("rejects bodies that are not three channels and an optional alpha", () => {
            for (const value of [
                "rgb()",
                "rgb(   )",
                "rgb(255, 0)",
                "rgb(255)",
                "rgb(255 0)",
                "rgb(1 2 3 4)",
                "rgb(255, 0, 0,)",
                "rgb(255, 0, 0, 0.5, 1)",
                "rgb(255, 0, 0 / 1)",
                "rgba(255 0 0, 0.5)",
                "rgb(255 0 0 / 0.5 / 1)",
                "rgb(255 0 0 / )",
                "rgb(255 0 0 / 0.5 0.5)",
                "rgb (255, 0, 0)",
            ]) {
                expect(parseColor(value), value).toBeUndefined();
            }
        });

        it("rejects values that are not numbers", () => {
            for (const value of [
                "rgb(none, 0, 0)",
                "rgb(0 0 0 / nope)",
                "rgb(%, 0, 0)",
                "rgb(1e309, 0, 0)",
                "rgb(1e309% 0 0)",
                "rgb(255 0 0 / 1e309)",
            ]) {
                expect(parseColor(value), value).toBeUndefined();
            }
        });

        it("rejects a decimal point without a digit after it", () => {
            for (const value of [
                "rgb(5., 0, 0)",
                "rgb(+5., 0, 0)",
                "rgb(5.e1, 0, 0)",
                "rgb(255 0 0 / 50.%)",
                "rgb(0 0 0 / 5.)",
                "hsl(255., 100%, 50%)",
                "hsl(1.turn, 100%, 50%)",
                "hsl(120, 100.%, 50%)",
            ]) {
                expect(parseColor(value), value).toBeUndefined();
            }
        });

        it("rejects a long invalid number fast", () => {
            expect(
                parseColor(`rgb(${"0".repeat(8000)}e, 0, 0)`),
            ).toBeUndefined();
            expect(
                parseColor(`hsl(${"0".repeat(8000)}e, 0%, 0%)`),
            ).toBeUndefined();
        });
    });

    describe("hsl and hsla", () => {
        it("reads the primary and secondary hues", () => {
            expect(parseColor("hsl(0, 100%, 50%)")).toEqual(color(255, 0, 0));
            expect(parseColor("hsl(60, 100%, 50%)")).toEqual(
                color(255, 255, 0),
            );
            expect(parseColor("hsl(120, 100%, 50%)")).toEqual(color(0, 255, 0));
            expect(parseColor("hsl(180, 100%, 50%)")).toEqual(
                color(0, 255, 255),
            );
            expect(parseColor("hsl(240, 100%, 50%)")).toEqual(color(0, 0, 255));
            expect(parseColor("hsl(300, 100%, 50%)")).toEqual(
                color(255, 0, 255),
            );
            expect(parseColor("hsl(30, 100%, 50%)")).toEqual(
                color(255, 127.5, 0),
            );
            expect(parseColor("hsl(90, 100%, 50%)")).toEqual(
                color(127.5, 255, 0),
            );
        });

        it("reads grays, black and white", () => {
            expect(parseColor("hsl(0, 0%, 50%)")).toEqual(
                color(127.5, 127.5, 127.5),
            );
            expect(parseColor("hsl(0, 100%, 0%)")).toEqual(color(0, 0, 0));
            expect(parseColor("hsl(0, 100%, 100%)")).toEqual(
                color(255, 255, 255),
            );
        });

        it("reads comma and space syntax, with an alpha", () => {
            expect(parseColor("hsla(0, 100%, 50%, .25)")).toEqual(
                color(255, 0, 0, 0.25),
            );
            expect(parseColor("hsla(0 100% 50% / 25%)")).toEqual(
                color(255, 0, 0, 0.25),
            );
            expect(parseColor("hsl(0 100% 50% / 25%)")).toEqual(
                color(255, 0, 0, 0.25),
            );
            expect(parseColor("HSL(120 100 50)")).toEqual(color(0, 255, 0));
        });

        it("reads the hue units and wraps the hue", () => {
            const red = color(255, 0, 0);
            const cyan = color(0, 255, 255);
            expect(parseColor("hsl(1turn, 100%, 50%)")).toEqual(red);
            expect(parseColor("hsl(0.5turn, 100%, 50%)")).toEqual(cyan);
            expect(parseColor("hsl(200grad 100% 50%)")).toEqual(cyan);
            expect(parseColor("hsl(3.141592653589793rad, 100%, 50%)")).toEqual(
                cyan,
            );
            expect(parseColor("HSL(180DEG, 100%, 50%)")).toEqual(cyan);
            expect(parseColor("hsl(-120, 100%, 50%)")).toEqual(
                color(0, 0, 255),
            );
            expect(parseColor("hsl(360, 100%, 50%)")).toEqual(red);
            expect(parseColor("hsl(-360, 100%, 50%)")).toEqual(red);
            expect(parseColor("hsl(780, 100%, 37.5%)")).toEqual(
                parseColor("hsl(60, 100%, 37.5%)"),
            );
        });

        it("matches known CSS values", () => {
            expectChannelsNear("hsl(120 30% 50%)", [89, 166, 89]);
            expectChannelsNear("hsl(60, 100%, 37.5%)", [191, 191, 0]);
            expectChannelsNear("hsl(-300, 100%, 37.5%)", [191, 191, 0]);
            expectChannelsNear("hsl(300, 50%, 50%)", [191, 64, 191]);
            expectChannelsNear("hsl(0, 0%, 12.5%)", [32, 32, 32]);
        });

        it("clamps a saturation and a lightness to 0% to 100%", () => {
            expect(parseColor("hsl(0, -50%, 50%)")).toEqual(
                color(127.5, 127.5, 127.5),
            );
            expect(parseColor("hsl(0 200% 25%)")).toEqual(color(127.5, 0, 0));
            expect(parseColor("hsl(0 1000 25)")).toEqual(color(127.5, 0, 0));
            expect(parseColor("hsl(0 150% 40%)")).toEqual(color(204, 0, 0));
            expect(parseColor("hsl(0 100% -50%)")).toEqual(color(0, 0, 0));
            expect(parseColor("hsl(0 256% 150%)")).toEqual(
                color(255, 255, 255),
            );
        });

        it("needs percentages for saturation and lightness in comma syntax", () => {
            expect(parseColor("hsl(120, 100, 50%)")).toBeUndefined();
            expect(parseColor("hsl(120, 100%, 50)")).toBeUndefined();
        });

        it("rejects values that are not numbers", () => {
            for (const value of [
                "hsl(120 nope 50)",
                "hsl(nope, 100%, 50%)",
                "hsl(120 100% nope)",
                "hsl(1e309, 100%, 50%)",
                "hsl(120 100% 50% / nope)",
                "hsl(120 100% 50% / )",
                "hsla(0, 100%, 50%, nope)",
            ]) {
                expect(parseColor(value), value).toBeUndefined();
            }
        });

        it("clamps a huge saturation and lightness like any other", () => {
            expect(parseColor("hsl(0 1e308% 1e308%)")).toEqual(
                color(255, 255, 255),
            );
            expect(parseColor("hsl(0, 1e308%, -1e308%)")).toEqual(
                color(0, 0, 0),
            );
        });

        it("rejects a hue that overflows when it becomes degrees", () => {
            for (const value of [
                "hsl(1e308turn 100% 50%)",
                "hsl(-1e308turn, 100%, 50%)",
                "hsl(1e308rad 100% 50%)",
                "hsl(1e309deg 100% 50%)",
            ]) {
                expect(parseColor(value), value).toBeUndefined();
            }
        });

        it("reads a huge hue that stays finite in degrees", () => {
            for (const hue of ["1e308", "1e308grad", "1e305turn", "1e306rad"]) {
                const parsed = parseColor(`hsl(${hue} 100% 50%)`);
                expect(parsed, hue).toBeDefined();
                expect(Object.values(parsed!).every(Number.isFinite)).toBe(
                    true,
                );
            }
        });
    });

    describe("oklch", () => {
        it("reads white and black", () => {
            expectChannelsNear("oklch(1 0 0)", [255, 255, 255]);
            expectChannelsNear("oklch(100% 0% 0)", [255, 255, 255]);
            expect(parseColor("oklch(0 0 0)")).toEqual(color(0, 0, 0));
        });

        it("reads known colors", () => {
            expectChannelsNear("oklch(0.627955 0.257683 29.2339)", [255, 0, 0]);
            expectChannelsNear("oklch(0.637 0.237 25.331)", [251, 44, 54]);
            expectChannelsNear("oklch(0.5 0.1 30 / 50%)", [148, 75, 64]);
            expect(parseColor("oklch(0.5 0.1 30 / 50%)")?.alpha).toBe(0.5);
        });

        it("reads a percentage chroma as 0.4 at 100%", () => {
            expect(parseColor("oklch(50% 25% 120deg)")).toEqual(
                parseColor("oklch(0.5 0.1 120)"),
            );
        });

        it("reads the hue like hsl and wraps it", () => {
            const expected = parseColor("oklch(0.5 0.1 90)");
            expect(parseColor("oklch(0.5 0.1 0.25turn)")).toEqual(expected);
            expect(parseColor("oklch(0.5 0.1 100grad)")).toEqual(expected);
            expectChannelsNear(`oklch(0.5 0.1 ${Math.PI / 2}rad)`, [
                expected!.red,
                expected!.green,
                expected!.blue,
            ]);
            expectChannelsNear("OKLCH(0.5 0.1 450DEG)", [
                expected!.red,
                expected!.green,
                expected!.blue,
            ]);
        });

        it("clamps the lightness and counts a negative chroma as 0", () => {
            expect(parseColor("oklch(2 0 0)")).toEqual(
                parseColor("oklch(1 0 0)"),
            );
            expect(parseColor("oklch(-1 0 0)")).toEqual(color(0, 0, 0));
            expect(parseColor("oklch(0.5 -0.1 30)")).toEqual(
                parseColor("oklch(0.5 0 30)"),
            );
        });

        it("clips a color outside the sRGB range per channel", () => {
            const parsed = parseColor("oklch(0.7 0.4 150)");
            expect(parsed?.red).toBe(0);
            expect(parsed?.green).toBeGreaterThan(200);
        });

        it("rejects commas, a missing part and values that are not numbers", () => {
            for (const value of [
                "oklch(0.5, 0.1, 30)",
                "oklch(0.5 0.1)",
                "oklch(0.5 0.1 30 0.2)",
                "oklch(none 0.1 30)",
                "oklch(0.5 none 30)",
                "oklch(0.5 0.1 none)",
                "oklch(0.5 0.1 30 / )",
                "oklch(0.5 0.1 30 / nope)",
                "oklch(0.5 1e309 30)",
                "oklch(0.5 0.1 1e308turn)",
            ]) {
                expect(parseColor(value), value).toBeUndefined();
            }
        });

        it("rejects a chroma that overflows the conversion", () => {
            expect(parseColor("oklch(0.5 1e308 90)")).toBeUndefined();
        });
    });

    describe("oklab", () => {
        it("reads white and black", () => {
            expectChannelsNear("oklab(1 0 0)", [255, 255, 255]);
            expect(parseColor("oklab(0 0 0)")).toEqual(color(0, 0, 0));
        });

        it("reads numbers, percentages and an alpha", () => {
            expectChannelsNear("oklab(0.5 0.1 -0.1)", [129, 69, 154]);
            expect(parseColor("oklab(50% 25% -25%)")).toEqual(
                parseColor("oklab(0.5 0.1 -0.1)"),
            );
            expect(parseColor("OKLAB(0.5 0.1 -0.1 / 25%)")?.alpha).toBe(0.25);
        });

        it("clamps the lightness only", () => {
            expect(parseColor("oklab(2 0 0)")).toEqual(
                parseColor("oklab(1 0 0)"),
            );
            expect(parseColor("oklab(-1 0 0)")).toEqual(color(0, 0, 0));
        });

        it("rejects commas, a missing part and values that are not numbers", () => {
            for (const value of [
                "oklab(0.5, 0.1, -0.1)",
                "oklab(0.5 0.1)",
                "oklab(0.5 0.1 -0.1 0.2)",
                "oklab(0.5 0.1 -0.1deg)",
                "oklab(0.5 none 0.1)",
                "oklab(0.5 0.1 / 0.5)",
            ]) {
                expect(parseColor(value), value).toBeUndefined();
            }
        });

        it("rejects an a and b that overflow the conversion", () => {
            expect(parseColor("oklab(0.5 1e308 1e308)")).toBeUndefined();
            expect(parseColor("oklab(0.5 1e308 -1e308)")).toBeUndefined();
        });
    });

    describe("whitespace and characters", () => {
        it("ignores the five CSS whitespace characters everywhere", () => {
            const red = color(255, 0, 0);
            for (const space of [" ", "\t", "\n", "\r", "\f", " \t\n"]) {
                expect(parseColor(`${space}red${space}`)).toEqual(red);
                expect(parseColor(`${space}#f00${space}`)).toEqual(red);
                expect(
                    parseColor(`rgb(${space}255${space}0${space}0${space})`),
                ).toEqual(red);
                expect(
                    parseColor(`rgb(255${space},${space}0${space},0)`),
                ).toEqual(red);
                expect(
                    parseColor(`rgb(255 0 0${space}/${space}0.5${space})`),
                ).toEqual({ ...red, alpha: 0.5 });
            }
        });

        it.each([
            ["a no-break space", "\u00A0"],
            ["a vertical tab", "\u000B"],
            ["a byte order mark", "\uFEFF"],
            ["a line separator", "\u2028"],
            ["an em space", "\u2003"],
            ["an ogham space mark", "\u1680"],
            ["an ideographic space", "\u3000"],
        ])(
            "rejects %s, which CSS does not treat as whitespace",
            (_name, space) => {
                expect(parseColor(`${space}red`)).toBeUndefined();
                expect(parseColor(`red${space}`)).toBeUndefined();
                expect(parseColor(`${space}#f00`)).toBeUndefined();
                expect(
                    parseColor(`rgb(255${space}0${space}0)`),
                ).toBeUndefined();
                expect(parseColor(`rgb(255,${space}0, 0)`)).toBeUndefined();
                expect(
                    parseColor(`hsl(0${space}100%${space}50%)`),
                ).toBeUndefined();
                expect(
                    parseColor(`oklab(0.5${space}0${space}0)`),
                ).toBeUndefined();
            },
        );

        it.each([
            ["a Kelvin sign in a name", "blac\u212A"],
            ["a long s in a function name", "h\u017Fl(0 100% 50%)"],
            ["a non-ASCII letter in a hex color", "#f0\u0660"],
            ["an emoji", "👨‍👩‍👧"],
        ])("rejects %s, because CSS folds only ASCII case", (_name, value) => {
            expect(parseColor(value)).toBeUndefined();
        });
    });

    it("rejects color spaces and functions it does not read", () => {
        for (const value of [
            "hwb(0 0% 0%)",
            "lab(50% 0 0)",
            "lch(50% 0 0)",
            "color(srgb 1 0 0)",
            "color-mix(in srgb, red, blue)",
            "var(--color)",
            "(red)",
            "rgb(255, 0, 0",
        ]) {
            expect(parseColor(value), value).toBeUndefined();
        }
    });
});
