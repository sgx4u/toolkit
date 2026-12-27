/**
 * How postal addresses are written, by alpha-2 country. Source: the address data
 * of libaddressinput (https://github.com/google/libaddressinput), commit
 * 5ef3a927bdd6, copyright Google, under the Creative Commons
 * Attribution 4.0 License (https://creativecommons.org/licenses/by/4.0/).
 *
 * - Changed: countries with the same value are listed together, a needed field or
 *   a label that is the usual one is not listed, the three lines for parts of a
 *   street are left out of the format of `IN`, and the labels are English text.
 * - A format holds `%N` recipient, `%O` organization, `%A` street, `%D`
 *   district, `%C` city, `%S` region, `%Z` postal code, `%X` sorting code and
 *   `%n` a new line. Other characters stand for themselves.
 *
 * Written by scripts/write-data.mjs. Do not edit by hand.
 */
/** The countries of each format. */
export const addressFormats: Readonly<Record<string, string>> = {
    "%N%n%O%n%A%n%C":
        "AG AO AQ AW BI BJ BO BQ BV BW BZ CD CF CG CK CM CW DJ DM ER FJ GA GD GH GM GQ GY KM LC LY ML MR MS NU PS QA RW SB SL SS ST SX SY TD TF TG TK TL TO UG VU WS YE ZW",
    "%N%n%O%n%A%n%Z %C":
        "AD BA BG CY CZ DE DK DO DZ EH ET GE GL GR GW IS KG KW LA LR MA ME MG MK NE NO PL PT PY RS SJ SK SM SN TJ TM TN TZ VA XK ZM",
    "%N%n%O%n%A%n%C%n%Z": "AF AI FK GB IM IO KE LK NA PN SD SH SZ TC TT VG",
    "%N%n%O%n%A%n%C %Z": "BH BM BN BT GU IL JO KH LB LS MT MV NP SA VC",
    "%O%n%N%n%A%n%Z %C %X": "BL GF GP MF MQ NC PM RE WF YT",
    "%N%n%O%n%A%n%C %S %Z": "AS CA FM MH MP PW UM VI",
    "%N%n%O%n%A%n%Z %C %S": "EE ES IT PF UY",
    "%O%n%N%n%A%n%C %S %Z": "AU CC CX HM NF",
    "%N%n%O%n%A%n%C%n%S": "PA SC SR TV",
    "%N%n%O%n%A%n%Z %C%n%S": "AR CL CV UZ",
    "%N%n%O%n%A%n%Z%n%C": "AL EC MU OM",
    "%O%n%N%n%A%n%Z %C": "AT BE FR NL",
    "%N%n%O%n%A%n%C%n%S %Z": "ID MN VN",
    "%N%n%O%n%A%n%C%n%S%n%Z": "EG RU UA",
    "%N%n%O%n%A%n%C, %S %Z": "BB SO US",
    "%N%n%O%n%A%n%C %X": "BF MW",
    "%N%n%O%n%A%n%C %Z%n%S": "IN PE",
    "%N%n%O%n%A%n%C, %S": "BS KN",
    "%N%n%O%n%A%n%S": "AE NR",
    "%Z%n%S%n%C%n%A%n%O%n%N": "KP KZ",
    "%A%n%O%n%N": "MO",
    "%N%n%O%n%A%n%C %S%n%Z": "CU",
    "%N%n%O%n%A%n%C %Z %S": "PG",
    "%N%n%O%n%A%n%C %Z, %S": "VE",
    "%N%n%O%n%A%n%C - %Z": "BD",
    "%N%n%O%n%A%n%C PR %Z": "PR",
    "%N%n%O%n%A%n%C%n%S %X": "JM",
    "%N%n%O%n%A%n%C%nGUERNSEY%n%Z": "GG",
    "%N%n%O%n%A%n%C%nJERSEY%n%Z": "JE",
    "%N%n%O%n%A%n%C, %S%n%Z": "HN",
    "%N%n%O%n%A%n%C, %Z": "MM",
    "%N%n%O%n%A%n%D %C%n%S %Z": "TH",
    "%N%n%O%n%A%n%D%n%C %Z": "NZ",
    "%N%n%O%n%A%n%D%n%C %Z%n%S": "NG",
    "%N%n%O%n%A%n%D%n%C%n%S%n%Z": "IE",
    "%N%n%O%n%A%n%D%n%C%n%Z": "ZA",
    "%N%n%O%n%A%n%D%n%C, %S, %Z": "CO",
    "%N%n%O%n%A%n%D%n%C-%Z": "PK",
    "%N%n%O%n%A%n%D%n%Z %C%n%S": "MY",
    "%N%n%O%n%A%n%D%n%Z %C, %S": "MX",
    "%N%n%O%n%A%n%D, %C%n%Z %S": "PH",
    "%N%n%O%n%A%n%S %Z": "KY",
    "%N%n%O%n%A%n%S%n%C": "KI",
    "%N%n%O%n%A%n%S%n%C, %Z": "LV",
    "%N%n%O%n%A%n%S, %C%n%Z": "CR",
    "%N%n%O%n%A%n%Z %C%S": "MZ",
    "%N%n%O%n%A%n%Z %C/%S": "TR",
    "%N%n%O%n%A%n%Z %S %C": "RO",
    "%N%n%O%n%A%n%Z%n%C%n%S": "AM",
    "%N%n%O%n%A%n%Z%n%C, %S": "NI",
    "%N%n%O%n%A%n%Z- %C": "GT",
    "%N%n%O%n%A%n%Z-%C%n%S": "SV",
    "%N%n%O%n%A%n%n%C%n%Z": "GS",
    "%N%n%O%n%A%nAZ %Z %C": "AZ",
    "%N%n%O%n%A%nFO%Z %C": "FO",
    "%N%n%O%n%A%nGIBRALTAR%n%Z": "GI",
    "%N%n%O%n%A%nHR-%Z %C": "HR",
    "%N%n%O%n%A%nHT%Z %C": "HT",
    "%N%n%O%n%A%nMC-%Z %C %X": "MC",
    "%N%n%O%n%A%nMD-%Z %C": "MD",
    "%N%n%O%n%A%nSI-%Z %C": "SI",
    "%N%n%O%n%A%nSINGAPORE %Z": "SG",
    "%N%n%O%n%C%n%A%n%Z": "HU",
    "%N%n%O%n%X %A %C %X": "CI",
    "%N%n%O%n%Z %A %C": "GN",
    "%O%n%N%n%A%n%C, %S%n%Z": "IQ",
    "%O%n%N%n%A%n%D%n%C-%S%n%Z": "BR",
    "%O%n%N%n%A%n%Z, %C%n%S": "BY",
    "%O%n%N%n%A%nAX-%Z %C%nÅLAND": "AX",
    "%O%n%N%n%A%nCH-%Z %C": "CH",
    "%O%n%N%n%A%nFI-%Z %C": "FI",
    "%O%n%N%n%A%nFL-%Z %C": "LI",
    "%O%n%N%n%A%nL-%Z %C": "LU",
    "%O%n%N%n%A%nLT-%Z %C %S": "LT",
    "%O%n%N%n%A%nSE-%Z %C": "SE",
    "%O%n%N%n%S%n%C, %D%n%A%n%Z": "IR",
    "%S %C%D%n%A%n%O%n%N%n%Z": "KR",
    "%S%n%C%n%A%n%O%n%N": "HK",
    "%Z%n%S%C%D%n%A%n%O%n%N": "CN",
    "%Z%n%S%C%n%A%n%O%n%N": "TW",
    "〒%Z%n%S%n%A%n%O%n%N": "JP",
};

/** The countries of each format for an address in Latin letters. */
export const latinAddressFormats: Readonly<Record<string, string>> = {
    "%N%n%O%n%A%n%C%n%S%n%Z": "EG RU UA",
    "%N%n%O%n%A": "MO",
    "%N%n%O%n%A%n%C%n%S": "HK",
    "%N%n%O%n%A%n%C%n%S %Z": "VN",
    "%N%n%O%n%A%n%C%n%S, %Z": "KP",
    "%N%n%O%n%A%n%C, %S %Z": "TW",
    "%N%n%O%n%A%n%D%n%C%n%S%n%Z": "KR",
    "%N%n%O%n%A%n%D%n%C%n%S, %Z": "CN",
    "%N%n%O%n%A%n%D, %C%n%S %Z": "TH",
    "%N%n%O%n%A%n%S": "AE",
    "%N%n%O%n%A%n%Z%n%C%n%S": "AM",
    "%N%n%O%n%A, %S%n%Z": "JP",
};

/** The countries of each set of needed fields, when it is not `AC`. */
export const requiredAddressFields: Readonly<Record<string, string>> = {
    ACZ: "AT AX BE BL CH CZ DE DK EE FI FK FR GB GF GG GL GP GR GS GU HU IM IO JE LI LT LU LV MF MQ MY NC NL NO PL PM PN PR PT RE RO SE SH SJ SK TC TR UA WF YT ZA",
    ACSZ: "AS AU CA CN ES FM IN IT KR MH MP MX PF PW RU TW US VI",
    ACS: "CR HN IQ JM KN PG SO SV UM VE",
    AS: "AE CO HK ID KY NR VN",
    A: "AG GI MO VG",
    AZ: "SG SM",
    ACDZ: "NZ",
    ASCZ: "BR",
    ASZ: "JP",
};

/** The countries of each other name of the postal code. */
export const postalCodeLabels: Readonly<Record<string, string>> = {
    "ZIP code": "AS FM GU MH MP PR PW UM US VI",
    Eircode: "IE",
    "PIN code": "IN",
};

/** The countries of each other name of the region. */
export const regionLabels: Readonly<Record<string, string>> = {
    State: "AS AU BR FM IN MH MP MX MY NG PW UM US VE VI",
    Island: "BS CV KI KN KY PF SC TV",
    Department: "CO HN NI",
    County: "IE TW",
    Oblast: "RU UA",
    Parish: "BB JM",
    Area: "HK",
    District: "NR",
    "Do/Si": "KR",
    Emirate: "AE",
    Prefecture: "JP",
};

/** The countries of each other name of the city. */
export const cityLabels: Readonly<Record<string, string>> = {
    District: "HK PE SD SY TR TW",
    "Post town": "GB NO SE SJ",
    Suburb: "AU",
};

/** The countries of each other name of the district. */
export const districtLabels: Readonly<Record<string, string>> = {
    Neighborhood: "BR IR MX",
    District: "CN KR",
    Townland: "IE",
    "Village/Township": "MY",
};
