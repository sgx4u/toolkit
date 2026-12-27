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
import {
    atUidRule,
    beVatRule,
    bgVatRule,
    chVatRule,
    cyVatRule,
    czDicRule,
    deVatRule,
    dkCvrRule,
    eeKmkrRule,
    esNifRule,
    fiAlvRule,
    frTvaRule,
    gbVatRule,
    grVatRule,
    hrOibRule,
    huAnumRule,
    ieVatRule,
    itIvaRule,
    ltPvmRule,
    luTvaRule,
    lvPvnRule,
    mtVatRule,
    nlBtwRule,
    noMvaRule,
    plNipRule,
    ptNifRule,
    roCifRule,
    seVatRule,
    siDdvRule,
    skDphRule,
} from "./vat-rules.data.js";
import { passesLuhn } from "../utils/checksum.util.js";
import {
    extraAtTin,
    extraBeNn,
    extraBgEgn,
    extraBrCpf,
    extraChSsn,
    extraClRut,
    extraCzRc,
    extraDeIdnr,
    extraDkCpr,
    extraEeIk,
    extraFiHetu,
    extraFrNif,
    extraFrNir,
    extraGbNino,
    extraGtCui,
    extraIdNpwp,
    extraIePps,
    extraInPan,
    extraIsKennitala,
    extraItCodiceFiscale,
    extraLtAsmens,
    extraNlBsn,
    extraPeCui,
    extraSePersonnummer,
    extraThIdnr,
    extraUsSsn,
    extraUyNie,
    extraZaIdnr,
    ikCheck,
    prepareCrCpf,
    prepareSePersonnummer,
} from "../utils/id-extra-shared.util.js";
import { passesMod1110 } from "../utils/mod11-10.util.js";
import {
    dropLeadingZeros,
    extraAlNipt,
    extraAmTin,
    extraArCuit,
    extraAuAbn,
    extraAuTfn,
    extraAzTin,
    extraBaJib,
    extraBaVat,
    extraBhVat,
    extraBrCnpj,
    extraByUnp,
    extraCaBn,
    extraCaQst,
    extraChUid,
    extraCnUscc,
    extraCoNit,
    extraCzIco,
    extraDoRnc,
    extraEcRuc,
    extraFiAlv,
    extraFrSiret,
    extraFrTva,
    extraGbUtr,
    extraGhTin,
    extraGtNit,
    extraInGstin,
    extraJpCn,
    extraKrBrn,
    extraMaIce,
    extraMePib,
    extraMxRfc,
    extraMzNuit,
    extraNoOrgnr,
    extraNzIrd,
    extraPeRuc,
    extraPlRegon,
    extraPyRuc,
    extraRoOnrc,
    extraRuInn,
    extraScTin,
    extraSgUen,
    extraSmCoe,
    extraSvNit,
    extraTrVkn,
    extraTwUbn,
    extraUaEdrpou,
    extraUaRntrc,
    extraUsEin,
    extraUyRut,
    extraVeRif,
    extraVnMst,
    prepareAzTin,
    prepareByUnp,
    prepareChUid,
    prepareRoOnrc,
    prepareTnMf,
} from "../utils/tax-extra.util.js";

/**
 * Tax identification rules by ISO 3166-1 alpha-2 country.
 */
export const taxIdRulesByCountry: Readonly<
    Record<string, readonly IdRuleType[]>
> = {
    AD: [
        {
            id: "ad_nrt",
            separators: " -.",
            pattern: /^(?:F[0-6]|[AL]7|[CDEGOPU]\d)\d{5}[A-Z]$/,
        },
    ],
    AF: [{ id: "af_tin", separators: " -./", pattern: /^\d{10}$/ }],
    AI: [{ id: "ai_tin", separators: " -", pattern: /^[12]\d{9}$/ }],
    AL: [
        {
            id: "al_nipt",
            separators: " ",
            prefixes: ["(AL)", "AL"],
            pattern: /^[A-M]\d{8}[A-Z]$/,
            extra: extraAlNipt,
        },
    ],
    AM: [
        {
            id: "am_tin",
            separators: " -./",
            pattern: /^\d{8}$/,
            extra: extraAmTin,
        },
    ],
    AO: [
        {
            id: "ao_nif",
            separators: " -.",
            pattern: /^(?:\d{10}|\d{9}[A-Z]{2}\d{3})$/,
        },
    ],
    AR: [
        {
            id: "ar_cuit",
            separators: " -",
            pattern: /^(?:2[0347]|3[034]|5[015])\d{9}$/,
            extra: extraArCuit,
        },
        { id: "ar_dni", separators: " .", pattern: /^\d{7,8}$/ },
    ],
    AT: [
        {
            id: "at_businessid",
            separators: " -./",
            prefixes: ["FN"],
            pattern: /^\d+[A-Z]$/,
        },
        {
            id: "at_tin",
            separators: " -./,",
            pattern: /^\d{9}$/,
            extra: extraAtTin,
        },
        atUidRule,
    ],
    AU: [
        {
            id: "au_abn",
            separators: " ",
            pattern: /^\d{11}$/,
            extra: extraAuAbn,
        },
        {
            id: "au_tfn",
            separators: " ",
            pattern: /^\d{8,9}$/,
            extra: extraAuTfn,
        },
    ],
    AW: [{ id: "aw_tin", separators: " -./", pattern: /^\d{8}$/ }],
    AZ: [
        { id: "az_pin", separators: " ", pattern: /^[0-9A-NP-Z]{7}$/ },
        {
            id: "az_tin",
            separators: " -",
            prepare: prepareAzTin,
            pattern: /^\d{9}[12]$/,
            extra: extraAzTin,
        },
    ],
    BA: [
        {
            id: "ba_jib",
            separators: " -./",
            pattern: /^(?:4[1-68]\d|49[4-7]|50[0-4]|6\d{2})\d{10}$/,
            extra: extraBaJib,
        },
        {
            id: "ba_vat",
            separators: " -./",
            prefixes: ["BA"],
            pattern: /^(?:[1-68]\d|9[4-7])\d{10}$/,
            extra: extraBaVat,
        },
    ],
    BB: [{ id: "bb_tin", separators: " -./", pattern: /^1\d{12}$/ }],
    BE: [
        beVatRule,
        {
            id: "be_nn",
            separators: " -.",
            pattern: /^\d{11}$/,
            extra: extraBeNn,
        },
    ],
    BG: [
        bgVatRule,
        {
            id: "bg_egn",
            separators: " -.",
            pattern: /^\d{10}$/,
            extra: extraBgEgn,
        },
    ],
    BH: [
        {
            id: "bh_vat",
            separators: " -./",
            pattern: /^2\d{14}$/,
            extra: extraBhVat,
        },
    ],
    BR: [
        {
            id: "br_cnpj",
            separators: " -./",
            pattern: /^[0-9A-Z]{12}\d{2}$/,
            extra: extraBrCnpj,
        },
        {
            id: "br_cpf",
            separators: " -.",
            pattern: /^\d{11}$/,
            extra: extraBrCpf,
        },
    ],
    BY: [
        {
            id: "by_unp",
            separators: " -/",
            prepare: prepareByUnp,
            pattern: /^(?:[1-7]\d|[ABCEHKM][ABCEHKMOPT])\d{7}$/,
            extra: extraByUnp,
        },
    ],
    BZ: [
        {
            id: "bz_tin",
            separators: " -",
            pattern: /^\d{6}(?:10|13|66)?$/,
        },
    ],
    CA: [
        {
            id: "ca_bn",
            separators: " -",
            pattern: /^\d{9}(?:R[CMPT]\d{4})?$/,
            extra: extraCaBn,
        },
        {
            id: "ca_sin",
            separators: " -",
            pattern: /^[1-79]\d{8}$/,
            extra: passesLuhn,
        },
        {
            id: "ca_qst",
            separators: " -",
            pattern: /^\d{10}[A-Z]{2}(?!0000)\d{4}$/,
            extra: extraCaQst,
        },
        { id: "ca_pst", separators: " -", pattern: /^PST\d{8}$/ },
    ],
    CH: [
        {
            id: "ch_ssn",
            separators: " -.",
            pattern: /^\d{13}$/,
            extra: extraChSsn,
        },
        {
            id: "ch_uid",
            separators: " -.",
            prepare: prepareChUid,
            pattern: /^CHE\d{9}$/,
            extra: extraChUid,
        },
        chVatRule,
    ],
    CK: [{ id: "ck_tin", separators: " -./", pattern: /^\d{5}$/ }],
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
            id: "cn_uscc",
            separators: " -",
            pattern: /^\d{8}[0-9A-HJ-NP-RTUWXY]{10}$/,
            extra: extraCnUscc,
        },
    ],
    CO: [
        {
            id: "co_nit",
            separators: ",.- ",
            pattern: /^\d{8,16}$/,
            extra: extraCoNit,
        },
    ],
    CR: [
        {
            id: "cr_cpf",
            separators: " ",
            prepare: prepareCrCpf,
            pattern: /^0\d{9}$/,
        },
    ],
    CW: [{ id: "cw_tin", separators: " -./", pattern: /^\d{9}$/ }],
    CY: [cyVatRule],
    CZ: [
        czDicRule,
        {
            id: "cz_ico",
            separators: " -./",
            pattern: /^[0-8]\d{7}$/,
            extra: extraCzIco,
        },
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
            id: "de_stnr",
            separators: " -./,",
            pattern:
                /^(?:\d{10,11}|(?:1[01]|2[1-46-8]|3[0-2]|4[01]|[59]\d)\d{2}0\d{8})$/,
        },
        deVatRule,
    ],
    DK: [
        dkCvrRule,
        {
            id: "dk_cpr",
            separators: " -",
            pattern: /^\d{10}$/,
            extra: extraDkCpr,
        },
    ],
    DO: [
        {
            id: "do_rnc",
            separators: " -",
            pattern: /^(?:\d{9}|10233317)$/,
            extra: extraDoRnc,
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
            id: "ec_ruc",
            separators: " -.",
            pattern: /^\d{13}$/,
            extra: extraEcRuc,
        },
    ],
    EE: [
        eeKmkrRule,
        {
            id: "ee_registrikood",
            separators: " -/",
            pattern: /^[1789]\d{7}$/,
            extra: ikCheck,
        },
        { id: "ee_ik", separators: " ", pattern: /^\d{11}$/, extra: extraEeIk },
    ],
    EG: [{ id: "eg_tn", separators: " -/", pattern: /^\d{9}$/ }],
    ES: [esNifRule],
    FI: [
        fiAlvRule,
        {
            id: "fi_ytunnus",
            separators: " -",
            pattern: /^\d{8}$/,
            extra: extraFiAlv,
        },
        {
            id: "fi_hetu",
            separators: " ",
            pattern: /^\d{6}[-+A-FUVWXY]\d{3}[0-9A-Z]$/,
            extra: extraFiHetu,
        },
    ],
    FJ: [
        {
            id: "fj_tin",
            separators: " -./",
            pattern: /^(?:(?:0[1-9]|1\d|2[0-6]|[3-9]0|75)\d{7}|29\d{8})$/,
        },
    ],
    FO: [
        {
            id: "fo_vn",
            separators: " -.",
            prefixes: ["FO"],
            pattern: /^\d{6}$/,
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
            id: "fr_siren",
            separators: " .",
            pattern: /^\d{9}$/,
            extra: passesLuhn,
        },
        {
            id: "fr_siret",
            separators: " -/.",
            pattern: /^\d{14}$/,
            extra: extraFrSiret,
        },
        frTvaRule,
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
        {
            id: "gb_utr",
            separators: " ",
            pattern: /^\d{10}$/,
            extra: extraGbUtr,
        },
        gbVatRule,
    ],
    GD: [{ id: "gd_tin", separators: " -./", pattern: /^\d{6}$/ }],
    GE: [{ id: "ge_tin", separators: " -./", pattern: /^\d{9}(\d{2})?$/ }],
    GH: [
        {
            id: "gh_tin",
            separators: " -",
            pattern: /^[PCGQV]00\d{7}[\dX]$/,
            extra: extraGhTin,
        },
    ],
    GN: [
        {
            id: "gn_nifp",
            separators: " -",
            pattern: /^\d{9}$/,
            extra: passesLuhn,
        },
    ],
    GR: [grVatRule],
    GT: [
        {
            id: "gt_cui",
            separators: " -",
            pattern: /^\d{13}$/,
            extra: extraGtCui,
        },
        {
            id: "gt_nit",
            separators: " -",
            pattern: /^\d{1,11}[0-9K]$/,
            extra: extraGtNit,
        },
    ],
    HR: [hrOibRule],
    HU: [huAnumRule],
    ID: [
        {
            id: "id_npwp",
            separators: " -.",
            pattern: /^\d{15,16}$/,
            extra: extraIdNpwp,
        },
    ],
    IE: [
        ieVatRule,
        {
            id: "ie_pps",
            separators: " -",
            pattern: /^\d{7}[A-W][ABHWTX]?$/,
            extra: extraIePps,
        },
    ],
    IL: [
        {
            id: "il_hp",
            separators: " -",
            pattern: /^5\d{8}$/,
            extra: passesLuhn,
        },
        {
            id: "il_idnr",
            separators: " -",
            pattern: /^\d{1,9}$/,
            extra: passesLuhn,
        },
    ],
    IN: [
        {
            id: "in_pan",
            separators: " -",
            pattern: /^[A-Z]{5}\d{4}[A-Z]$/,
            extra: extraInPan,
        },
        {
            id: "in_gstin",
            separators: " -",
            pattern: /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
            extra: extraInGstin,
        },
    ],
    IS: [
        {
            id: "is_kennitala",
            separators: " -",
            pattern: /^\d{9}[09]$/,
            extra: extraIsKennitala,
        },
        {
            id: "is_vsk",
            separators: " -",
            prefixes: ["IS"],
            pattern: /^\d{5,6}$/,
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
        itIvaRule,
    ],
    JM: [{ id: "jm_tin", separators: " -./,", pattern: /^\d{9}$/ }],
    JP: [
        {
            id: "jp_cn",
            separators: " -",
            pattern: /^\d{13}$/,
            extra: extraJpCn,
        },
    ],
    KE: [{ id: "ke_pin", separators: " -", pattern: /^[AP]\d{9}[A-Z]$/ }],
    KR: [
        {
            id: "kr_brn",
            separators: " -",
            pattern: /^(?!0|100)\d{3}(?!00)\d{2}(?!0000)\d{5}$/,
            extra: extraKrBrn,
        },
    ],
    LI: [
        {
            id: "li_peid",
            separators: " .",
            prepare: dropLeadingZeros,
            pattern: /^\d{4,12}$/,
        },
    ],
    LT: [
        ltPvmRule,
        {
            id: "lt_asmens",
            separators: " -/",
            pattern: /^\d{11}$/,
            extra: extraLtAsmens,
        },
    ],
    LU: [luTvaRule],
    LV: [lvPvnRule],
    MA: [
        {
            id: "ma_ice",
            separators: " -/",
            pattern: /^\d{15}$/,
            extra: extraMaIce,
        },
    ],
    MC: [
        {
            id: "mc_tva",
            separators: " ",
            prefixes: ["FR"],
            pattern: /^[0-9A-HJ-NP-Z]{2}000\d{6}$/,
            extra: extraFrTva,
        },
    ],
    ME: [
        {
            id: "me_pib",
            separators: " -",
            pattern: /^\d{8}$/,
            extra: extraMePib,
        },
    ],
    MT: [mtVatRule],
    MX: [
        {
            id: "mx_rfc",
            separators: "-_ ",
            pattern:
                /^(?:[A-Z&Ñ]{4}\d{6}(?:[0-9A-Z]{3})?|[A-Z&Ñ]{3}\d{6}[0-9A-Z]{3})$/,
            extra: extraMxRfc,
        },
    ],
    MZ: [
        {
            id: "mz_nuit",
            separators: " -.",
            pattern: /^\d{9}$/,
            extra: extraMzNuit,
        },
    ],
    NG: [{ id: "ng_tin", separators: " -./,", pattern: /^\d{10}$/ }],
    NL: [
        nlBtwRule,
        {
            id: "nl_bsn",
            separators: " -.",
            pattern: /^\d{8,9}$/,
            extra: extraNlBsn,
        },
    ],
    NO: [
        noMvaRule,
        {
            id: "no_orgnr",
            separators: " -/",
            pattern: /^\d{9}$/,
            extra: extraNoOrgnr,
        },
    ],
    NZ: [
        {
            id: "nz_ird",
            separators: " -",
            prefixes: ["NZ"],
            pattern: /^\d{8,9}$/,
            extra: extraNzIrd,
        },
    ],
    PE: [
        {
            id: "pe_cui",
            separators: " -",
            pattern: /^\d{8}[0-9A-Z]?$/,
            extra: extraPeCui,
        },
        {
            id: "pe_ruc",
            separators: " -",
            pattern: /^(?:1[0567]|20)\d{9}$/,
            extra: extraPeRuc,
        },
    ],
    PH: [{ id: "ph_tin", separators: " -./,", pattern: /^\d{9}(\d{3})?$/ }],
    PK: [{ id: "pk_ntn", separators: " -", pattern: /^\d{7}$/ }],
    PL: [
        plNipRule,
        {
            id: "pl_regon",
            separators: " -",
            pattern: /^\d{9}(\d{5})?$/,
            extra: extraPlRegon,
        },
    ],
    PT: [ptNifRule],
    PY: [
        {
            id: "py_ruc",
            separators: " -",
            pattern: /^\d{5,9}$/,
            extra: extraPyRuc,
        },
    ],
    RO: [
        roCifRule,
        {
            id: "ro_onrc",
            separators: "",
            prepare: prepareRoOnrc,
            pattern: /^[JFC].+$/,
            extra: extraRoOnrc,
        },
    ],
    RS: [
        {
            id: "rs_pib",
            separators: " -.",
            prefixes: ["RS"],
            pattern: /^\d{9}$/,
            extra: passesMod1110,
        },
    ],
    RU: [
        {
            id: "ru_inn",
            separators: " ",
            pattern: /^\d{10}(\d{2})?$/,
            extra: extraRuInn,
        },
    ],
    SC: [
        {
            id: "sc_tin",
            separators: " -./",
            pattern: /^\d{9}$/,
            extra: extraScTin,
        },
    ],
    SE: [
        {
            id: "se_orgnr",
            separators: " -.",
            pattern: /^\d{10}$/,
            extra: passesLuhn,
        },
        seVatRule,
        {
            id: "se_personnummer",
            separators: " :",
            prepare: prepareSePersonnummer,
            pattern: /^\d{6}[-+]\d{4}$|^\d{8}[-+]\d{4}$/,
            extra: extraSePersonnummer,
        },
    ],
    SG: [
        {
            id: "sg_uen",
            separators: " ",
            pattern: /^(?:\d{8,9}[A-Z]|[RST]\d{2}[A-Z]{2}\d{4}[0-9A-Z])$/,
            extra: extraSgUen,
        },
    ],
    SI: [siDdvRule],
    SK: [
        skDphRule,
        {
            id: "sk_rc",
            separators: " /",
            pattern: /^\d{9,10}$/,
            extra: extraCzRc,
        },
    ],
    SM: [
        {
            id: "sm_coe",
            separators: " .",
            prepare: dropLeadingZeros,
            pattern: /^\d{1,5}$/,
            extra: extraSmCoe,
        },
    ],
    SV: [
        {
            id: "sv_nit",
            separators: " -",
            prefixes: ["SV"],
            pattern: /^[019]\d{13}$/,
            extra: extraSvNit,
        },
    ],
    TH: [
        {
            id: "th_tin",
            separators: " -",
            pattern: /^[0-8]\d{12}$/,
            extra: extraThIdnr,
        },
    ],
    TN: [
        {
            id: "tn_mf",
            separators: " /.-",
            prepare: prepareTnMf,
            pattern: /^\d{7}[A-HJ-NP-TV-Z](?:[ABDNP](?:[CMNP]000|E\d{3}))?$/,
        },
    ],
    TR: [
        {
            id: "tr_vkn",
            separators: "",
            pattern: /^\d{10}$/,
            extra: extraTrVkn,
        },
    ],
    TW: [
        {
            id: "tw_ubn",
            separators: " -",
            pattern: /^\d{8}$/,
            extra: extraTwUbn,
        },
    ],
    UA: [
        {
            id: "ua_edrpou",
            separators: " ",
            pattern: /^\d{8}$/,
            extra: extraUaEdrpou,
        },
        {
            id: "ua_rntrc",
            separators: " ",
            pattern: /^\d{10}$/,
            extra: extraUaRntrc,
        },
    ],
    US: [
        {
            id: "us_ein",
            separators: "- ",
            pattern: /^\d{9}$/,
            extra: extraUsEin,
        },
        {
            // The groups the IRS issues, and 93 for a pending adoption (ATIN).
            id: "us_itin",
            separators: "- ",
            pattern: /^9\d{2}(?:5\d|6[0-5]|7\d|8[0-8]|9\d)\d{4}$/,
        },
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
            id: "uy_rut",
            separators: " -",
            prefixes: ["UY"],
            pattern: /^(?:0[1-9]|1\d|2[0-2])(?!000000)\d{6}001\d$/,
            extra: extraUyRut,
        },
    ],
    VE: [
        {
            id: "ve_rif",
            separators: " -",
            pattern: /^[VEJPG]\d{9}$/,
            extra: extraVeRif,
        },
    ],
    VN: [
        {
            id: "vn_mst",
            separators: " -.",
            pattern: /^(?!00|\d{2}0{7})\d{10}(?!000)(?:\d{3})?$/,
            extra: extraVnMst,
        },
    ],
    ZA: [
        {
            id: "za_tin",
            separators: " -/",
            pattern: /^[01239]\d{9}$/,
            extra: passesLuhn,
        },
        {
            id: "za_idnr",
            separators: " ",
            pattern: /^\d{10}[01]\d{2}$/,
            extra: extraZaIdnr,
        },
        { id: "za_vat", separators: " ", pattern: /^4\d{9}$/ },
    ],
};
