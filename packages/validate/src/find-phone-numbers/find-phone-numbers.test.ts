import { describe, expect, it } from "vitest";
import { formatPhoneNumber } from "../format-phone-number/format-phone-number.js";
import { listPhoneNumberCountries } from "../list-phone-number-countries/list-phone-number-countries.js";
import { findPhoneNumbers } from "./find-phone-numbers.js";

/**
 * The fixed line and mobile example of every country in libphonenumber, as
 * `formatPhoneNumber` writes it in national form.
 */
const exampleNumbers =
    "AC:62889;AC:40123;AD:712 345;AD:312 345;AE:02 234 5678;AE:050 123 4567;AF:023 456 7890;AF:070 123 4567;AG:(268) 460-1234;AG:(268) 464-1234;AI:(264) 461-2345;AI:(264) 235-1234;AL:022 345 678;AL:067 212 3456;AM:(010) 123456;AM:077 123456;AO:222 123 456;AO:923 123 456;AR:011 2345-6789;AR:011 15-2345-6789;AS:(684) 622-1234;AS:(684) 733-1234;AT:01 234567890;AT:0664 123456;AU:(02) 1234 5678;AU:0412 345 678;AW:521 2345;AW:560 1234;AX:018 1234567;AX:041 2345678;AZ:(012) 312 34 56;AZ:040 123 45 67;BA:030 212-345;BA:061 123 456;BB:(246) 412-3456;BB:(246) 250-1234;BD:02-7111234;BD:01812-345678;BE:012 34 56 78;BE:0450 00 12 34;BF:20 49 12 34;BF:70 12 34 56;BG:02 123 456;BG:043 012 345;BH:1700 1234;BH:3600 1234;BI:22 20 12 34;BI:79 56 12 34;BJ:01 20 21 12 34;BJ:01 95 12 34 56;BL:0590 27 12 34;BL:0690 00 12 34;BM:(441) 412-3456;BM:(441) 370-1234;BN:234 5678;BN:712 3456;BO:2 2123456;BO:71234567;BQ:715 1234;BQ:318 1234;BR:(11) 2345-6789;BR:(11) 96123-4567;BS:(242) 345-6789;BS:(242) 359-1234;BT:2 345 678;BT:17 12 34 56;BW:240 1234;BW:71 123 456;BY:8 0152 45-09-11;BY:8 029 491-19-11;BZ:222-1234;BZ:622-1234;CA:(506) 234-5678;CC:(08) 9162 1234;CC:0412 345 678;CD:012 34567;CD:0991 234 567;CF:21 61 23 45;CF:70 01 23 45;CG:22 212 3456;CG:06 123 4567;CH:021 234 56 78;CH:078 123 45 67;CI:21 23 4 56789;CI:01 23 45 6789;CK:21 234;CK:71 234;CL:600 123 456;CL:(2) 2123 4567;CM:2 22 12 34 56;CM:6 71 23 45 67;CN:010 1234 5678;CN:131 2345 6789;CO:(601) 2345678;CO:321 1234567;CR:2212 3456;CR:8312 3456;CU:(07) 1234567;CU:05 1234567;CV:221 12 34;CV:991 12 34;CW:9 435 1234;CW:9 518 1234;CX:(08) 9164 1234;CX:0412 345 678;CY:22 345678;CY:96 123456;CZ:212 345 678;CZ:601 123 456;DE:030 123456;DE:01512 3456789;DJ:21 36 00 03;DJ:77 83 10 01;DK:32 12 34 56;DK:34 41 23 45;DM:(767) 420-1234;DM:(767) 225-1234;DO:(809) 234-5678;DZ:012 34 56 78;DZ:0551 23 45 67;EC:(02) 212-3456;EC:099 123 4567;EE:321 2345;EE:5123 4567;EG:02 34567890;EG:010 01234567;EH:05 28 81 23 45;EH:06 50 12 34 56;ER:08 370 362;ER:07 123 456;ES:810 12 34 56;ES:612 34 56 78;ET:011 111 2345;ET:091 123 4567;FI:013 1234567;FI:041 2345678;FJ:321 2345;FJ:701 2345;FK:31234;FK:51234;FM:320 1234;FM:350 1234;FO:20 12 34;FO:21 12 34;FR:01 23 45 67 89;FR:06 12 34 56 78;GA:01 44 12 34;GA:06 03 12 34;GB:0121 234 5678;GB:07400 123456;GD:(473) 269-1234;GD:(473) 403-1234;GE:032 212 34 56;GE:555 12 34 56;GF:0594 10 12 34;GF:0694 20 12 34;GG:01481 256789;GG:07781 123456;GH:030 234 5678;GH:023 123 4567;GI:200 12345;GI:57123456;GL:32 10 00;GL:22 12 34;GM:566 1234;GM:301 2345;GN:30 24 12 34;GN:601 12 34 56;GP:0590 20 12 34;GP:0690 00 12 34;GQ:333 091 234;GQ:222 123 456;GR:21 2345 6789;GR:691 234 5678;GT:2245 6789;GT:5123 4567;GU:(671) 300-1234;GW:443 201 234;GW:955 012 345;GY:220 1234;GY:609 1234;HK:2123 4567;HK:5123 4567;HN:2212-3456;HN:9123-4567;HR:01 2345 678;HR:092 123 4567;HT:22 45 3300;HT:34 10 1234;HU:(06 1) 234 5678;HU:06 20 123 4567;ID:(021) 8350123;ID:0812-345-678;IE:(022) 12345;IE:085 012 3456;IL:02-123-4567;IL:050-234-5678;IM:01624 756789;IM:07924 123456;IN:074104 10123;IN:081234 56789;IO:370 9100;IO:380 1234;IQ:01 234 5678;IQ:0791 234 5678;IR:021 2345 6789;IR:0912 345 6789;IS:410 1234;IS:611 1234;IT:02 1234 5678;IT:312 345 6789;JE:01534 456789;JE:07797 712345;JM:(876) 523-0123;JM:(876) 210-1234;JO:(06) 200 1234;JO:07 9012 3456;JP:03-1234-5678;JP:090-1234-5678;KE:020 2012345;KE:0712 123456;KG:0312 123 456;KG:0700 123 456;KH:023 756 789;KH:091 234 567;KI:31234;KI:72001234;KM:771 23 45;KM:321 23 45;KN:(869) 236-1234;KN:(869) 765-2917;KP:02 123 4567;KP:0192 123 4567;KR:02-212-3456;KR:010-2000-0000;KW:2234 5678;KW:500 12345;KY:(345) 222-1234;KY:(345) 323-1234;KZ:8 (71234) 5 67 89;KZ:8 (771) 000 9998;LA:021 212 862;LA:020 23 123 456;LB:01 123 456;LB:71 123 456;LC:(758) 430-5678;LC:(758) 284-5678;LI:234 56 78;LI:660 234 567;LK:0112 345 678;LK:071 234 5678;LR:021 234 567;LR:077 012 3456;LS:2212 3456;LS:5012 3456;LT:(0-312) 34567;LT:(0-612) 34567;LU:27 12 34 56;LU:628 123 456;LV:63 123 456;LV:21 234 567;LY:021-2345678;LY:091-2345678;MA:05 20 12 34 56;MA:06 50 12 34 56;MC:99 12 34 56;MC:06 12 34 56 78;MD:022 212 345;MD:0621 12 345;ME:030 234 567;ME:060 123 456;MF:0590 27 12 34;MF:0690 00 12 34;MG:020 21 234 56;MG:032 12 345 67;MH:247-1234;MH:235-1234;MK:02 201 2345;MK:072 345 678;ML:20 21 23 45;ML:65 01 23 45;MM:01 234 567;MM:09 212 3456;MN:5312 3456;MN:8812 3456;MO:2821 2345;MO:6612 3456;MP:(670) 234-5678;MQ:0596 30 12 34;MQ:0696 20 12 34;MR:35 12 34 56;MR:22 12 34 56;MS:(664) 491-2345;MS:(664) 492-3456;MT:2100 1234;MT:9696 1234;MU:5448 0123;MU:5251 2345;MV:670-1234;MV:771-2345;MW:01 234 567;MW:0991 23 45 67;MX:200 123 4567;MX:222 123 4567;MY:03-2385 6789;MY:012-345 6789;MZ:21 123 456;MZ:82 123 4567;NA:061 221 234;NA:081 123 4567;NC:20.12.34;NC:75.12.34;NE:20 20 12 34;NE:93 12 34 56;NF:10 6609;NF:3 81234;NG:02033 12 3456;NG:0802 123 4567;NI:2123 4567;NI:8123 4567;NL:010 123 4567;NL:06 12345678;NO:21 23 45 67;NO:40 61 23 45;NP:01-4567890;NP:984-1234567;NR:444 1234;NR:555 1234;NU:7012;NU:888 4012;NZ:03 234 5678;NZ:021 123 4567;OM:23 123456;OM:9212 3456;PA:200-1234;PA:6123-4567;PE:(01) 1234567;PE:912 345 678;PF:40 41 23 45;PF:87 12 34 56;PG:312 3456;PG:7012 3456;PH:(02) 3234 5678;PH:0905 123 4567;PK:(021) 23456789;PK:0301 2345678;PL:12 345 67 89;PL:512 345 678;PM:043 01 23;PM:055 12 34;PR:(787) 234-5678;PS:02 223 4567;PS:0599 123 456;PT:21 234 5678;PT:912 345 678;PW:277 1234;PW:620 1234;PY:(021) 234 5678;PY:0961 456789;QA:4412 3456;QA:3312 3456;RE:0262 16 12 34;RE:0692 12 34 56;RO:021 123 4567;RO:0712 034 567;RS:010 234567;RS:060 1234567;RU:8 (301) 123-45-67;RU:8 (912) 345-67-89;RW:250 123 456;RW:0720 123 456;SA:011 234 5678;SA:051 234 5678;SB:40123;SB:74 21234;SC:4 217 123;SC:2 510 123;SD:015 312 3456;SD:091 123 1234;SE:08-12 34 56;SE:070-123 45 67;SG:6123 4567;SG:8123 4567;SH:22158;SH:51234;SI:(01) 234 56 78;SI:031 234 567;SJ:79 12 34 56;SJ:41 23 45 67;SK:02 212 345 67;SK:0912 123 456;SL:(022) 221234;SL:(025) 123456;SM:0549 886377;SM:66 66 12 12;SN:30 101 23 45;SN:70 123 45 67;SO:4 012345;SO:7 1123456;SR:211-234;SR:741-2345;SS:0181 234 567;SS:0977 123 456;ST:222 1234;ST:981 2345;SV:2123 4567;SV:7012 3456;SX:(721) 542-5678;SX:(721) 520-5678;SY:011 234 5678;SY:0944 567 890;SZ:2217 1234;SZ:7612 3456;TA:8999;TC:(649) 712-1234;TC:(649) 231-1234;TD:22 50 12 34;TD:63 01 23 45;TG:22 21 23 45;TG:90 11 23 45;TH:02 123 4567;TH:081 234 5678;TJ:372 12 3456;TJ:91 712 3456;TK:3101;TK:7290;TL:211 2345;TL:7721 2345;TM:(8 12) 34-56-78;TM:8 66 123456;TN:30 010 123;TN:20 123 456;TO:20-123;TO:771 5123;TR:(0212) 345 67 89;TR:0501 234 56 78;TT:(868) 221-1234;TT:(868) 291-1234;TV:20 123;TV:90 1234;TW:02 2123 4567;TW:0912 345 678;TZ:022 234 5678;TZ:0621 234 567;UA:03112 34567;UA:050 123 4567;UG:031 2345678;UG:0712 345678;US:(201) 555-0123;UY:2123 1234;UY:094 231 234;UZ:66 905 01 23;UZ:91 234 56 78;VA:06 6981 2345;VA:312 345 6789;VC:(784) 266-1234;VC:(784) 430-1234;VE:0212-1234567;VE:0412-1234567;VG:(284) 229-1234;VG:(284) 300-1234;VI:(340) 642-1234;VN:0210 1234 567;VN:0912 345 678;VU:22123;VU:591 2345;WF:72 12 34;WF:82 12 34;WS:22123;WS:72 12345;XK:028 012 345;XK:043 201 234;YE:01 234 567;YE:0712 345 678;YT:0269 60 12 34;YT:0639 01 23 45;ZA:010 123 4567;ZA:071 123 4567;ZM:0211 234 567;ZM:095 5123456;ZW:(020) 2012345;ZW:071 234 5678";

/** The text of each match. */
function find(text: string, countries: string[] = ["US"]): string[] {
    return findPhoneNumbers({ text, countries }).map((match) => match.text);
}

describe("findPhoneNumbers", () => {
    it("gives the text, the E.164 form and the position", () => {
        const text = "Call +44 20 7946 0958 or (201) 555-0123.";
        const matches = findPhoneNumbers({ text, countries: ["US"] });
        expect(matches).toEqual([
            {
                text: "+44 20 7946 0958",
                e164: "+442079460958",
                start: 5,
                end: 21,
            },
            {
                text: "(201) 555-0123",
                e164: "+12015550123",
                start: 25,
                end: 39,
            },
        ]);
    });

    it("finds only numbers with a plus without countries", () => {
        expect(
            findPhoneNumbers({ text: "(201) 555-0123 or +12015550124" }),
        ).toMatchObject([{ e164: "+12015550124" }]);
    });

    it("tries the countries in order", () => {
        expect(
            findPhoneNumbers({
                text: "Ring 020 7946 0958",
                countries: ["US", "GB"],
            }),
        ).toMatchObject([{ e164: "+442079460958" }]);
    });

    it.each([
        ["201-555-0123, 201-555-0124", 2],
        ["201-555-0123 / 201-555-0124", 2],
        ["201-555-0123\t201-555-0124", 2],
        ["201-555-0123\n201-555-0124", 2],
        ["201-555-0123  201-555-0124", 2],
        ["+12015550123 +12015550124", 2],
        ["At 10:30 call 201-555-0123 10:45", 1],
        ["12/05 201-555-0123 24/7", 1],
        ["(call 201-555-0123)", 1],
        ["(+1 201 555 0123)", 1],
        ["Tel.201-555-0123", 1],
        ["201-555-0123 ext. 5", 1],
        ["201-555-0123x5", 1],
        ["\u7535\u8bdd+86 138 0013 8000\u3002", 1],
        ["Mobile: +1\u00a0201\u00a0555\u20110123", 1],
    ])("finds the numbers of %j", (text, count) => {
        expect(find(text)).toHaveLength(count);
    });

    it.each([
        "4111 1111 1111 1111",
        "4111-2015-5501-2345",
        "ID A2015550123",
        "2015550123abc",
        "user_2015550123",
        "2015550123@example.com",
        "$2015550123",
        "Version 1.2.3",
        "",
        "no numbers here",
    ])("finds nothing in %j", (text) => {
        expect(find(text)).toEqual([]);
    });

    it("does not take a slashed area code for a date", () => {
        expect(find("Bel 02/511 12 12", ["BE"])).toEqual(["02/511 12 12"]);
        expect(find("Line 1:201-555-0123")).toEqual(["201-555-0123"]);
    });

    it("finds nothing for an unknown country", () => {
        expect(find("201-555-0123", ["ZZ"])).toEqual([]);
    });
});

describe("findPhoneNumbers next to other figures", () => {
    it.each([
        ["Call 201-555-0123 24 hours a day", ["201-555-0123"]],
        ["201-555-0123 (2 lines)", ["201-555-0123"]],
        ["Call +44 20 7946 0958 (9am-5pm)", ["+44 20 7946 0958"]],
        ["Room 12 201-555-0123", ["201-555-0123"]],
        ["Suite 200 (201) 555-0123", ["(201) 555-0123"]],
        ["(201) 555-0123 (201) 555-0124", ["(201) 555-0123", "(201) 555-0124"]],
        ["201-555-0123 (2", ["201-555-0123"]],
        ["1) 201-555-0123", ["201-555-0123"]],
        ["12) +1 201 555 0123", ["+1 201 555 0123"]],
    ])("finds the numbers of %j", (text, expected) => {
        expect(find(text)).toEqual(expected);
    });

    it.each([
        ["(201)\u200e 555-0123", "(201)\u200e 555-0123", "+12015550123"],
        ["+44 \u200f20 7946 0958", "+44 \u200f20 7946 0958", "+442079460958"],
        ["+49 \u200e30 123456", "+49 \u200e30 123456", "+4930123456"],
        ["\u202a+44 20 7946 0958\u202c", "+44 20 7946 0958", "+442079460958"],
        ["Fax \u200e 201-555-0123 \u200e 24", "201-555-0123", "+12015550123"],
    ])("reads through direction marks in %j", (text, found, e164) => {
        expect(
            findPhoneNumbers({ text, countries: ["US", "DE"] }),
        ).toMatchObject([{ text: found, e164 }]);
    });

    const countries = ["US", "GB", "DE", "AT", "FR", "IN", "CH", "AR", "CN"];

    it.each([
        "4111 1111 1111 1111",
        "Card 4111 1111 1111 1111 exp 12/27",
        "3782 822463 10005",
        "4111-2015-5501-2345",
        "Order 112-7654321-1234567",
        "Order number 20241231123456789",
        "Total $1,299.00",
        "Total 1.299.999,00 EUR",
        "Summe 1 299 999,00",
        "Server 192.168.100.200",
        "Ping 10.0.0.1 and 255.255.255.0.",
        "Am 05.01.2024",
        "Am 05.01.2024.",
        "Bis 5.1.24",
        "Date: 2024.01.05",
        "05.01.2024 - 07.01.2024",
    ])("finds nothing in %j", (text) => {
        expect(find(text, countries)).toEqual([]);
    });

    it("finds no dotted date of any day", () => {
        const dates: string[] = [];
        for (let year = 2020; year <= 2027; year += 1) {
            for (let month = 1; month <= 12; month += 1) {
                for (let day = 1; day <= 28; day += 1) {
                    const parts = [day, month].map((part) =>
                        String(part).padStart(2, "0"),
                    );
                    dates.push(`Am ${parts.join(".")}.${year}.`);
                }
            }
        }
        expect(find(dates.join("\n"), ["DE", "AT"])).toEqual([]);
    });

    it("keeps numbers written with dots", () => {
        expect(find("022.123.45.67", ["CH"])).toEqual(["022.123.45.67"]);
        expect(find("Tel 201.555.0123.")).toEqual(["201.555.0123"]);
    });
});

describe("findPhoneNumbers at the edge of a number", () => {
    it.each([
        ["06 12 34 56 78-2", "FR", ["06 12 34 56 78"]],
        ["+33 6 12 34 56 78-2", "FR", ["+33 6 12 34 56 78"]],
        ["+355 67 212 3456-2", "AL", ["+355 67 212 3456"]],
        ["+1 201 555 0123-0124", "DE", []],
        ["+44 20 7946 0958/59", "US", ["+44 20 7946 0958"]],
        ["+1 201 555 0123/0124", "US", ["+1 201 555 0123"]],
        ["+91-9876543210/9876543211", "IN", ["+91-9876543210", "9876543211"]],
        ["201-555-0123/201-555-0124", "US", ["201-555-0123", "201-555-0124"]],
        ["27 12 34 56/27 12 34 56", "LU", ["27 12 34 56", "27 12 34 56"]],
        ["08-12 34 56/08-12 34 56", "SE", ["08-12 34 56", "08-12 34 56"]],
        ["020 7946 0958/59", "GB", ["020 7946 0958"]],
        ["020 7946 0958 (24 hours)", "GB", ["020 7946 0958"]],
        ["020 7946 0958 (2 lines)", "GB", ["020 7946 0958"]],
        ["201 555 0123 (24 hours)", "US", ["201 555 0123"]],
    ])("finds the numbers of %j for %s", (text, country, expected) => {
        expect(find(text, [country])).toEqual(expected);
    });

    it.each([
        "4111 1111 1111 1111 (exp 12/27)",
        "4111 1111 1111 1111 (2",
        "3782 822463 10005 (12)",
        "4111-2015-5501-2345 (1)",
        "4111-1111-1111-1111/12",
        "Card 4111 1111 1111 1111/123",
        "Order 112-7654321-1234567 (2)",
        "05.01.2024 (2)",
        "05/01/2024 (2)",
        "2024-01-05 (2)",
        "Total 1.299,00 (2 items)",
        "1,299.50 (3)",
        "$1 299 999 (2)",
        "Pages 12/45 (3)",
    ])("finds nothing in %j", (text) => {
        const countries = [
            "US",
            "GB",
            "DE",
            "AT",
            "FR",
            "IN",
            "CH",
            "AR",
            "CN",
        ];
        expect(find(text, countries)).toEqual([]);
    });

    it("never gives another number for any country's example", () => {
        const wrong: string[] = [];
        const missed = new Set<string>();
        for (const entry of exampleNumbers.split(";")) {
            const [country, national] = entry.split(":") as [string, string];
            const e164 = formatPhoneNumber({
                text: national,
                country,
                format: "e164",
            })!;
            const international = formatPhoneNumber({
                text: e164,
                format: "international",
            })!;
            for (const number of [national, international]) {
                const dashed = number.replaceAll(" ", "-");
                for (const written of [number, dashed]) {
                    for (const [after, digits] of [
                        ["-2", "2"],
                        ["/59", "59"],
                        [`/${written}`, ""],
                        [`/${international}`, ""],
                        [" (24 hours)", ""],
                        [" x12", ""],
                    ] as const) {
                        const text = `Call ${written}${after}`;
                        const matches = findPhoneNumbers({
                            text,
                            countries: [country],
                        });
                        // A figure after a number that varies in length can
                        // be its last digits.
                        const allowed = [e164, e164 + digits];
                        if (matches.length === 0) missed.add(country);
                        if (
                            matches.some(
                                (match) => !allowed.includes(match.e164),
                            )
                        ) {
                            wrong.push(text);
                        }
                    }
                }
            }
        }
        // Gabon drops the leading `0`, so one more digit is a valid number.
        const other = wrong.filter(
            (text) => !/06[ -]03[ -]12[ -]34-2/.test(text),
        );
        expect(other).toEqual([]);
        // New Caledonia writes its numbers with dots, as a date is written.
        expect([...missed]).toEqual(["NC"]);
    });
});

describe("findPhoneNumbers against dates, amounts and addresses", () => {
    const everyCountry = listPhoneNumberCountries();

    it.each([
        ["0551-23-45-67", "DZ"],
        ["Call 0450-00-12-34", "BE"],
        ["8-3952-12-34-56", "RU"],
        ["+7-3952-12-34-56", "RU"],
        ["Call +61.147.101.234", "AU"],
        ["Call +687 20.12.34", "NC"],
    ])("finds the number of %j", (text, country) => {
        expect(find(text, [country])).toEqual([text.replace("Call ", "")]);
    });

    it.each([
        "31-12-2024",
        "05-01-2024",
        "Due 5-1-2024.",
        "2024/01/05",
        "2024-01-05",
        "05.01.2024",
        "05/01/2024",
        "30123456,00",
        "12345,00",
        "1,299.50",
        "12,345,678.90",
        "1.299.999,00",
        "1 299 999,00",
        "192.168.100.200",
        "10.0.0.1",
        "05-01-2024 to 07-01-2024",
    ])("finds nothing in %j in any country", (text) => {
        const found = everyCountry.filter(
            (country) => find(text, [country]).length > 0,
        );
        expect(found).toEqual([]);
    });

    it("cuts a date off a number with a plus", () => {
        expect(find("+44 20 7946 0958 05.01.2024", ["DE"])).toEqual([
            "+44 20 7946 0958",
        ]);
        expect(find("+49 30 123456 05.01.2024", ["DE"])).toEqual([
            "+49 30 123456",
        ]);
    });

    it("finds the example number of every country written with dashes", () => {
        const missed = exampleNumbers
            .split(";")
            .map((entry) => entry.split(":") as [string, string])
            .filter(([country, number]) => {
                const dashed = number.replaceAll(" ", "-");

                return find(`Call ${dashed} now`, [country]).join() !== dashed;
            });
        // New Caledonia writes its numbers with dots, as a date is written.
        expect(missed).toEqual([["NC", "20.12.34"]]);
    });

    it("finds two spaced numbers joined by a comma alone", () => {
        const text = "01 23 45 67 89,01 98 76 54 32";
        expect(
            findPhoneNumbers({ text, countries: ["FR"] }).map(
                (match) => match.e164,
            ),
        ).toEqual(["+33123456789", "+33198765432"]);
    });

    it("finds two numbers in groups of three joined by a comma alone", () => {
        const text = "71 123 456,71 123 456";
        expect(find(text, ["BW"])).toEqual(["71 123 456", "71 123 456"]);
    });

    it("reads past an Arabic direction mark and a long vowel mark", () => {
        for (const text of [
            "\u061c+81 90 1234 5678",
            "090\u30fc1234\u30fc5678",
        ]) {
            expect(findPhoneNumbers({ text, countries: ["JP"] })).toMatchObject(
                [{ e164: "+819012345678" }],
            );
        }
    });
});
