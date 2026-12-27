/**
 * The VAT prefixes: the EU member states, Switzerland, Norway, the United
 * Kingdom and Northern Ireland. Greece uses `EL` and Northern Ireland `XI`.
 * Each rule is the one `isTaxId` uses for the same number.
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
    grVatRule,
    esNifRule,
    fiAlvRule,
    frTvaRule,
    gbVatRule,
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

/** One VAT prefix. */
export type VatCountryRuleType = {
    /** The two-letter prefix stored on the number. */
    code: string;
    /** The rule the number passes. */
    rule: IdRuleType;
    /**
     * What the rule reads in front of the part after the prefix, when it is
     * not the prefix itself.
     */
    lead?: string;
};

/**
 * Country rules in prefix order. `listVatCountries` sorts the codes.
 */
export const vatCountryRules: readonly VatCountryRuleType[] = [
    { code: "AT", rule: atUidRule },
    { code: "BE", rule: beVatRule },
    { code: "BG", rule: bgVatRule },
    { code: "CH", rule: chVatRule },
    { code: "CY", rule: cyVatRule },
    { code: "CZ", rule: czDicRule },
    { code: "DE", rule: deVatRule },
    { code: "DK", rule: dkCvrRule },
    { code: "EE", rule: eeKmkrRule },
    { code: "EL", rule: grVatRule },
    { code: "ES", rule: esNifRule },
    { code: "FI", rule: fiAlvRule },
    { code: "FR", rule: frTvaRule },
    { code: "GB", rule: gbVatRule },
    { code: "HR", rule: hrOibRule },
    { code: "HU", rule: huAnumRule },
    { code: "IE", rule: ieVatRule },
    { code: "IT", rule: itIvaRule },
    { code: "LT", rule: ltPvmRule },
    { code: "LU", rule: luTvaRule },
    { code: "LV", rule: lvPvnRule },
    { code: "MT", rule: mtVatRule },
    { code: "NL", rule: nlBtwRule },
    { code: "NO", rule: noMvaRule },
    { code: "PL", rule: plNipRule },
    { code: "PT", rule: ptNifRule },
    { code: "RO", rule: roCifRule },
    { code: "SE", rule: seVatRule },
    { code: "SI", rule: siDdvRule },
    { code: "SK", rule: skDphRule },
    { code: "XI", rule: gbVatRule, lead: "GB" },
];
