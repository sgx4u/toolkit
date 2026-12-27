/*
 * Derived from stdnum 1.17.5 (MIT). Its copyright and permission notice is in
 * `src/data/tax-id.data.ts`.
 *
 * The rules of the numbers that are VAT numbers. `isTaxId` and `isVat` share
 * them, so the two agree; each rule is a separate constant, so a bundler keeps
 * only the ones that are imported.
 */

import type { IdRuleType } from "./id-rule.type.js";
import {
    extraAtUid,
    extraEsNif,
    extraItIva,
    extraPtNif,
    ikCheck,
} from "../utils/id-extra-shared.util.js";
import { passesMod1110 } from "../utils/mod11-10.util.js";
import {
    extraBeVat,
    extraBgVat,
    extraChUid,
    extraCyVat,
    extraCzDic,
    extraDkCvr,
    extraEeKmkr,
    extraFiAlv,
    extraFrTva,
    extraGbVat,
    extraGrVat,
    extraHuAnum,
    extraIeVat,
    extraLuTva,
    extraLvPvn,
    extraMtVat,
    extraNlBtw,
    extraNoOrgnr,
    extraPlNip,
    extraRoCif,
    extraSeVat,
    extraSiDdv,
    extraSkDph,
    prepareBeVat,
    prepareGrVat,
    prepareNlBtw,
} from "../utils/tax-extra.util.js";

export const atUidRule: IdRuleType = {
    id: "at_uid",
    separators: " -./",
    prefixes: ["AT"],
    pattern: /^U\d{8}$/,
    extra: extraAtUid,
};

export const beVatRule: IdRuleType = {
    id: "be_vat",
    separators: " -.",
    prepare: prepareBeVat,
    pattern: /^[01]\d{9}$/,
    extra: extraBeVat,
};

export const bgVatRule: IdRuleType = {
    id: "bg_vat",
    separators: " -/",
    prefixes: ["BG"],
    pattern: /^\d{9,10}$/,
    extra: extraBgVat,
};

export const chVatRule: IdRuleType = {
    id: "ch_vat",
    separators: " -.",
    pattern: /^CHE\d{9}(MWST|TVA|IVA|TPV)$/,
    extra: extraChUid,
};

export const cyVatRule: IdRuleType = {
    id: "cy_vat",
    separators: " -",
    prefixes: ["CY"],
    pattern: /^(?!12)\d{8}[A-Z]$/,
    extra: extraCyVat,
};

export const czDicRule: IdRuleType = {
    id: "cz_dic",
    separators: " -",
    prefixes: ["CZ"],
    pattern: /^\d{8,10}$/,
    extra: extraCzDic,
};

export const deVatRule: IdRuleType = {
    id: "de_vat",
    separators: " -./,",
    prefixes: ["DE"],
    pattern: /^[1-9]\d{8}$/,
    extra: passesMod1110,
};

export const dkCvrRule: IdRuleType = {
    id: "dk_cvr",
    separators: " -",
    prefixes: ["DK"],
    pattern: /^[1-9]\d{7}$/,
    extra: extraDkCvr,
};

export const eeKmkrRule: IdRuleType = {
    id: "ee_kmkr",
    separators: " ",
    prefixes: ["EE"],
    pattern: /^\d{9}$/,
    extra: extraEeKmkr,
};

export const esNifRule: IdRuleType = {
    id: "es_nif",
    separators: " -./",
    prefixes: ["ES"],
    pattern: /^.{9}$/,
    extra: extraEsNif,
};

export const fiAlvRule: IdRuleType = {
    id: "fi_alv",
    separators: " ",
    prefixes: ["FI"],
    pattern: /^\d{8}$/,
    extra: extraFiAlv,
};

export const frTvaRule: IdRuleType = {
    id: "fr_tva",
    separators: " -.",
    prefixes: ["FR"],
    pattern: /^[0-9A-HJ-NP-Z]{2}\d{9}$/,
    extra: extraFrTva,
};

export const gbVatRule: IdRuleType = {
    id: "gb_vat",
    separators: " -/",
    prefixes: ["GB"],
    pattern:
        /^(?:\d{9}(?:\d{3})?|GD[0-4]\d{2}|HA[5-9]\d{2}|GD8888[0-4]\d{4}|HA8888[5-9]\d{4})$/,
    extra: extraGbVat,
};

export const grVatRule: IdRuleType = {
    id: "gr_vat",
    separators: " ",
    prepare: prepareGrVat,
    pattern: /^\d{9}$/,
    extra: extraGrVat,
};

export const hrOibRule: IdRuleType = {
    id: "hr_oib",
    separators: " -",
    prefixes: ["HR"],
    pattern: /^\d{11}$/,
    extra: passesMod1110,
};

export const huAnumRule: IdRuleType = {
    id: "hu_anum",
    separators: " -",
    prefixes: ["HU"],
    pattern: /^\d{8}$/,
    extra: extraHuAnum,
};

export const ieVatRule: IdRuleType = {
    id: "ie_vat",
    separators: " ",
    prefixes: ["IE"],
    pattern: /^\d[0-9A-Z+*]\d{5}[A-W]{1,2}$/,
    extra: extraIeVat,
};

export const itIvaRule: IdRuleType = {
    id: "it_iva",
    separators: " -:",
    prefixes: ["IT"],
    pattern: /^\d{11}$/,
    extra: extraItIva,
};

export const ltPvmRule: IdRuleType = {
    id: "lt_pvm",
    separators: " -",
    prefixes: ["LT"],
    pattern: /^(?:\d{3})?\d{7}1\d$/,
    extra: ikCheck,
};

export const luTvaRule: IdRuleType = {
    id: "lu_tva",
    separators: " :-.",
    prefixes: ["LU"],
    pattern: /^\d{8}$/,
    extra: extraLuTva,
};

export const lvPvnRule: IdRuleType = {
    id: "lv_pvn",
    separators: " -",
    prefixes: ["LV"],
    pattern: /^\d{11}$/,
    extra: extraLvPvn,
};

export const mtVatRule: IdRuleType = {
    id: "mt_vat",
    separators: " -",
    prefixes: ["MT"],
    pattern: /^[1-9]\d{7}$/,
    extra: extraMtVat,
};

export const nlBtwRule: IdRuleType = {
    id: "nl_btw",
    separators: " -.",
    prepare: prepareNlBtw,
    pattern: /^\d{9}B\d{2}$/,
    extra: extraNlBtw,
};

export const noMvaRule: IdRuleType = {
    id: "no_mva",
    separators: " ",
    prefixes: ["NO"],
    pattern: /^\d{9}MVA$/,
    extra: extraNoOrgnr,
};

export const plNipRule: IdRuleType = {
    id: "pl_nip",
    separators: " -",
    prefixes: ["PL"],
    pattern: /^\d{10}$/,
    extra: extraPlNip,
};

export const ptNifRule: IdRuleType = {
    id: "pt_nif",
    separators: " -.",
    prefixes: ["PT"],
    pattern: /^[1-9]\d{8}$/,
    extra: extraPtNif,
};

export const roCifRule: IdRuleType = {
    id: "ro_cif",
    separators: " -",
    prefixes: ["RO"],
    pattern: /^(?:[1-9]\d{1,9}|\d{13})$/,
    extra: extraRoCif,
};

export const seVatRule: IdRuleType = {
    id: "se_vat",
    separators: " -.",
    prefixes: ["SE"],
    pattern: /^\d{10}01$/,
    extra: extraSeVat,
};

export const siDdvRule: IdRuleType = {
    id: "si_ddv",
    separators: " -",
    prefixes: ["SI"],
    pattern: /^[1-9]\d{7}$/,
    extra: extraSiDdv,
};

export const skDphRule: IdRuleType = {
    id: "sk_dph",
    separators: " -",
    prefixes: ["SK"],
    pattern: /^[1-9]\d[2-47-9]\d{7}$/,
    extra: extraSkDph,
};
