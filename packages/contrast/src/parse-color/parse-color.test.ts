import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { parseColor } from "../index.js";

function createTaggedObject(tag: string): object {
    const value = Object.create(Object.create(null)) as {
        [Symbol.toStringTag]?: string;
    };
    value[Symbol.toStringTag] = tag;
    return value;
}

function createFunctionWithThrowingName(): object {
    return new Proxy(
        function parse() {
            return undefined;
        },
        {
            get(target, property, receiver) {
                if (property === "name") {
                    throw new Error("no");
                }

                return Reflect.get(target, property, receiver);
            },
        },
    );
}

function createArrayWithThrowingLength(): unknown[] {
    return new Proxy([1, 2, 3], {
        get(target, property, receiver) {
            if (property === "length") {
                throw new Error("no");
            }

            return Reflect.get(target, property, receiver);
        },
    });
}

function createObjectWithThrowingTag(): object {
    const value = Object.create(Object.create(null));
    Object.defineProperty(value, Symbol.toStringTag, {
        get() {
            throw new Error("no");
        },
    });
    return value;
}

const namedColorExpectations = `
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

describe("parseColor", () => {
    it("parses hex colors without rounding and keeps alpha as a fraction of 255", () => {
        expect(parseColor("#f00")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("#F00F")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("  #00ff00  ")).toEqual({
            red: 0,
            green: 255,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("#0000ff80")).toEqual({
            red: 0,
            green: 0,
            blue: 255,
            alpha: 128 / 255,
        });
        expect(parseColor("#abcd")).toEqual({
            red: 0xaa,
            green: 0xbb,
            blue: 0xcc,
            alpha: 0xdd / 255,
        });
        expect(parseColor("#0000")).toEqual({
            red: 0,
            green: 0,
            blue: 0,
            alpha: 0,
        });
    });

    it("rejects hex colors that are not 3, 4, 6, or 8 digits", () => {
        expect(parseColor("#")).toBeUndefined();
        expect(parseColor("#12")).toBeUndefined();
        expect(parseColor("#12345")).toBeUndefined();
        expect(parseColor("#1234567")).toBeUndefined();
        expect(parseColor("#123456789")).toBeUndefined();
        expect(parseColor("#gg0000")).toBeUndefined();
        expect(parseColor("ff0000")).toBeUndefined();
    });

    it("parses every CSS named color and transparent", () => {
        const lines = namedColorExpectations.trim().split("\n");
        expect(lines).toHaveLength(148);

        for (const line of lines) {
            const [name, hex] = line.split(" ");
            if (name === undefined || hex === undefined) {
                throw new Error(`Bad named color row: ${line}`);
            }
            expect(hex).toHaveLength(6);
            const parsed = {
                red: Number.parseInt(hex.slice(0, 2), 16),
                green: Number.parseInt(hex.slice(2, 4), 16),
                blue: Number.parseInt(hex.slice(4, 6), 16),
                alpha: 1,
            };
            expect(parseColor(name)).toEqual(parsed);
            expect(parseColor(name.toUpperCase())).toEqual(parsed);
        }

        expect(parseColor("gray")).toEqual(parseColor("grey"));
        expect(parseColor("lime")).toEqual({
            red: 0,
            green: 255,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("green")).toEqual({
            red: 0,
            green: 128,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rebeccapurple")).toEqual({
            red: 102,
            green: 51,
            blue: 153,
            alpha: 1,
        });
        expect(parseColor("transparent")).toEqual({
            red: 0,
            green: 0,
            blue: 0,
            alpha: 0,
        });
        expect(parseColor("TRANSPARENT")).toEqual(parseColor("transparent"));
    });

    it("returns undefined for keywords that are not sRGB colors", () => {
        expect(parseColor("currentcolor")).toBeUndefined();
        expect(parseColor("Canvas")).toBeUndefined();
        expect(parseColor("LinkText")).toBeUndefined();
        expect(parseColor("red blue")).toBeUndefined();
        expect(parseColor("")).toBeUndefined();
        expect(parseColor("   ")).toBeUndefined();
    });

    it("parses rgb and rgba in comma and space syntax", () => {
        expect(parseColor("rgb(255, 0, 0)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rgba(255, 0, 0, 0.5)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 0.5,
        });
        expect(parseColor("RGB(100%, 0%, 0%)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rgb(50%, 0%, 0%)")).toEqual({
            red: 127.5,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rgb(255 0 0 / 50%)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 0.5,
        });
        expect(parseColor("rgb(255 0 0 /.5)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 0.5,
        });
        expect(parseColor("rgb(255 0% 0)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rgb(+255, 0, 0)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rgb(2.55e2, 0, 0)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rgb(.5, 0, 0)")).toEqual({
            red: 0.5,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rgb(1e-2, 0, 0)")).toEqual({
            red: 0.01,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rgb(\n255,\n0,\n0\n)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
    });

    it("clamps rgb channels and alpha to the sRGB range", () => {
        expect(parseColor("rgb(300, -10, 0)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rgb(-20%, 0%, 120%)")).toEqual({
            red: 0,
            green: 0,
            blue: 255,
            alpha: 1,
        });
        expect(parseColor("rgb(0 0 0 / 2)")).toEqual({
            red: 0,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rgb(0 0 0 / -0.2)")).toEqual({
            red: 0,
            green: 0,
            blue: 0,
            alpha: 0,
        });
        expect(parseColor("rgb(0 0 0 / 150%)")).toEqual({
            red: 0,
            green: 0,
            blue: 0,
            alpha: 1,
        });
    });

    it("rejects malformed rgb colors", () => {
        expect(parseColor("rgb(255, 0%, 0)")).toBeUndefined();
        expect(parseColor("rgb(255, 0, 0 / 1)")).toBeUndefined();
        expect(parseColor("rgb(none, 0, 0)")).toBeUndefined();
        expect(parseColor("rgb(255, 0, 0,)")).toBeUndefined();
        expect(parseColor("rgb()")).toBeUndefined();
        expect(parseColor("rgb(255, 0)")).toBeUndefined();
        expect(parseColor("rgb(255)")).toBeUndefined();
        expect(parseColor("rgb(1 2 3 4)")).toBeUndefined();
        expect(parseColor("rgb(255 0)")).toBeUndefined();
        expect(parseColor("rgb(255 0 0 / 0.5 / 1)")).toBeUndefined();
        expect(parseColor("rgb(255 0 0 / )")).toBeUndefined();
        expect(parseColor("rgb(1e309, 0, 0)")).toBeUndefined();
        expect(parseColor("rgb(255, 0, 0, 0.5, 1)")).toBeUndefined();
        expect(parseColor("rgba(255 0 0, 0.5)")).toBeUndefined();
    });

    it("rejects a decimal point that is not followed by a digit", () => {
        expect(parseColor("rgb(5., 0, 0)")).toBeUndefined();
        expect(parseColor("rgb(255., 0, 0)")).toBeUndefined();
        expect(parseColor("rgb(+5., 0, 0)")).toBeUndefined();
        expect(parseColor("rgb(5.e1, 0, 0)")).toBeUndefined();
        expect(parseColor("rgb(255 0 0 / 50.%)")).toBeUndefined();
        expect(parseColor("rgb(0 0 0 / 5.)")).toBeUndefined();
        expect(parseColor("hsl(255., 100%, 50%)")).toBeUndefined();
        expect(parseColor("hsl(1.turn, 100%, 50%)")).toBeUndefined();
        expect(parseColor("hsl(1.deg, 100%, 50%)")).toBeUndefined();
        expect(parseColor("hsl(120, 100.%, 50%)")).toBeUndefined();

        expect(parseColor("rgb(5.0, 0, 0)")).toEqual({
            red: 5,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rgb(5e1, 0, 0)")).toEqual({
            red: 50,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rgb(5.0e1, 0, 0)")).toEqual({
            red: 50,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rgb(.5, 0, 0)")).toEqual({
            red: 0.5,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("rgb(255 0 0 / 50%)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 0.5,
        });
        expect(parseColor("hsl(1turn, 100%, 50%)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("hsl(1.0turn, 100%, 50%)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
    });

    it("parses hsl and hsla, wrapping the hue", () => {
        expect(parseColor("hsl(120, 100%, 50%)")).toEqual({
            red: 0,
            green: 255,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("hsl(0, 100%, 50%)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("hsl(240, 100%, 50%)")).toEqual({
            red: 0,
            green: 0,
            blue: 255,
            alpha: 1,
        });
        expect(parseColor("hsl(300, 100%, 50%)")).toEqual({
            red: 255,
            green: 0,
            blue: 255,
            alpha: 1,
        });
        expect(parseColor("hsl(180, 100%, 50%)")).toEqual({
            red: 0,
            green: 255,
            blue: 255,
            alpha: 1,
        });
        expect(parseColor("hsl(60, 100%, 50%)")).toEqual({
            red: 255,
            green: 255,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("hsl(30, 100%, 50%)")).toEqual({
            red: 255,
            green: 127.5,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("hsl(0, 0%, 50%)")).toEqual({
            red: 127.5,
            green: 127.5,
            blue: 127.5,
            alpha: 1,
        });
        expect(parseColor("hsl(0, 100%, 0%)")).toEqual({
            red: 0,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("hsl(0, 100%, 100%)")).toEqual({
            red: 255,
            green: 255,
            blue: 255,
            alpha: 1,
        });
        expect(parseColor("hsl(120 100 50)")).toEqual({
            red: 0,
            green: 255,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("hsl(0.5turn, 100%, 50%)")).toEqual({
            red: 0,
            green: 255,
            blue: 255,
            alpha: 1,
        });
        expect(parseColor("hsl(200grad 100% 50%)")).toEqual({
            red: 0,
            green: 255,
            blue: 255,
            alpha: 1,
        });
        expect(parseColor("hsla(0, 100%, 50%, .25)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 0.25,
        });
        expect(parseColor("hsl(0 100% 50% / 25%)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 0.25,
        });
        expect(parseColor("hsl(1e2, 100%, 50%)")).toEqual(
            parseColor("hsl(100, 100%, 50%)"),
        );
        expect(parseColor("hsl(.5, 100%, 50%)")).toEqual(
            parseColor("hsl(0.5, 100%, 50%)"),
        );
        expect(parseColor("hsl(2.55e2, 100%, 50%)")).toEqual(
            parseColor("hsl(255, 100%, 50%)"),
        );
        expect(parseColor("hsl(1e-2, 100%, 50%)")).toEqual(
            parseColor("hsl(0.01, 100%, 50%)"),
        );
        expect(parseColor("HSL(120DEG, 100%, 50%)")).toEqual(
            parseColor("hsl(120, 100%, 50%)"),
        );
    });

    it("wraps negative hues and clamps saturation and lightness", () => {
        expect(parseColor("hsl(-120, 100%, 50%)")).toEqual({
            red: 0,
            green: 0,
            blue: 255,
            alpha: 1,
        });
        expect(parseColor("hsl(360, 100%, 50%)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("hsl(-360, 100%, 50%)")).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(parseColor("hsl(0, -50%, 50%)")).toEqual({
            red: 127.5,
            green: 127.5,
            blue: 127.5,
            alpha: 1,
        });
        expect(parseColor("hsl(0, 100%, 150%)")).toEqual({
            red: 255,
            green: 255,
            blue: 255,
            alpha: 1,
        });
        expect(parseColor("hsl(90, 100%, 50%)")).toEqual({
            red: 127.5,
            green: 255,
            blue: 0,
            alpha: 1,
        });
    });

    it("converts a radian hue", () => {
        expect(parseColor("hsl(3.141592653589793rad, 100%, 50%)")).toEqual({
            red: 0,
            green: 255,
            blue: 255,
            alpha: 1,
        });
    });

    it("ignores only CSS whitespace around and inside a color", () => {
        const red = { red: 255, green: 0, blue: 0, alpha: 1 };
        for (const space of [" ", "\t", "\n", "\r", "\f", " \t\n"]) {
            expect(parseColor(`${space}red${space}`)).toEqual(red);
            expect(parseColor(`${space}#f00${space}`)).toEqual(red);
            expect(
                parseColor(`rgb(${space}255${space}0${space}0${space})`),
            ).toEqual(red);
            expect(parseColor(`rgb(255${space},${space}0${space},0)`)).toEqual(
                red,
            );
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
        "rejects a color with %s, which CSS does not treat as whitespace",
        (_name, space) => {
            expect(parseColor(`${space}red`)).toBeUndefined();
            expect(parseColor(`red${space}`)).toBeUndefined();
            expect(parseColor(`${space}#f00`)).toBeUndefined();
            expect(parseColor(`rgb(255${space}0${space}0)`)).toBeUndefined();
            expect(parseColor(`rgb(${space}255 0 0)`)).toBeUndefined();
            expect(parseColor(`rgb(255 0 0${space})`)).toBeUndefined();
            expect(parseColor(`rgb(255,${space}0, 0)`)).toBeUndefined();
            expect(parseColor(`rgb(255 0 0 /${space}0.5)`)).toBeUndefined();
            expect(parseColor(`hsl(0${space}100%${space}50%)`)).toBeUndefined();
        },
    );

    it("treats a non-CSS whitespace character as invalid wherever it replaces a separator", () => {
        const template = ["rgb(255", "0", "0 / 0.5)"] as const;
        fc.assert(
            fc.property(
                fc.constantFrom(
                    "\u00A0",
                    "\u000B",
                    "\uFEFF",
                    "\u2028",
                    "\u3000",
                ),
                fc.constantFrom(" ", "\t", "\n", "\r", "\f"),
                (nonCss, css) => {
                    const valid = parseColor(template.join(css));
                    expect(valid).toEqual({
                        red: 255,
                        green: 0,
                        blue: 0,
                        alpha: 0.5,
                    });
                    expect(parseColor(template.join(nonCss))).toBeUndefined();
                },
            ),
            { numRuns: 20, seed: 20261203 },
        );
    });

    it("matches the Web Platform Tests values for hsl and rgb colors", () => {
        const cases: ReadonlyArray<readonly [string, number, number, number]> =
            [
                ["hsl(120 30% 50%)", 89, 166, 89],
                ["hsl(60, 100%, 37.5%)", 191, 191, 0],
                ["hsl(780, 100%, 37.5%)", 191, 191, 0],
                ["hsl(-300, 100%, 37.5%)", 191, 191, 0],
                ["hsl(300, 50%, 50%)", 191, 64, 191],
                ["hsl(0, 0%, 12.5%)", 32, 32, 32],
                ["hsl(120 0% 50%)", 128, 128, 128],
                ["rgb(10%, 20%, 30%)", 26, 51, 77],
            ];
        for (const [input, red, green, blue] of cases) {
            const color = parseColor(input);
            expect(color).toBeDefined();
            expect(Math.round(color?.red ?? Number.NaN)).toBe(red);
            expect(Math.round(color?.green ?? Number.NaN)).toBe(green);
            expect(Math.round(color?.blue ?? Number.NaN)).toBe(blue);
        }
    });

    it("rejects a long invalid number with a trailing e without quadratic backtracking", () => {
        const startedAt = performance.now();
        expect(
            parseColor("rgb(" + "0".repeat(8000) + "e, 0, 0)"),
        ).toBeUndefined();
        expect(
            parseColor("hsl(" + "0".repeat(8000) + "e, 0%, 0%)"),
        ).toBeUndefined();
        expect(performance.now() - startedAt).toBeLessThan(50);
    });

    it("rejects malformed hsl colors and other color functions", () => {
        expect(parseColor("hsl(120, 100, 50%)")).toBeUndefined();
        expect(parseColor("hsl(120, 100%, 50)")).toBeUndefined();
        expect(parseColor("hsl(120 nope 50)")).toBeUndefined();
        expect(parseColor("hsl(1e309, 100%, 50%)")).toBeUndefined();
        expect(parseColor("rgb(0 0 0 / nope)")).toBeUndefined();
        expect(parseColor("hsl(120 100% 50% / nope)")).toBeUndefined();
        expect(parseColor("hsla(0, 100%, 50%, nope)")).toBeUndefined();
        expect(parseColor("hsl(120 100% 50% / )")).toBeUndefined();
        expect(parseColor("hsl(nope, 100%, 50%)")).toBeUndefined();
        expect(parseColor("lab(50% 0 0)")).toBeUndefined();
        expect(parseColor("oklch(0.5 0.1 30)")).toBeUndefined();
        expect(parseColor("color(srgb 1 0 0)")).toBeUndefined();
        expect(parseColor("hwb(0 0% 0%)")).toBeUndefined();
        expect(parseColor("rgb (255, 0, 0)")).toBeUndefined();
    });

    it("returns undefined for a name inherited from Object.prototype", () => {
        expect(parseColor("constructor")).toBeUndefined();
        expect(parseColor("CONSTRUCTOR")).toBeUndefined();
    });

    it.each([
        ["a Kelvin sign in a name", "blac\u212A"],
        ["a leading Kelvin sign in a name", "\u212Ahaki"],
        ["a long s in a function name", "h\u017Fl(0 100% 50%)"],
    ])("rejects %s, because CSS folds only ASCII case", (_name, value) => {
        expect(parseColor(value)).toBeUndefined();
    });

    it("returns undefined for a hue whose conversion to degrees overflows", () => {
        expect(parseColor("hsl(1e308turn 100% 50%)")).toBeUndefined();
        expect(parseColor("hsl(-1e308turn, 100%, 50%)")).toBeUndefined();
        expect(parseColor("hsl(1e308rad 100% 50%)")).toBeUndefined();
        expect(parseColor("hsl(1e309deg 100% 50%)")).toBeUndefined();
    });

    it("accepts a huge hue that stays finite in degrees", () => {
        for (const hue of ["1e308", "1e308grad", "1e305turn", "1e306rad"]) {
            const color = parseColor(`hsl(${hue} 100% 50%)`);
            expect(color).toBeDefined();
            expect(Object.values(color ?? {}).every(Number.isFinite)).toBe(
                true,
            );
        }
    });

    it("does not throw for any string", () => {
        const samples = [
            "",
            "red",
            "not a color",
            "rgb(255, 0, 0)",
            "#fff",
            "👨‍👩‍👧",
            "e\u0301",
            "مرحبا",
            "你好",
            "currentcolor",
            "oklch(1 0 0)",
        ];
        for (const sample of samples) {
            expect(() => parseColor(sample)).not.toThrow();
        }
    });

    it("throws TypeError when value is not a string", () => {
        expect(() => parseColor(1 as never)).toThrow(TypeError);
        expect(() => parseColor(1 as never)).toThrow(
            'parseColor: expected "value" to be a string, but received 1.',
        );
        expect(() => parseColor(null as never)).toThrow(/received null/);
        expect(() => parseColor(undefined as never)).toThrow(
            /received undefined/,
        );
        expect(() => parseColor(1n as never)).toThrow(/received 1n/);
        expect(() => parseColor(Symbol("hue") as never)).toThrow(
            /received Symbol\(hue\)/,
        );
        expect(() => parseColor({} as never)).toThrow(/received an object/);
        expect(() => parseColor((() => undefined) as never)).toThrow(
            /received a function/,
        );
        expect(() =>
            parseColor(function parse() {
                return undefined;
            } as never),
        ).toThrow(/received a function named parse/);
        expect(() => parseColor([1, 2, 3] as never)).toThrow(
            /received an array of length 3/,
        );
        expect(() => parseColor(new Date() as never)).toThrow(
            /received a Date/,
        );
    });
});

describe("parseColor properties", () => {
    it("round-trips every generated #rrggbb", () => {
        fc.assert(
            fc.property(
                fc.integer({ min: 0, max: 255 }),
                fc.integer({ min: 0, max: 255 }),
                fc.integer({ min: 0, max: 255 }),
                (red, green, blue) => {
                    const hex = `#${[red, green, blue]
                        .map((channel) => channel.toString(16).padStart(2, "0"))
                        .join("")}`;
                    const parsed = parseColor(hex);
                    const formatted = `#${[
                        parsed?.red,
                        parsed?.green,
                        parsed?.blue,
                    ]
                        .map((channel) =>
                            (channel ?? 0).toString(16).padStart(2, "0"),
                        )
                        .join("")}`;
                    return (
                        parsed?.red === red &&
                        parsed.green === green &&
                        parsed.blue === blue &&
                        parsed.alpha === 1 &&
                        formatted === hex
                    );
                },
            ),
            { numRuns: 40, seed: 1 },
        );
    });

    it("does not throw for any string", () => {
        fc.assert(
            fc.property(fc.string({ maxLength: 24 }), (value) => {
                parseColor(value);
                return true;
            }),
            { numRuns: 40, seed: 1 },
        );
    });
});

describe("parseColor received-value wording", () => {
    it.each([
        {
            value: new Uint8Array(2),
            received: "an Uint8Array",
            scenario: "a Uint8Array",
        },
        {
            value: createTaggedObject("Module"),
            received: "a Module",
            scenario: "a tagged object",
        },
        {
            value: createTaggedObject("URL"),
            received: "an URL",
            scenario: "a vowel-tagged object",
        },
        {
            value: Object.create(Object.create(null)),
            received: "an object",
            scenario: "a nameless object",
        },
        {
            value: createArrayWithThrowingLength(),
            received: "an object",
            scenario: "an array whose length throws",
        },
        {
            value: createFunctionWithThrowingName(),
            received: "a function",
            scenario: "a function whose name throws",
        },
        {
            value: createObjectWithThrowingTag(),
            received: "an object",
            scenario: "an object whose tag throws",
        },
    ])("names $scenario in the error message", ({ value, received }) => {
        expect(() => parseColor(value as never)).toThrow(
            new TypeError(
                `parseColor: expected "value" to be a string, but received ${received}.`,
            ),
        );
    });
});
