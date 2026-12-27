import { describe, expect, it } from "vitest";
import { isNationalId } from "./is-national-id/is-national-id.js";
import { isTaxId } from "./is-tax-id/is-tax-id.js";
import { isVat } from "./is-vat/is-vat.js";
import { listNationalIdCountries } from "./list-national-id-countries/list-national-id-countries.js";
import { listTaxIdCountries } from "./list-tax-id-countries/list-tax-id-countries.js";
import { listVatCountries } from "./list-vat-countries/list-vat-countries.js";

/*
 * One valid number for every country of each check. A checked number has a
 * check digit, so most changes of one digit must be refused. A shape number
 * belongs to a country where the check knows no check digit, or where an
 * unchecked kind takes every number of the checked shape (Peru's nine-digit
 * foreigner card).
 */
const tax = {
    checked: `AM:01234565 AR:20055361682 AT:591199013 AU:83914571673
        AZ:1231231261 BA:4200211100005 BE:0403019261 BG:175074752
        BH:200000425500002 BR:39053344705 BY:200988541 CA:123456782
        CH:CHE100155212 CL:125319092 CN:91110000600037341L CO:2131234321
        CY:10259033P CZ:25596641 DE:136695976 DK:13585628 DO:101850043
        EC:1714307103001 EE:100931558 ES:54362315K FI:20774740 FR:552008443
        GB:980780684 GH:C0000803561 GN:693770885 GR:023456780 GT:39525503
        HR:33392005961 HU:12892312 ID:013000666091000 IE:6433435OA
        IL:516179157 IN:27AAPFU0939F1ZV IS:4504013150 IT:00743110157
        JP:5835678256246 KR:1168200276 LT:119511515 LU:15027442
        LV:40003521600 MA:001512572000078 MC:53000004605 ME:02000989
        MT:11679112 MZ:107705694 NL:111222333 NO:988077917 NZ:49091850
        PE:20512333797 PL:8567346215 PT:501964843 PY:800280610 RO:18547290
        RS:101134702 RU:123456789047 SC:123456782 SE:1234567897 SG:T01FC6132D
        SI:50223054 SK:2022749619 SV:06140507071048 TH:1112034563562
        TR:4540536920 TW:00501503 UA:32855961 UY:211003420017 VE:V114702834
        VN:0100112437 ZA:7503305044089`,
    shape: `AD:U132950X AF:1234567890 AI:1234567890 AL:J91402501L
        AO:5417054371 AW:12345678 BB:1000000000001 BZ:000005
        CK:12345 CR:0701610395 CW:123456789 DZ:00021600180833713010 EG:100531385
        FJ:501234567 FO:623857 GD:123456 GE:123456789 JM:123456789
        KE:P051365947M LI:1234567 MX:GODE561231GR8 NG:1234567890
        PH:123456789 PK:1234567 SM:24165 TN:1496298TPN000 US:912701234`,
};

const national = {
    checked: `AT:1237010180 BA:0101006500006 BE:85470003344 BG:7523169263
        BR:39053344705 CA:123456782 CH:7569217076985 CL:125319092
        CN:360426199101010071 CZ:7103192745 DE:36574261809 DO:00113918205
        EC:1714307103 EE:36805280109 ES:281234567840 FI:131052-308T
        FR:295109912611193 GR:01013099997 GT:1587564440904 HK:AB9876543
        HR:33392005961 IE:6433435F IL:39337423 IN:234123412346 IS:1201743399
        IT:RCCMNL83S18D969H KR:9710139019902 LT:33309240064 ME:0101006500006
        MK:0101006500006 MU:M090497290349B MX:BOXW310820HNERXN09
        NL:111222333 NO:15108695088 PL:44051401359 PT:123456789
        RO:1630615123457 RS:0101006500006 SE:198803200016 SI:0101006500006
        SK:7103192745 TH:1112034563562 TR:17291716060 TW:A200501505
        UY:12345672 ZA:7503305044089`,
    shape: `AO:000204688CA010 AR:20123456 BD:1234567890 BO:1234567SC
        CR:122200569906 CU:91021027775 DK:2110625629 DZ:00021600180833713010
        ET:123456789012 GB:HH012345D GE:01234567890 ID:3273015708900001
        LK:199439848733 MY:770305021234 MZ:110504162779A NG:12345678901
        NP:1234567890 PE:101174102 PK:5410498905786 PY:6001234 TT:1234567890
        TZ:19850312123456789012 US:536904399`,
};

const vat = {
    checked: `AT:ATU13585627 BE:BE0403019261 BG:BG175074752
        CH:CHE107787577IVA CY:CY10259033P CZ:CZ25123891 DE:DE136695976
        DK:DK13585628 EE:EE100931558 EL:EL023456780 ES:ESB58378431
        FI:FI20774740 FR:FR40303265045 GB:GB980780684 HR:HR33392005961
        HU:HU12892312 IE:IE6433435OA IT:IT00743110157 LT:LT119511515
        LU:LU15027442 LV:LV40003521600 MT:MT11679112 NL:NL004495445B01
        NO:NO995525828MVA PL:PL8567346215 PT:PT501964843 RO:RO18547290
        SE:SE123456789701 SI:SI50223054 SK:SK2022749619 XI:XI980780684`,
    shape: "",
};

const checks = [
    {
        name: "isTaxId",
        numbers: tax,
        countries: listTaxIdCountries(),
        check: (text: string, country: string) => isTaxId({ text, country }),
    },
    {
        name: "isNationalId",
        numbers: national,
        countries: listNationalIdCountries(),
        check: (text: string, country: string) =>
            isNationalId({ text, country }),
    },
    {
        name: "isVat",
        numbers: vat,
        countries: listVatCountries(),
        check: (text: string, country: string) => isVat({ text, country }),
    },
];

/** The `country:number` pairs of one list. */
function readPairs(list: string): [string, string][] {
    return list
        .split(/\s+/)
        .filter(Boolean)
        .map((pair) => pair.split(":") as [string, string]);
}

/** The share of one-digit changes of `text` that `check` refuses. */
function refusedShare(
    text: string,
    check: (changed: string) => boolean,
): number {
    let changes = 0;
    let refused = 0;
    for (let index = 0; index < text.length; index += 1) {
        if (!/\d/.test(text.charAt(index))) continue;
        for (const digit of "0123456789") {
            if (digit === text.charAt(index)) continue;
            changes += 1;
            const changed =
                text.slice(0, index) + digit + text.slice(index + 1);
            if (!check(changed)) refused += 1;
        }
    }

    return refused / changes;
}

describe("check digits and zeros of every country", () => {
    it.each(checks)("$name", ({ numbers, countries, check }) => {
        const checked = readPairs(numbers.checked);
        const all = [...checked, ...readPairs(numbers.shape)];
        expect(all.map(([country]) => country).sort()).toEqual(countries);

        expect(all.filter(([country, text]) => !check(text, country))).toEqual(
            [],
        );
        expect(
            checked.filter(
                ([country, text]) =>
                    refusedShare(text, (changed) => check(changed, country)) <=
                    0.5,
            ),
        ).toEqual([]);

        const zeros = all.flatMap(([country, text]) => [
            [country, text.replace(/\d/g, "0")],
            ...Array.from({ length: 20 }, (_, index) => [
                country,
                "0".repeat(index + 1),
            ]),
        ]);
        expect(
            zeros.filter(([country, text]) => check(text!, country!)),
        ).toEqual([]);
    });
});
