import { describe, expect, it } from "vitest";
import { getDoubleMetaphone } from "./get-double-metaphone.js";

// The codes are the ones the published algorithm gives.
describe("getDoubleMetaphone published codes", () => {
    it.each([
        { text: "Robert", primary: "RPRT", secondary: "RPRT" },
        { text: "Rupert", primary: "RPRT", secondary: "RPRT" },
        { text: "Hubble", primary: "HPL", secondary: "HPL" },
        { text: "Ladd", primary: "LT", secondary: "LT" },
        { text: "Button", primary: "PTN", secondary: "PTN" },
        { text: "Egg", primary: "AK", secondary: "AK" },
        { text: "Apple", primary: "APL", secondary: "APL" },
        { text: "Campbell", primary: "KMPL", secondary: "KMPL" },
        { text: "Photo", primary: "FT", secondary: "FT" },
        { text: "Queen", primary: "KN", secondary: "KN" },
        { text: "Hammer", primary: "HMR", secondary: "HMR" },
        { text: "Hannah", primary: "HN", secondary: "HN" },
        { text: "Ahab", primary: "AHP", secondary: "AHP" },
        { text: "Barry", primary: "PR", secondary: "PR" },
        { text: "Boss", primary: "PS", secondary: "PS" },
        { text: "Hiss", primary: "HS", secondary: "HS" },
        { text: "Aerial", primary: "ARL", secondary: "ARL" },
        { text: "Yale", primary: "AL", secondary: "AL" },
    ])("encodes $text by the rules for plain letters", ({ text, ...codes }) => {
        expect(getDoubleMetaphone(text)).toEqual(codes);
    });

    it.each([
        { text: "Knight", primary: "NT", secondary: "NT" },
        { text: "Gnome", primary: "NM", secondary: "NM" },
        { text: "Pneumonia", primary: "NMN", secondary: "NMN" },
        { text: "Psychology", primary: "SXLJ", secondary: "SKLK" },
        { text: "Write", primary: "RT", secondary: "RT" },
        { text: "Xavier", primary: "SF", secondary: "SFR" },
        { text: "Whale", primary: "AL", secondary: "AL" },
        { text: "Why", primary: "A", secondary: "A" },
    ])(
        "encodes $text by the rules for silent and changed first letters",
        ({ text, ...codes }) => {
            expect(getDoubleMetaphone(text)).toEqual(codes);
        },
    );

    it.each([
        { text: "Bacher", primary: "PKR", secondary: "PKR" },
        { text: "Achilles", primary: "AXLS", secondary: "AKLS" },
        { text: "Caesar", primary: "SSR", secondary: "SSR" },
        { text: "Chianti", primary: "KNT", secondary: "KNT" },
        { text: "Michael", primary: "MKL", secondary: "MXL" },
        { text: "Chemistry", primary: "KMST", secondary: "KMST" },
        { text: "Chore", primary: "XR", secondary: "XR" },
        { text: "Architect", primary: "ARKT", secondary: "ARKT" },
        { text: "Wachtler", primary: "AKTL", secondary: "FKTL" },
        { text: "Bach", primary: "PK", secondary: "PK" },
        { text: "Tichner", primary: "TXNR", secondary: "TKNR" },
        { text: "Church", primary: "XRX", secondary: "XRK" },
        { text: "McHugh", primary: "MK", secondary: "MK" },
        { text: "Czerny", primary: "SRN", secondary: "XRN" },
        { text: "Filipowicz", primary: "FLPT", secondary: "FLPF" },
        { text: "Focaccia", primary: "FKX", secondary: "FKX" },
        { text: "McClellan", primary: "MKLL", secondary: "MKLL" },
        { text: "McCeney", primary: "MKSN", secondary: "MKSN" },
        { text: "Accident", primary: "AKST", secondary: "AKST" },
        { text: "Success", primary: "SKSS", secondary: "SKSS" },
        { text: "Bertucci", primary: "PRTX", secondary: "PRTX" },
        { text: "Bacchus", primary: "PKS", secondary: "PKS" },
        { text: "Back", primary: "PK", secondary: "PK" },
        { text: "Social", primary: "SSL", secondary: "SXL" },
        { text: "Cell", primary: "SL", secondary: "SL" },
        { text: "Cook", primary: "KK", secondary: "KK" },
        { text: "Mac Caffrey", primary: "MKFR", secondary: "MKFR" },
        { text: "François", primary: "FRNS", secondary: "FRNS" },
        { text: "Franc\u0327ois", primary: "FRNS", secondary: "FRNS" },
    ])("encodes $text by the rules for C", ({ text, ...codes }) => {
        expect(getDoubleMetaphone(text)).toEqual(codes);
    });

    it.each([
        { text: "Edge", primary: "AJ", secondary: "AJ" },
        { text: "Edgar", primary: "ATKR", secondary: "ATKR" },
        { text: "Ghislane", primary: "JLN", secondary: "JLN" },
        { text: "Ghost", primary: "KST", secondary: "KST" },
        { text: "Hugh", primary: "H", secondary: "H" },
        { text: "Laugh", primary: "LF", secondary: "LF" },
        { text: "Night", primary: "NT", secondary: "NT" },
        { text: "Daughter", primary: "TTR", secondary: "TTR" },
        { text: "Burgh", primary: "PRK", secondary: "PRK" },
        { text: "Agnes", primary: "AKNS", secondary: "ANS" },
        { text: "Cagney", primary: "KKN", secondary: "KKN" },
        { text: "Wagner", primary: "AKNR", secondary: "FKNR" },
        { text: "Signal", primary: "SNL", secondary: "SKNL" },
        { text: "Straight", primary: "STRT", secondary: "STRT" },
        { text: "Vaughn", primary: "FKN", secondary: "FKN" },
        { text: "Tagliaro", primary: "TKLR", secondary: "TLR" },
        { text: "Gerald", primary: "KRLT", secondary: "JRLT" },
        { text: "Gyro", primary: "KR", secondary: "JR" },
        { text: "Danger", primary: "TNJR", secondary: "TNKR" },
        { text: "Singer", primary: "SNKR", secondary: "SNJR" },
        { text: "Biology", primary: "PLJ", secondary: "PLK" },
        { text: "Biaggi", primary: "PJ", secondary: "PK" },
        { text: "Target", primary: "TRKT", secondary: "TRKT" },
        { text: "Van Gelder", primary: "FNKL", secondary: "FNKL" },
        { text: "Rogier", primary: "RJ", secondary: "RJR" },
        { text: "Rogier Blanc", primary: "RJRP", secondary: "RJRP" },
    ])("encodes $text by the rules for D and G", ({ text, ...codes }) => {
        expect(getDoubleMetaphone(text)).toEqual(codes);
    });

    it.each([
        { text: "Jose", primary: "HS", secondary: "HS" },
        { text: "Josefa", primary: "JSF", secondary: "HSF" },
        { text: "Sanjose", primary: "SNJS", secondary: "SNHS" },
        { text: "San Jacinto", primary: "SNHS", secondary: "SNHS" },
        { text: "Jankelowicz", primary: "JNKL", secondary: "ANKL" },
        { text: "Hajj", primary: "HJ", secondary: "HJ" },
        { text: "Bajador", primary: "PJTR", secondary: "PHTR" },
        { text: "Raj", primary: "RJ", secondary: "R" },
        { text: "Major", primary: "MJR", secondary: "MHR" },
        { text: "Object", primary: "APJK", secondary: "APJK" },
        { text: "Fjord", primary: "FJRT", secondary: "FJRT" },
        { text: "Skjern", primary: "SKRN", secondary: "SKRN" },
    ])("encodes $text by the rules for J", ({ text, ...codes }) => {
        expect(getDoubleMetaphone(text)).toEqual(codes);
    });

    it.each([
        { text: "Cabrillo", primary: "KPRL", secondary: "KPR" },
        { text: "Gallegos", primary: "KLKS", secondary: "KKS" },
        { text: "Villa", primary: "FL", secondary: "F" },
        { text: "Valley", primary: "FL", secondary: "FL" },
        { text: "Thumb", primary: "0M", secondary: "TM" },
        { text: "Dumber", primary: "TMR", secondary: "TMR" },
        { text: "Number", primary: "NMR", secondary: "NMR" },
        { text: "Comb", primary: "KMP", secondary: "KMP" },
        { text: "Hochmeier", primary: "HKMR", secondary: "HKMR" },
    ])("encodes $text by the rules for L, M and R", ({ text, ...codes }) => {
        expect(getDoubleMetaphone(text)).toEqual(codes);
    });

    it.each([
        { text: "Smith", primary: "SM0", secondary: "XMT" },
        { text: "Schmidt", primary: "XMT", secondary: "SMT" },
        { text: "Island", primary: "ALNT", secondary: "ALNT" },
        { text: "Carlysle", primary: "KRLL", secondary: "KRLL" },
        { text: "Sugar", primary: "XKR", secondary: "SKR" },
        { text: "Windisholz", primary: "ANTS", secondary: "FNTS" },
        { text: "Wash", primary: "AX", secondary: "FX" },
        { text: "Vision", primary: "FSN", secondary: "FXN" },
        { text: "Krusia", primary: "KRS", secondary: "KRS" },
        { text: "Liszt", primary: "LST", secondary: "LXT" },
        { text: "Snider", primary: "SNTR", secondary: "XNTR" },
        { text: "School", primary: "SKL", secondary: "SKL" },
        { text: "Schenker", primary: "XNKR", secondary: "SKNK" },
        { text: "Schuyler", primary: "SKLR", secondary: "SKLR" },
        { text: "Science", primary: "SNS", secondary: "SNS" },
        { text: "Scott", primary: "SKT", secondary: "SKT" },
        { text: "Artois", primary: "ART", secondary: "ARTS" },
        { text: "Nation", primary: "NXN", secondary: "NXN" },
        { text: "Match", primary: "MX", secondary: "MX" },
        { text: "Thomas", primary: "TMS", secondary: "TMS" },
        { text: "Matthew", primary: "M0", secondary: "MTF" },
        { text: "This", primary: "0S", secondary: "TS" },
    ])("encodes $text by the rules for S and T", ({ text, ...codes }) => {
        expect(getDoubleMetaphone(text)).toEqual(codes);
    });

    it.each([
        { text: "Wasserman", primary: "ASRM", secondary: "FSRM" },
        { text: "Wainwright", primary: "ANRT", secondary: "FNRT" },
        { text: "Arnow", primary: "ARN", secondary: "ARNF" },
        { text: "Kowalski", primary: "KLSK", secondary: "KLSK" },
        { text: "Schwab", primary: "XP", secondary: "XFP" },
        { text: "Horowitz", primary: "HRTS", secondary: "HRFX" },
        { text: "Award", primary: "ART", secondary: "ART" },
        { text: "Breaux", primary: "PR", secondary: "PR" },
        { text: "Tax", primary: "TKS", secondary: "TKS" },
        { text: "Exxon", primary: "AKSN", secondary: "AKSN" },
        { text: "Zhao", primary: "J", secondary: "J" },
        { text: "Pizza", primary: "PS", secondary: "PTS" },
        { text: "Kozak", primary: "KSK", secondary: "KTSK" },
        { text: "Zebra", primary: "SPR", secondary: "SPR" },
        { text: "Muñoz", primary: "MNS", secondary: "MNS" },
    ])("encodes $text by the rules for W, X and Z", ({ text, ...codes }) => {
        expect(getDoubleMetaphone(text)).toEqual(codes);
    });

    it.each([
        { text: "McCormick", primary: "MKRM", secondary: "MKRM" },
        { text: "Gracious", primary: "KRSS", secondary: "KRXS" },
        { text: "Achter", primary: "AKTR", secondary: "AKTR" },
        { text: "Much", primary: "MK", secondary: "MK" },
        { text: "Fuchs", primary: "FKS", secondary: "FKS" },
        { text: "Fichte", primary: "FKT", secondary: "FKT" },
        { text: "Orchid", primary: "ARKT", secondary: "ARKT" },
        { text: "Von Chan", primary: "FNKN", secondary: "FNKN" },
        { text: "Filipowiczes", primary: "FLPT", secondary: "FLPF" },
        { text: "Budgie", primary: "PJ", secondary: "PJ" },
        { text: "Edgy", primary: "AJ", secondary: "AJ" },
        { text: "Broughton", primary: "PRTN", secondary: "PRTN" },
        { text: "Cough", primary: "KF", secondary: "KF" },
        { text: "Tough", primary: "TF", secondary: "TF" },
        { text: "Mac Gregor", primary: "MKRK", secondary: "MKRK" },
        { text: "Mac Queen", primary: "MKN", secondary: "MKN" },
        { text: "Allegro", primary: "ALKR", secondary: "AKR" },
        { text: "Schedule", primary: "SKTL", secondary: "SKTL" },
        { text: "Schemer", primary: "SKMR", secondary: "SKMR" },
        { text: "Thomson", primary: "TMSN", secondary: "TMSN" },
        { text: "Thames", primary: "TMS", secondary: "TMS" },
        { text: "Ostrowski", primary: "ASTR", secondary: "ASTR" },
        { text: "Hajji", primary: "HJ", secondary: "HJ" },
        { text: "Jjim", primary: "JM", secondary: "AM" },
        { text: "Jose Jose", primary: "HSJS", secondary: "HSHS" },
    ])("encodes $text by the rarer rules", ({ text, ...codes }) => {
        expect(getDoubleMetaphone(text)).toEqual(codes);
    });
});

describe("getDoubleMetaphone text around the letters", () => {
    it.each([
        {
            input: "  'Smith.' ",
            expected: { primary: "SM0", secondary: "XMT" },
            scenario: "spaces and punctuation at both ends",
        },
        {
            input: "O'Brien",
            expected: { primary: "APRN", secondary: "APRN" },
            scenario: "an apostrophe inside a name",
        },
        {
            input: "e\u0301",
            expected: { primary: "A", secondary: "A" },
            scenario: "a combining mark",
        },
        {
            input: "haiS",
            expected: { primary: "H", secondary: "HS" },
            scenario: "mixed case",
        },
    ])("encodes $scenario", ({ input, expected }) => {
        expect(getDoubleMetaphone(input)).toEqual(expected);
    });

    it.each([
        { input: "", scenario: "an empty string" },
        { input: "123", scenario: "digits only" },
        { input: "h", scenario: "a word with only a silent letter" },
        { input: "👨‍👩‍👧", scenario: "a family emoji grapheme" },
        { input: "مرحبا", scenario: "Arabic text" },
        { input: "你好", scenario: "CJK text" },
        { input: "\uD800", scenario: "a lone surrogate" },
    ])("returns undefined for $scenario", ({ input }) => {
        expect(getDoubleMetaphone(input)).toBeUndefined();
    });

    it("encodes letters around a CRLF", () => {
        expect(getDoubleMetaphone("Smith\r\n")).toEqual({
            primary: "SM0",
            secondary: "XMT",
        });
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = `${"b".repeat(50_000)}${"!".repeat(50_000)}`;
        const started = Date.now();
        expect(getDoubleMetaphone(text)).toEqual({
            primary: "PPPP",
            secondary: "PPPP",
        });
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
