import { describe, expect, it } from "vitest";
import { pluralForm, singularForm } from "./inflection.util.js";

describe("pluralForm", () => {
    it("inflects regular and irregular nouns and keeps casing", () => {
        expect(pluralForm("city")).toBe("cities");
        expect(pluralForm("child")).toBe("children");
        expect(pluralForm("CAT")).toBe("CATS");
        expect(pluralForm("iPhone")).toBe("iPhones");
        expect(pluralForm("cacti")).toBe("cacti");
        expect(pluralForm("")).toBe("");
    });
});

describe("singularForm", () => {
    it("reduces plurals and keeps singulars", () => {
        expect(singularForm("cities")).toBe("city");
        expect(singularForm("people")).toBe("person");
        expect(singularForm("bus")).toBe("bus");
        expect(singularForm("CATS")).toBe("CAT");
    });
});

describe("acronyms", () => {
    const pairs: [string, string][] = [
        ..."API URL ID CD TV PC PDF DVD MP3 MP4 V8 B2B 3D 2D 4K 5G 2FA CPU GPU SKU FAQ GIF UI VIP ATM KPI USB HTML SQL LLM OKR PNG PhD IoT"
            .split(" ")
            .map((word): [string, string] => [word, `${word}s`]),
        ..."VPS CMS DNS GPS SMS CSS TLS NHS HTTPS FPS SDS PHS 3DS AWS AES NAS SAS SOS UPS ABS EMS SaaS PaaS IaaS iOS macOS QoS"
            .split(" ")
            .map((word): [string, string] => [word, `${word}es`]),
    ];

    it.each(pairs)("%s and %s", (singular, plural) => {
        expect(pluralForm(singular)).toBe(plural);
        expect(pluralForm(plural)).toBe(plural);
        expect(singularForm(plural)).toBe(singular);
        expect(singularForm(singular)).toBe(singular);
    });

    it("reads another word in capitals as a shouted word", () => {
        expect(singularForm("CATS")).toBe("CAT");
        expect(singularForm("APIS")).toBe("API");
        expect(singularForm("ups")).toBe("up");
        expect(pluralForm("CITY")).toBe("CITIES");
    });

    it("keeps the DevOps family as it is", () => {
        for (const word of ["DevOps", "DevSecOps", "MLOps"]) {
            expect(singularForm(word)).toBe(word);
            expect(pluralForm(word)).toBe(word);
        }
    });
});

describe("hyphenated lookalikes", () => {
    it("reads the last part", () => {
        expect(singularForm("black-olives")).toBe("black-olive");
        expect(pluralForm("black-olive")).toBe("black-olives");
    });
});

describe("optional endings and acronyms with a vowel", () => {
    it.each([
        ["file(s)", "files", "file"],
        ["child(ren)", "children", "child"],
        ["company(ies)", "companies", "company"],
        ["SLA", "SLAs", "SLA"],
        ["LANs", "LANs", "LAN"],
        ["NASA", "NASAs", "NASA"],
        ["FILE", "FILES", "FILE"],
    ])("inflects %j", (word, plural, singular) => {
        expect(pluralForm(word)).toBe(plural);
        expect(singularForm(word)).toBe(singular);
        expect(pluralForm(singular)).toBe(plural);
    });

    it("keeps the punctuation after an optional ending", () => {
        expect(pluralForm("child(ren).")).toBe("children.");
    });
});
