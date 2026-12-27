/*
 * Derived from stdnum 1.17.5.
 *
 * Copyright © 2020, David Koblas
 *
 * Permission is hereby granted, free of charge, to any person obtaining a
 * copy of this software and associated documentation files (the "Software"),
 * to deal in the Software without restriction, including without limitation
 * the rights to use, copy, modify, merge, publish, distribute, sublicense,
 * and/or sell copies of the Software, and to permit persons to whom the
 * Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
 * FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
 * DEALINGS IN THE SOFTWARE.
 */

import type { IdRuleType } from "./id-rule.type.js";
import { passesLuhn } from "../utils/checksum.util.js";
import {
    extraBeBis,
    extraBeNn,
    extraBgEgn,
    extraBrCpf,
    extraChSsn,
    extraClRut,
    extraCzRc,
    extraDeIdnr,
    extraDkCpr,
    extraEcCi,
    extraEeIk,
    extraEsDni,
    extraFiHetu,
    extraFrNif,
    extraFrNir,
    extraGbNino,
    extraGtCui,
    extraIdNik,
    extraIePps,
    extraIsKennitala,
    extraItCodiceFiscale,
    extraLtAsmens,
    extraNlBsn,
    extraPeCui,
    extraPtNif,
    extraRoCnp,
    extraSePersonnummer,
    extraThIdnr,
    extraUsSsn,
    extraUyNie,
    extraZaIdnr,
    prepareCrCpf,
    prepareSePersonnummer,
} from "../utils/id-extra-shared.util.js";
import { passesMod1110 } from "../utils/mod11-10.util.js";
import {
    extraAtVnr,
    extraBaJmbg,
    extraBgPnf,
    extraCaBcBhn,
    extraCnRic,
    extraCuNi,
    extraDeSvnr,
    extraDoCedula,
    extraEsNss,
    extraGrAmka,
    extraHkHkid,
    extraInAadhaar,
    extraInEpic,
    extraKrRrn,
    extraMuNid,
    extraMxCurp,
    extraMyNric,
    extraNlOnderwijsnummer,
    extraNoFodselsnummer,
    extraPlPesel,
    extraPtCc,
    extraTrTckimlik,
    extraTwNatid,
    extraTwTaxCode,
    extraUyCedula,
} from "../utils/national-extra.util.js";

/**
 * National identity rules by ISO 3166-1 alpha-2 country.
 *
 * These are numbers of people: a kind or a prefix that only a company holds
 * belongs in the tax table.
 */
export const nationalIdRulesByCountry: Readonly<
    Record<string, readonly IdRuleType[]>
> = {
    AO: [{ id: "ao_bi", separators: " -.", pattern: /^\d{9}[A-Z]{2}\d{3}$/ }],
    AR: [{ id: "ar_dni", separators: " .", pattern: /^\d{7,8}$/ }],
    AT: [
        {
            id: "at_vnr",
            separators: " -",
            pattern: /^[1-9]\d{9}$/,
            extra: extraAtVnr,
        },
    ],
    BA: [
        {
            id: "ba_jmbg",
            separators: " -",
            pattern: /^\d{13}$/,
            extra: extraBaJmbg,
        },
    ],
    BD: [
        {
            id: "bd_nid",
            separators: " -./,",
            pattern: /^(\d{10}|\d{13}|\d{17})$/,
        },
    ],
    BE: [
        {
            id: "be_bis",
            separators: " -.",
            pattern: /^\d{11}$/,
            extra: extraBeBis,
        },
        {
            id: "be_nn",
            separators: " -.",
            pattern: /^\d{11}$/,
            extra: extraBeNn,
        },
    ],
    BG: [
        {
            id: "bg_egn",
            separators: " -.",
            pattern: /^\d{10}$/,
            extra: extraBgEgn,
        },
        {
            id: "bg_pnf",
            separators: " -.",
            pattern: /^\d{10}$/,
            extra: extraBgPnf,
        },
    ],
    BO: [
        {
            id: "bo_ci",
            separators: " -.",
            pattern: /^\d{7,8}(?:LP|OR|PT|CB|CH|TJ|SC|BE|PD)[0-9A-Z]{0,2}$/,
        },
    ],
    BR: [
        {
            id: "br_cpf",
            separators: " -.",
            pattern: /^\d{11}$/,
            extra: extraBrCpf,
        },
    ],
    CA: [
        {
            id: "ca_sin",
            separators: " -",
            pattern: /^[1-79]\d{8}$/,
            extra: passesLuhn,
        },
        {
            id: "ca_bc_bhn",
            separators: " -",
            pattern: /^9\d{9}$/,
            extra: extraCaBcBhn,
        },
    ],
    CH: [
        {
            id: "ch_ssn",
            separators: " -.",
            pattern: /^\d{13}$/,
            extra: extraChSsn,
        },
    ],
    CL: [
        {
            id: "cl_rut",
            separators: " -.",
            prefixes: ["CL"],
            pattern: /^\d{7,8}[0-9K]$/,
            extra: extraClRut,
        },
    ],
    CN: [
        {
            id: "cn_ric",
            separators: " ",
            pattern: /^\d{17}[\dX]$/,
            extra: extraCnRic,
        },
    ],
    CR: [
        {
            id: "cr_cpf",
            separators: " ",
            prepare: prepareCrCpf,
            pattern: /^0\d{9}$/,
        },
        { id: "cr_cr", separators: " -", pattern: /^1\d{10,11}$/ },
    ],
    CU: [
        { id: "cu_ni", separators: " ", pattern: /^\d{11}$/, extra: extraCuNi },
    ],
    CZ: [
        {
            id: "cz_rc",
            separators: " /",
            pattern: /^\d{9,10}$/,
            extra: extraCzRc,
        },
    ],
    DE: [
        {
            id: "de_idnr",
            separators: " -./,",
            pattern: /^[1-9]\d{10}$/,
            extra: extraDeIdnr,
        },
        {
            id: "de_svnr",
            separators: " -./,",
            pattern: /^\d{4}(?:0[1-9]|1[0-2])\d{2}[A-Z]\d{3}$/,
            extra: extraDeSvnr,
        },
    ],
    DK: [
        {
            id: "dk_cpr",
            separators: " -",
            pattern: /^\d{10}$/,
            extra: extraDkCpr,
        },
    ],
    DO: [
        {
            id: "do_cedula",
            separators: " -",
            pattern: /^\d+$/,
            extra: extraDoCedula,
        },
    ],
    DZ: [
        {
            id: "dz_nif",
            separators: " -",
            pattern: /^\d{15}(\d{5})?$/,
        },
    ],
    EC: [
        {
            id: "ec_ci",
            separators: " -",
            pattern: /^\d{10}$/,
            extra: extraEcCi,
        },
    ],
    EE: [
        { id: "ee_ik", separators: " ", pattern: /^\d{11}$/, extra: extraEeIk },
    ],
    ES: [
        {
            id: "es_dni",
            separators: " -./",
            pattern: /^[0-9KLM]\d{7}[A-Z]$/,
            extra: extraEsDni,
        },
        {
            id: "es_nie",
            separators: " -./",
            pattern: /^[XYZ]\d{7}[A-Z]$/,
            extra: extraEsDni,
        },
        {
            id: "es_nss",
            separators: " -/",
            pattern: /^(?:0[1-9]|[1-4]\d|50|53|66)\d{10}$/,
            extra: extraEsNss,
        },
    ],
    ET: [{ id: "et_nid", separators: " -./,", pattern: /^\d{12}$/ }],
    FI: [
        {
            id: "fi_hetu",
            separators: " ",
            pattern: /^\d{6}[-+A-FUVWXY]\d{3}[0-9A-Z]$/,
            extra: extraFiHetu,
        },
    ],
    FR: [
        {
            id: "fr_nif",
            separators: " ",
            pattern: /^[0-3]\d{12}$/,
            extra: extraFrNif,
        },
        {
            id: "fr_nir",
            separators: " .",
            pattern: /^\d{5}(\d{2}|2[AB])\d{8}$/,
            extra: extraFrNir,
        },
    ],
    GB: [
        {
            id: "gb_nino",
            separators: " -.",
            pattern: /^[A-Z]{2}\d{6}[A-D]?$/,
            extra: extraGbNino,
        },
    ],
    GE: [{ id: "ge_nid", separators: " -./,", pattern: /^\d{11}$/ }],
    GR: [
        {
            id: "gr_amka",
            separators: " -",
            pattern: /^\d{11}$/,
            extra: extraGrAmka,
        },
    ],
    GT: [
        {
            id: "gt_cui",
            separators: " -",
            pattern: /^\d{13}$/,
            extra: extraGtCui,
        },
    ],
    HK: [
        {
            id: "hk_hkid",
            separators: " -()",
            pattern: /^[A-NP-Z]{1,2}\d{6}[0-9A]$/,
            extra: extraHkHkid,
        },
    ],
    HR: [
        {
            id: "hr_oib",
            separators: " -",
            prefixes: ["HR"],
            pattern: /^\d{11}$/,
            extra: passesMod1110,
        },
    ],
    ID: [
        {
            id: "id_nik",
            separators: " -.",
            pattern: /^\d{16}$/,
            extra: extraIdNik,
        },
    ],
    IE: [
        {
            id: "ie_pps",
            separators: " -",
            pattern: /^\d{7}[A-W][ABWTX]?$/,
            extra: extraIePps,
        },
    ],
    IL: [
        {
            id: "il_idnr",
            separators: " -",
            pattern: /^\d{1,9}$/,
            extra: passesLuhn,
        },
    ],
    IN: [
        {
            id: "in_aadhaar",
            separators: " -",
            pattern: /^[2-9]\d{11}$/,
            extra: extraInAadhaar,
        },
        {
            id: "in_vid",
            separators: " -",
            pattern: /^[2-9]\d{15}$/,
            extra: extraInAadhaar,
        },
        {
            id: "in_epic",
            separators: " -",
            pattern: /^[A-Z]{3}\d{7}$/,
            extra: extraInEpic,
        },
    ],
    IS: [
        {
            id: "is_kennitala",
            separators: " -",
            pattern: /^(?:0[1-9]|[12]\d|3[01])\d{7}[09]$/,
            extra: extraIsKennitala,
        },
    ],
    IT: [
        {
            id: "it_codicefiscale",
            separators: " -:",
            pattern:
                /^[A-Z]{6}[0-9LMNP-V]{2}[A-EHLMPRST][0-9LMNP-V]{2}[A-Z][0-9LMNP-V]{3}[A-Z]$/,
            extra: extraItCodiceFiscale,
        },
    ],
    KR: [
        {
            id: "kr_rrn",
            separators: " -/",
            pattern: /^\d{13}$/,
            extra: extraKrRrn,
        },
    ],
    LK: [{ id: "lk_nic", separators: " -", pattern: /^\d{9}[VX]$|^\d{12}$/ }],
    LT: [
        {
            id: "lt_asmens",
            separators: " -/",
            pattern: /^\d{11}$/,
            extra: extraLtAsmens,
        },
    ],
    ME: [
        {
            id: "me_jmbg",
            separators: " -",
            pattern: /^\d{13}$/,
            extra: extraBaJmbg,
        },
    ],
    MK: [
        {
            id: "mk_jmbg",
            separators: " -",
            pattern: /^\d{13}$/,
            extra: extraBaJmbg,
        },
    ],
    MU: [
        {
            id: "mu_nid",
            separators: " ",
            pattern: /^[A-Z]\d{12}[0-9A-Z]$/,
            extra: extraMuNid,
        },
    ],
    MX: [
        {
            id: "mx_curp",
            separators: " ",
            pattern: /^[A-Z]{4}\d{6}[HMX][A-Z]{5}[0-9A-Z]\d$/,
            extra: extraMxCurp,
        },
    ],
    MY: [
        {
            id: "my_nric",
            separators: " -*",
            pattern: /^\d{12}$/,
            extra: extraMyNric,
        },
    ],
    MZ: [{ id: "mz_bi", separators: " -.", pattern: /^\d{12}[A-Z]$/ }],
    NG: [{ id: "ng_nid", separators: " -./,", pattern: /^\d{11}$/ }],
    NL: [
        {
            id: "nl_bsn",
            separators: " -.",
            pattern: /^\d{8,9}$/,
            extra: extraNlBsn,
        },
        {
            id: "nl_onderwijsnummer",
            separators: " -.",
            pattern: /^10\d{7}$/,
            extra: extraNlOnderwijsnummer,
        },
    ],
    NO: [
        {
            id: "no_fodselsnummer",
            separators: " -:",
            pattern: /^\d{11}$/,
            extra: extraNoFodselsnummer,
        },
    ],
    NP: [{ id: "np_nid", separators: " -./,", pattern: /^\d{10}$/ }],
    PE: [
        { id: "pe_ce", separators: " -", pattern: /^\d{9}$/ },
        {
            id: "pe_cui",
            separators: " -",
            pattern: /^\d{8}[0-9A-Z]?$/,
            extra: extraPeCui,
        },
    ],
    PK: [
        {
            id: "pk_cnic",
            separators: " -",
            pattern: /^[1-7]\d{11}[1-9]$/,
        },
    ],
    PL: [
        {
            id: "pl_pesel",
            separators: " -",
            pattern: /^\d{11}$/,
            extra: extraPlPesel,
        },
    ],
    PT: [
        {
            id: "pt_cc",
            separators: " ",
            pattern: /^\d{9}[A-Z0-9]{2}\d$/,
            extra: extraPtCc,
        },
        {
            id: "pt_nif",
            separators: " -.",
            prefixes: ["PT"],
            pattern: /^[1-4]\d{8}$/,
            extra: extraPtNif,
        },
    ],
    PY: [{ id: "py_cedula", separators: " .-", pattern: /^\d{5,7}$/ }],
    RO: [
        {
            id: "ro_cnp",
            separators: " -",
            pattern:
                /^[1-9]\d{6}(?:0[1-9]|[1-3]\d|4[0-8]|5[12]|70|8[0-3])\d{4}$/,
            extra: extraRoCnp,
        },
    ],
    RS: [
        {
            id: "rs_jmbg",
            separators: " -",
            pattern: /^\d{13}$/,
            extra: extraBaJmbg,
        },
    ],
    SE: [
        {
            id: "se_personnummer",
            separators: " :",
            prepare: prepareSePersonnummer,
            pattern: /^\d{6}[-+]\d{4}$|^\d{8}[-+]\d{4}$/,
            extra: extraSePersonnummer,
        },
    ],
    SI: [
        {
            id: "si_emso",
            separators: " -",
            pattern: /^\d{13}$/,
            extra: extraBaJmbg,
        },
    ],
    SK: [
        {
            id: "sk_rc",
            separators: " /",
            pattern: /^\d{9,10}$/,
            extra: extraCzRc,
        },
    ],
    TH: [
        {
            id: "th_idnr",
            separators: " -",
            pattern: /^[1-8]\d{12}$/,
            extra: extraThIdnr,
        },
    ],
    TR: [
        {
            id: "tr_tckimlik",
            separators: "",
            pattern: /^[1-9]\d{10}$/,
            extra: extraTrTckimlik,
        },
    ],
    TT: [{ id: "tt_nid", separators: " -./,", pattern: /^\d{10}$/ }],
    TW: [
        {
            id: "tw_natid",
            separators: " -",
            pattern: /^[A-Z][1-28-9]\d{8}$/,
            extra: extraTwNatid,
        },
        {
            id: "tw_ui",
            separators: " -",
            pattern: /^[A-Z][A-D]\d{8}$/,
            extra: extraTwNatid,
        },
        {
            id: "tw_tax_code",
            separators: " -",
            pattern: /^(?:9\d{6}|\d{8}[A-Z]{2})$/,
            extra: extraTwTaxCode,
        },
    ],
    TZ: [{ id: "tz_nid", separators: " -./,", pattern: /^\d{20}$/ }],
    US: [
        {
            id: "us_ssn",
            separators: "- ",
            pattern: /^\d{9}$/,
            extra: extraUsSsn,
        },
    ],
    UY: [
        {
            id: "uy_nie",
            separators: " -.",
            pattern: /^\d{9}$/,
            extra: extraUyNie,
        },
        {
            id: "uy_cedula",
            separators: " -/.",
            pattern: /^\d{8}$/,
            extra: extraUyCedula,
        },
    ],
    ZA: [
        {
            id: "za_idnr",
            separators: " ",
            pattern: /^\d{10}[01]\d{2}$/,
            extra: extraZaIdnr,
        },
    ],
};
