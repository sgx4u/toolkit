import { describe, expect, it } from "vitest";
import { extractEmailReply } from "./extract-email-reply.js";

const reply = "Hi Sam,\n\nFriday works for me.\n\nThanks,\nJane";

describe("extractEmailReply", () => {
    it.each([
        "On Fri, 1 May 2026 at 10:00, Sam Lee <sam@x.com> wrote:",
        "On May 1, 2026, at 10:00 AM, Sam Lee <sam@x.com> wrote:",
        "On Fri, 1 May 2026 at 10:00, Sam Lee <\nsam@x.com> wrote:",
        "On Fri, 1 May 2026 at 10:00, Sam Lee <sam@x.com>\nwrote:",
        "Am Fr., 1. Mai 2026 um 10:00 Uhr schrieb Sam Lee <sam@x.com>:",
        "Am 01.05.2026 um 10:00 schrieb Sam Lee <\nsam@x.com>:",
        "Le ven. 1 mai 2026 à 10:00, Sam Lee <sam@x.com> a écrit\u00A0:",
        "El vie, 1 may 2026 a las 10:00, Sam Lee (<sam@x.com>) escribió:",
        "Il giorno ven 1 mag 2026 alle ore 10:00 Sam Lee <sam@x.com> ha scritto:",
        "Em sex., 1 de mai. de 2026 às 10:00, Sam Lee <sam@x.com> escreveu:",
        "Op vr 1 mei 2026 om 10:00 schreef Sam Lee <sam@x.com>:",
        "Op 1 mei 2026, om 10:00 heeft Sam Lee <sam@x.com> het volgende geschreven:",
    ])("removes the quoted mail below %j", (attribution) => {
        const marked = `${reply}\n\n${attribution}\n> Friday?\n>\n> Sam`;
        const unmarked = `${reply}\n\n${attribution}\n\nFriday?\n\nSam`;

        expect(extractEmailReply(marked)).toBe(reply);
        expect(extractEmailReply(unmarked)).toBe(reply);
    });

    it.each([
        [
            "an Outlook header block",
            "________________________________\nFrom: Sam Lee <sam@x.com>\nSent: Friday, May 1, 2026 10:00 AM\nTo: Jane\nSubject: Friday\n\nFriday?",
        ],
        [
            "a bold header block",
            "*From:* Sam\n*Sent:* Friday\n*To:* Jane\n*Subject:* Friday\n\nFriday?",
        ],
        [
            "a German header block",
            "Von: Sam\nGesendet: Freitag\nAn: Jane\nBetreff: Freitag\n\nFreitag?",
        ],
        [
            "a French header block",
            "De : Sam\nEnvoyé : vendredi\nÀ : Jane\nObjet : Vendredi",
        ],
        [
            "a Spanish header block",
            "De: Sam\nEnviado el: viernes\nPara: Jane\nAsunto: Viernes",
        ],
        [
            "an Italian header block",
            "Da: Sam\nInviato: venerdì\nA: Jane\nOggetto: Venerdì",
        ],
        [
            "a Portuguese header block",
            "De: Sam\nEnviada em: sexta\nPara: Jane\nAssunto: Sexta",
        ],
        [
            "a Dutch header block",
            "Van: Sam\nVerzonden: vrijdag\nAan: Jane\nOnderwerp: Vrijdag",
        ],
        ["an original message line", "-----Original Message-----\nFriday?"],
        [
            "a forwarded message",
            "---------- Forwarded message ---------\nFrom: Sam\nFriday?",
        ],
        [
            "an Apple Mail forwarded message",
            "Begin forwarded message:\n\nFrom: Sam\nSubject: Friday\nDate: 1 May 2026\nTo: Jane\n\nFriday?",
        ],
        ["a signature", "-- \nJane Doe\nAcme Inc."],
        ["a signature without its space", "--\nJane Doe"],
        ["an iPhone line", "Sent from my iPhone"],
        ["a Samsung line", "Sent from my Samsung Galaxy smartphone."],
        ["a model line", "Sent from my iPhone 15 Pro Max"],
        ["a carrier line", "Sent from my Verizon, Samsung Galaxy smartphone"],
        ["a plus model line", "Sent from my Galaxy S23+"],
        ["a plain Outlook line", "Get Outlook for Android"],
        ["an Outlook app line", "Get Outlook for iOS<https://aka.ms/o0ukef>"],
        ["a sent line", "Sent from Outlook for iOS<https://aka.ms/o0ukef>"],
        ["a Windows line", "Sent from Mail for Windows"],
        [
            "a linked Windows line",
            "Sent from Mail<https://go.microsoft.com/fwlink/?LinkId=550986> for Windows 10",
        ],
        ["a German phone line", "Von meinem iPhone gesendet"],
        ["a French phone line", "Envoyé de mon iPhone"],
        ["a Spanish phone line", "Enviado desde mi iPhone"],
        ["an Italian phone line", "Inviato da iPhone"],
        ["a Portuguese phone line", "Enviado do meu iPhone"],
        ["a Dutch phone line", "Verstuurd vanaf mijn iPhone"],
    ])("removes %s", (_, rest) => {
        expect(extractEmailReply(`${reply}\n\n${rest}`)).toBe(reply);
    });

    it("keeps replies written between quoted lines", () => {
        const mail = [
            "On 1 May 2026, Sam wrote:",
            "",
            "See my answers below.",
            "",
            "> Does Friday work?",
            "",
            "Yes.",
            "",
            "> And where?",
            ">> The usual?",
            "",
            "The usual.",
            "-- ",
            "Jane",
        ].join("\r\n");

        expect(extractEmailReply(mail)).toBe(
            "See my answers below.\n\nYes.\n\nThe usual.",
        );
    });

    it("looks for quote marks only below the attribution line", () => {
        const mail =
            "> Q?\nYes.\n\nOn 1 May 2026, Sam wrote:\n\nOld text without marks.";

        expect(extractEmailReply(mail)).toBe("Yes.");
    });

    it("reads a whole Gmail reply from a phone", () => {
        const mail =
            "Yes please.\r\n\r\nSent from my iPhone\r\n\r\n> On 1 May 2026, at 10:00, Sam wrote:\r\n> \r\n> Friday?\r\n";

        expect(extractEmailReply(mail)).toBe("Yes please.");
    });

    it.each([
        "On 4 May I ran the import again.\nThis is what it wrote:\n\nError: row 7 is empty.\n\nCan you help?",
        "On Monday at 9 I met Ann.\nAnn wrote:\nhello",
        "On 4 May 2026 at 10:00 the job stopped\nThis is what the log wrote:\nrow 7",
        "On 4 May at 10:00 the log wrote:\nrow 7",
        "On 4 May 2026 I read what Ann wrote:\nrow 7",
        "Am 4. Mai 2026 stand in dem Log, was Ann schrieb:\nZeile 7",
        "Le 4 mai 2026 voici ce que Ann a écrit :\nligne 7",
        "El 4 de mayo de 2026 vi lo que Ann escribió:\nfila 7",
        "Il 4 maggio 2026 ho letto cosa Ann ha scritto:\nriga 7",
        "Em 4 de maio de 2026 vi o que Ann escreveu:\nlinha 7",
        "Op 4 mei 2026 zag ik wat Ann had geschreven:\nregel 7",
        "Sent from my iPhone 15, the app crashes on start.",
        "Sent from my Samsung yesterday's photos, please check",
        "Sent from my iPad but it never arrived",
        "Get Outlook for Android to work is my problem. It will not sign in.",
        "Get Outlook for iOS https://aka.ms/x is what the banner says",
        "Von meinem iPhone gesendet wurde nichts.",
        "Envoyé de mon iPhone, le fichier est vide.",
        "Output:\nfirst\n  --\nsecond",
        `Two runs:\nfirst\n--\n${"row\n".repeat(11)}done`,
        "Run it with --\nthen the file name.",
        "I searched the log for -----Original Message----- twice.",
        "----- Original Message is the title -----\nof my post",
        "Please book:\nFrom: Berlin\n\nDate: 5 May\nSubject: travel",
        "__________\nFrom: the start it failed.\nPlease check.",
        "> only a quote\n",
    ])("keeps the sender's words in %j", (mail) => {
        expect(extractEmailReply(mail)).toBe(mail);
    });

    it("removes a `--` signature above a long quoted mail", () => {
        const quoted = "> row\n".repeat(20);

        expect(extractEmailReply(`Yes.\n\n--\nJane\n\n${quoted}`)).toBe("Yes.");
    });

    it("finds `Sent:` and `Subject:` within six lines of `From:`", () => {
        /** A reply above a header block with that many wrapped recipients. */
        const block = (recipients: number): string =>
            `${reply}\n\nFrom: Sam\nTo: a\n${"b\n".repeat(recipients - 1)}Sent: Friday\nSubject: Friday\n\nFriday?`;

        expect(extractEmailReply(block(4))).toBe(reply);
        expect(extractEmailReply(block(5))).toBe(block(5));
    });

    it('reads an "On … wrote:" line of at most 300 characters', () => {
        /** A reply above an "On … wrote:" line of that length. */
        const mail = (length: number): string => {
            /** The line with that sender name. */
            const line = (name: string): string =>
                `On 1 May 2026, ${name} wrote:`;
            const name = "x".repeat(length - line("").length);

            return `${reply}\n\n${line(name)}\n> Friday?`;
        };

        expect(extractEmailReply(mail(300))).toBe(reply);
        expect(extractEmailReply(mail(301))).toContain("wrote:");
    });

    it("takes at most ten lines below a `--` as a signature", () => {
        /** A reply above a `--` with that many lines below it. */
        const mail = (lines: number): string =>
            `${reply}\n\n--\n${"row\n".repeat(lines)}`;

        expect(extractEmailReply(mail(10))).toBe(reply);
        expect(extractEmailReply(mail(11))).toBe(mail(11));
    });

    it.each([
        "",
        "Just a plain message.\r\nWith two lines.\r\n",
        "On the phone he wrote:\nnothing.",
        "On 3 points I agree with what you wrote.",
        "From: now on we meet on Fridays.\nSee you.",
        "Totals\n__________\n42",
        "Please book:\nFrom: Berlin\nDate: 5 May\nTo: Paris\n\nThanks",
        "Begin forwarded message:\nthat is what the button says.",
        "Sent from my phone line to yours, the file is attached.\nBye",
        "> only a quote",
        "-- \nonly a signature",
        "On 1 May 2026, Sam wrote:\n\nFriday?",
        "-----Original Message-----\nFriday?",
    ])("gives back %j unchanged", (mail) => {
        expect(extractEmailReply(mail)).toBe(mail);
    });

    it.each([
        ["On it", "On 3 May 2026 at 10:00, Sam <sam@x.com> wrote:"],
        [
            "Le dossier est prêt",
            "Le ven. 1 mai 2026 à 10:00, Sam Lee <sam@x.com> a écrit :",
        ],
        [
            "Am Montag passt es mir",
            "Am 01.05.2026 um 10:00 schrieb Sam Lee <sam@x.com>:",
        ],
    ])("keeps %j right above a quoted mail", (line, attribution) => {
        expect(extractEmailReply(`Yes.\n${line}\n${attribution}\n> ?`)).toBe(
            `Yes.\n${line}`,
        );
    });
});
