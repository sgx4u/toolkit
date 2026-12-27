import { describe, expect, it } from "vitest";
import { nationalIdRulesByCountry } from "./data/national-id.data.js";
import type { IdRuleType } from "./data/id-rule.type.js";
import { taxIdRulesByCountry } from "./data/tax-id.data.js";
import { matchesIdRules } from "./utils/id-rule.util.js";

const taxSamples = [
    {
        id: "ad_nrt",
        valid: "U132950X",
        invalid: "U132950X0",
        accepts: 11,
    },
    {
        id: "af_tin",
        valid: "1234567890",
        invalid: "12345678900",
        accepts: 18,
    },
    {
        id: "ai_tin",
        valid: "1234567890",
        invalid: "12345678900",
        accepts: 16,
    },
    {
        id: "al_nipt",
        valid: "J91402501L",
        invalid: "J91402501L0",
        accepts: 13,
    },
    {
        id: "am_tin",
        valid: "01234565",
        invalid: "01234566",
        accepts: 0,
    },
    {
        id: "ao_nif",
        valid: "0000000001",
        invalid: "00000000010",
        accepts: 10,
    },
    {
        id: "ar_cuit",
        valid: "20055361682",
        invalid: "20055361683",
        accepts: 0,
    },
    {
        id: "ar_dni",
        valid: "20123456",
        invalid: "201234560",
        accepts: 15,
    },
    {
        id: "at_businessid",
        valid: "122119M",
        invalid: "122119M0",
        accepts: 12,
    },
    {
        id: "at_tin",
        valid: "591199013",
        invalid: "591199014",
        accepts: 0,
    },
    {
        id: "at_uid",
        valid: "U13585627",
        invalid: "U13585628",
        accepts: 0,
    },
    {
        id: "au_abn",
        valid: "83914571673",
        invalid: "83914571674",
        accepts: 0,
    },
    {
        id: "au_tfn",
        valid: "123456782",
        invalid: "123456783",
        accepts: 0,
    },
    {
        id: "aw_tin",
        valid: "12345678",
        invalid: "123456780",
        accepts: 16,
    },
    {
        id: "az_pin",
        valid: "5VBK5VR",
        invalid: "5VBK5VO",
        accepts: 21,
    },
    {
        id: "az_tin",
        valid: "1231231261",
        invalid: "12312312610",
        accepts: 0,
    },
    {
        id: "ba_jib",
        valid: "4200211100005",
        invalid: "4200211100006",
        accepts: 0,
    },
    {
        id: "ba_vat",
        valid: "200211100005",
        invalid: "200211100006",
        accepts: 0,
    },
    {
        id: "bb_tin",
        valid: "1000000000001",
        invalid: "10000000000010",
        accepts: 13,
    },
    {
        id: "be_vat",
        valid: "0403019261",
        invalid: "0403019262",
        accepts: 0,
    },
    {
        id: "be_nn",
        valid: "88022999990",
        invalid: "88022999991",
        accepts: 0,
    },
    {
        id: "bg_vat",
        valid: "175074752",
        invalid: "175074753",
        accepts: 1,
    },
    {
        id: "bg_egn",
        valid: "7523169263",
        invalid: "7523169264",
        accepts: 0,
    },
    {
        id: "bh_vat",
        valid: "200000425500002",
        invalid: "2000004255000020",
        accepts: 7,
    },
    {
        id: "br_cnpj",
        valid: "16727230000197",
        invalid: "16727230000198",
        accepts: 1,
    },
    {
        id: "br_cpf",
        valid: "39053344705",
        invalid: "39053344706",
        accepts: 0,
    },
    {
        id: "by_unp",
        valid: "200988541",
        invalid: "200988542",
        accepts: 0,
    },
    {
        id: "bz_tin",
        valid: "00000510",
        invalid: "00000511",
        accepts: 7,
    },
    {
        id: "ca_bn",
        valid: "123026635RC0001",
        invalid: "123026635RC00010",
        accepts: 5,
    },
    {
        id: "ca_sin",
        valid: "123456782",
        invalid: "123456783",
        accepts: 0,
    },
    {
        id: "ca_qst",
        valid: "1224002901TQ0001",
        invalid: "1224002901TQ00010",
        accepts: 9,
    },
    {
        id: "ca_pst",
        valid: "PST12345678",
        invalid: "PST123456780",
        accepts: 16,
    },
    {
        id: "ch_ssn",
        valid: "7569217076985",
        invalid: "7569217076986",
        accepts: 0,
    },
    {
        id: "ch_uid",
        valid: "CHE100155212",
        invalid: "CHE100155213",
        accepts: 0,
    },
    {
        id: "ch_vat",
        valid: "CHE107787577IVA",
        invalid: "CHE107787577IVB",
        accepts: 0,
    },
    {
        id: "ck_tin",
        valid: "12345",
        invalid: "123450",
        accepts: 10,
    },
    {
        id: "cl_rut",
        valid: "125319092",
        invalid: "125319093",
        accepts: 0,
    },
    {
        id: "cn_uscc",
        valid: "91110000600037341L",
        invalid: "91110000600037341M",
        accepts: 0,
    },
    {
        id: "co_nit",
        valid: "2131234321",
        invalid: "2131234322",
        accepts: 2,
    },
    {
        id: "cr_cpf",
        valid: "0701610395",
        invalid: "07016103950",
        accepts: 15,
    },
    {
        id: "cw_tin",
        valid: "123456789",
        invalid: "1234567890",
        accepts: 17,
    },
    {
        id: "cy_vat",
        valid: "10259033P",
        invalid: "10259033Q",
        accepts: 0,
    },
    {
        id: "cz_dic",
        valid: "25123891",
        invalid: "25123892",
        accepts: 1,
    },
    {
        id: "cz_ico",
        valid: "25596641",
        invalid: "25596642",
        accepts: 2,
    },
    {
        id: "cz_rc",
        valid: "7103192745",
        invalid: "7103192746",
        accepts: 0,
    },
    {
        id: "de_idnr",
        valid: "36574261809",
        invalid: "36574261800",
        accepts: 0,
    },
    {
        id: "de_stnr",
        valid: "18181508155",
        invalid: "181815081550",
        accepts: 21,
    },
    {
        id: "de_vat",
        valid: "136695976",
        invalid: "136695977",
        accepts: 0,
    },
    {
        id: "dk_cvr",
        valid: "13585628",
        invalid: "13585629",
        accepts: 0,
    },
    {
        id: "dk_cpr",
        valid: "2110625629",
        invalid: "21106256290",
        accepts: 14,
    },
    {
        id: "do_rnc",
        valid: "101850043",
        invalid: "101850044",
        accepts: 0,
    },
    {
        id: "dz_nif",
        valid: "00021600180833713010",
        invalid: "000216001808337130100",
        accepts: 32,
    },
    {
        id: "ec_ruc",
        valid: "1792060346001",
        invalid: "17920603460010",
        accepts: 18,
    },
    {
        id: "ee_kmkr",
        valid: "100931558",
        invalid: "100931559",
        accepts: 0,
    },
    {
        id: "ee_registrikood",
        valid: "12345678",
        invalid: "12345679",
        accepts: 0,
    },
    {
        id: "ee_ik",
        valid: "36805280109",
        invalid: "36805280100",
        accepts: 0,
    },
    {
        id: "eg_tn",
        valid: "100531385",
        invalid: "1005313850",
        accepts: 16,
    },
    {
        id: "es_nif",
        valid: "B58378431",
        invalid: "B58378432",
        accepts: 2,
    },
    {
        id: "fi_alv",
        valid: "20774740",
        invalid: "20774741",
        accepts: 0,
    },
    {
        id: "fi_ytunnus",
        valid: "20774740",
        invalid: "20774741",
        accepts: 0,
    },
    {
        id: "fi_hetu",
        valid: "131052-308T",
        invalid: "131052-308U",
        accepts: 0,
    },
    {
        id: "fj_tin",
        valid: "501234567",
        invalid: "5012345670",
        accepts: 15,
    },
    {
        id: "fo_vn",
        valid: "623857",
        invalid: "6238570",
        accepts: 12,
    },
    {
        id: "fr_nif",
        valid: "3023217600053",
        invalid: "3023217600054",
        accepts: 0,
    },
    {
        id: "fr_siren",
        valid: "552008443",
        invalid: "552008444",
        accepts: 0,
    },
    {
        id: "fr_siret",
        valid: "73282932000074",
        invalid: "73282932000075",
        accepts: 0,
    },
    {
        id: "fr_tva",
        valid: "40303265045",
        invalid: "40303265046",
        accepts: 0,
    },
    {
        id: "fr_nir",
        valid: "295109912611193",
        invalid: "295109912611194",
        accepts: 0,
    },
    {
        id: "gb_nino",
        valid: "HH012345D",
        invalid: "HH012345E",
        accepts: 14,
    },
    {
        id: "gb_utr",
        valid: "1955839661",
        invalid: "1955839662",
        accepts: 5,
    },
    {
        id: "gb_vat",
        valid: "980780684",
        invalid: "980780685",
        accepts: 0,
    },
    {
        id: "gd_tin",
        valid: "123456",
        invalid: "1234560",
        accepts: 12,
    },
    {
        id: "ge_tin",
        valid: "123456789",
        invalid: "1234567890",
        accepts: 17,
    },
    {
        id: "gh_tin",
        valid: "C0000803561",
        invalid: "C0000803562",
        accepts: 0,
    },
    {
        id: "gn_nifp",
        valid: "693770885",
        invalid: "693770886",
        accepts: 0,
    },
    {
        id: "gr_vat",
        valid: "023456780",
        invalid: "023456781",
        accepts: 1,
    },
    {
        id: "gt_cui",
        valid: "1587564440904",
        invalid: "15875644409040",
        accepts: 2,
    },
    {
        id: "gt_nit",
        valid: "39525503",
        invalid: "39525504",
        accepts: 0,
    },
    {
        id: "hr_oib",
        valid: "33392005961",
        invalid: "33392005962",
        accepts: 0,
    },
    {
        id: "hu_anum",
        valid: "12892312",
        invalid: "12892313",
        accepts: 0,
    },
    {
        id: "id_npwp",
        valid: "013000666091000",
        invalid: "0130006660910000",
        accepts: 7,
    },
    {
        id: "ie_vat",
        valid: "6433435OA",
        invalid: "6433435OB",
        accepts: 0,
    },
    {
        id: "ie_pps",
        valid: "6433435F",
        invalid: "6433435G",
        accepts: 0,
    },
    {
        id: "il_hp",
        valid: "516179157",
        invalid: "516179158",
        accepts: 0,
    },
    {
        id: "il_idnr",
        valid: "39337423",
        invalid: "39337424",
        accepts: 0,
    },
    {
        id: "in_pan",
        valid: "AAPPV8261K",
        invalid: "AAPPV8261K0",
        accepts: 12,
    },
    {
        id: "in_gstin",
        valid: "27AAPFU0939F1ZV",
        invalid: "27AAPFU0939F1ZW",
        accepts: 0,
    },
    {
        id: "is_kennitala",
        valid: "4504013150",
        invalid: "4504013151",
        accepts: 1,
    },
    {
        id: "is_vsk",
        valid: "00621",
        invalid: "0062",
        accepts: 8,
    },
    {
        id: "it_codicefiscale",
        valid: "RCCMNL83S18D969H",
        invalid: "RCCMNL83S18D969I",
        accepts: 0,
    },
    {
        id: "it_iva",
        valid: "00743110157",
        invalid: "00743110158",
        accepts: 0,
    },
    {
        id: "jm_tin",
        valid: "123456789",
        invalid: "1234567890",
        accepts: 17,
    },
    {
        id: "jp_cn",
        valid: "5835678256246",
        invalid: "5835678256247",
        accepts: 0,
    },
    {
        id: "ke_pin",
        valid: "P051365947M",
        invalid: "P051365947M0",
        accepts: 18,
    },
    {
        id: "kr_brn",
        valid: "1168200276",
        invalid: "1168200277",
        accepts: 0,
    },
    {
        id: "li_peid",
        valid: "1234567",
        invalid: "123456A",
        accepts: 14,
    },
    {
        id: "lt_pvm",
        valid: "119511515",
        invalid: "119511516",
        accepts: 0,
    },
    {
        id: "lt_asmens",
        valid: "33309240064",
        invalid: "33309240065",
        accepts: 3,
    },
    {
        id: "lu_tva",
        valid: "15027442",
        invalid: "15027443",
        accepts: 0,
    },
    {
        id: "lv_pvn",
        valid: "40003521600",
        invalid: "40003521601",
        accepts: 0,
    },
    {
        id: "ma_ice",
        valid: "001512572000078",
        invalid: "001512572000079",
        accepts: 0,
    },
    {
        id: "mc_tva",
        valid: "53000004605",
        invalid: "53000004606",
        accepts: 0,
    },
    {
        id: "me_pib",
        valid: "02000989",
        invalid: "02000980",
        accepts: 0,
    },
    {
        id: "mt_vat",
        valid: "11679112",
        invalid: "11679113",
        accepts: 0,
    },
    {
        id: "mx_rfc",
        valid: "GODE561231GR8",
        invalid: "GODE561231GR80",
        accepts: 20,
    },
    {
        id: "mz_nuit",
        valid: "107705694",
        invalid: "107705695",
        accepts: 0,
    },
    {
        id: "ng_tin",
        valid: "1234567890",
        invalid: "12345678900",
        accepts: 18,
    },
    {
        id: "nl_btw",
        valid: "004495445B01",
        invalid: "004495445B010",
        accepts: 3,
    },
    {
        id: "nl_bsn",
        valid: "111222333",
        invalid: "111222334",
        accepts: 0,
    },
    {
        id: "no_mva",
        valid: "995525828MVA",
        invalid: "995525828MVB",
        accepts: 0,
    },
    {
        id: "no_orgnr",
        valid: "988077917",
        invalid: "988077918",
        accepts: 0,
    },
    {
        id: "nz_ird",
        valid: "49091850",
        invalid: "49091851",
        accepts: 0,
    },
    {
        id: "pe_cui",
        valid: "101174102",
        invalid: "101174103",
        accepts: 0,
    },
    {
        id: "pe_ruc",
        valid: "20512333797",
        invalid: "20512333798",
        accepts: 0,
    },
    {
        id: "ph_tin",
        valid: "123456789",
        invalid: "1234567890",
        accepts: 17,
    },
    {
        id: "pk_ntn",
        valid: "1234567",
        invalid: "12345670",
        accepts: 14,
    },
    {
        id: "pl_nip",
        valid: "8567346215",
        invalid: "8567346216",
        accepts: 0,
    },
    {
        id: "pl_regon",
        valid: "123456785",
        invalid: "123456786",
        accepts: 0,
    },
    {
        id: "pt_nif",
        valid: "123456789",
        invalid: "123456780",
        accepts: 0,
    },
    {
        id: "py_ruc",
        valid: "800280610",
        invalid: "800280611",
        accepts: 1,
    },
    {
        id: "ro_cif",
        valid: "18547290",
        invalid: "18547291",
        accepts: 2,
    },
    {
        id: "ro_onrc",
        valid: "J52/750/2012",
        invalid: "J52/750/20120",
        accepts: 9,
    },
    {
        id: "rs_pib",
        valid: "101134702",
        invalid: "101134703",
        accepts: 0,
    },
    {
        id: "ru_inn",
        valid: "123456789047",
        invalid: "123456789048",
        accepts: 0,
    },
    {
        id: "sc_tin",
        valid: "123456782",
        invalid: "123456783",
        accepts: 0,
    },
    {
        id: "se_orgnr",
        valid: "1234567897",
        invalid: "1234567898",
        accepts: 0,
    },
    {
        id: "se_vat",
        valid: "123456789701",
        invalid: "123456789702",
        accepts: 0,
    },
    {
        id: "se_personnummer",
        valid: "198803200016",
        invalid: "198803200017",
        accepts: 0,
    },
    {
        id: "sg_uen",
        valid: "T01FC6132D",
        invalid: "T01FC6132E",
        accepts: 0,
    },
    {
        id: "si_ddv",
        valid: "50223054",
        invalid: "50223055",
        accepts: 0,
    },
    {
        id: "sk_dph",
        valid: "2022749619",
        invalid: "2022749610",
        accepts: 0,
    },
    {
        id: "sk_rc",
        valid: "7103192745",
        invalid: "7103192746",
        accepts: 0,
    },
    {
        id: "sm_coe",
        valid: "51",
        invalid: "5",
        accepts: 2,
    },
    {
        id: "sv_nit",
        valid: "06140507071048",
        invalid: "06140507071049",
        accepts: 0,
    },
    {
        id: "th_tin",
        valid: "1112034563562",
        invalid: "1112034563563",
        accepts: 2,
    },
    {
        id: "tn_mf",
        valid: "1496298TPN000",
        invalid: "1496298TPN001",
        accepts: 14,
    },
    {
        id: "tr_vkn",
        valid: "4540536920",
        invalid: "4540536921",
        accepts: 0,
    },
    {
        id: "tw_ubn",
        valid: "00501503",
        invalid: "00501504",
        accepts: 1,
    },
    {
        id: "ua_edrpou",
        valid: "32855961",
        invalid: "32855962",
        accepts: 0,
    },
    {
        id: "ua_rntrc",
        valid: "1759013776",
        invalid: "1759013777",
        accepts: 0,
    },
    {
        id: "us_ein",
        valid: "536904399",
        invalid: "5369043990",
        accepts: 14,
    },
    {
        id: "us_itin",
        valid: "912701234",
        invalid: "912691234",
        accepts: 14,
    },
    {
        id: "us_ssn",
        valid: "536904399",
        invalid: "5369043990",
        accepts: 12,
    },
    {
        id: "uy_nie",
        valid: "912345670",
        invalid: "912345671",
        accepts: 0,
    },
    {
        id: "uy_rut",
        valid: "211003420017",
        invalid: "211003420018",
        accepts: 0,
    },
    {
        id: "ve_rif",
        valid: "V114702834",
        invalid: "V114702835",
        accepts: 0,
    },
    {
        id: "vn_mst",
        valid: "0100112437",
        invalid: "0100112438",
        accepts: 0,
    },
    {
        id: "za_tin",
        valid: "0001339050",
        invalid: "0001339051",
        accepts: 0,
    },
    {
        id: "za_idnr",
        valid: "7503305044089",
        invalid: "7503305044080",
        accepts: 0,
    },
    {
        id: "za_vat",
        valid: "4999999999",
        invalid: "49999999990",
        accepts: 9,
    },
] as const;

const nationalSamples = [
    {
        id: "ao_bi",
        valid: "000204688CA010",
        invalid: "000204688CA0100",
        accepts: 19,
    },
    {
        id: "ar_dni",
        valid: "20123456",
        invalid: "201234560",
        accepts: 15,
    },
    {
        id: "at_vnr",
        valid: "1237010180",
        invalid: "1237010181",
        accepts: 0,
    },
    {
        id: "ba_jmbg",
        valid: "0101006500006",
        invalid: "0101006500007",
        accepts: 0,
    },
    {
        id: "bd_nid",
        valid: "1234567890",
        invalid: "12345678900",
        accepts: 18,
    },
    {
        id: "be_bis",
        valid: "85470003344",
        invalid: "85470003345",
        accepts: 0,
    },
    {
        id: "be_nn",
        valid: "88022999990",
        invalid: "88022999991",
        accepts: 0,
    },
    {
        id: "bg_egn",
        valid: "7523169263",
        invalid: "7523169264",
        accepts: 0,
    },
    {
        id: "bg_pnf",
        valid: "7111042925",
        invalid: "7111042926",
        accepts: 0,
    },
    {
        id: "bo_ci",
        valid: "1234567SC",
        invalid: "1234567SD",
        accepts: 14,
    },
    {
        id: "br_cpf",
        valid: "39053344705",
        invalid: "39053344706",
        accepts: 0,
    },
    {
        id: "ca_sin",
        valid: "123456782",
        invalid: "123456783",
        accepts: 0,
    },
    {
        id: "ca_bc_bhn",
        valid: "9698658215",
        invalid: "9698658216",
        accepts: 0,
    },
    {
        id: "ch_ssn",
        valid: "7569217076985",
        invalid: "7569217076986",
        accepts: 0,
    },
    {
        id: "cl_rut",
        valid: "125319092",
        invalid: "125319093",
        accepts: 0,
    },
    {
        id: "cn_ric",
        valid: "360426199101010071",
        invalid: "360426199101010072",
        accepts: 0,
    },
    {
        id: "cr_cpf",
        valid: "0701610395",
        invalid: "07016103950",
        accepts: 15,
    },
    {
        id: "cr_cr",
        valid: "122200569906",
        invalid: "1222005699060",
        accepts: 17,
    },
    {
        id: "cu_ni",
        valid: "91021027775",
        invalid: "910210277750",
        accepts: 15,
    },
    {
        id: "cz_rc",
        valid: "7103192745",
        invalid: "7103192746",
        accepts: 0,
    },
    {
        id: "de_idnr",
        valid: "36574261809",
        invalid: "36574261800",
        accepts: 0,
    },
    {
        id: "de_svnr",
        valid: "15070649C103",
        invalid: "15070649C104",
        accepts: 0,
    },
    {
        id: "dk_cpr",
        valid: "2110625629",
        invalid: "21106256290",
        accepts: 14,
    },
    {
        id: "do_cedula",
        valid: "00113918205",
        invalid: "00113918206",
        accepts: 0,
    },
    {
        id: "dz_nif",
        valid: "00021600180833713010",
        invalid: "000216001808337130100",
        accepts: 32,
    },
    {
        id: "ec_ci",
        valid: "1714307103",
        invalid: "1714307104",
        accepts: 0,
    },
    {
        id: "ee_ik",
        valid: "36805280109",
        invalid: "36805280100",
        accepts: 0,
    },
    {
        id: "es_dni",
        valid: "54362315K",
        invalid: "54362315L",
        accepts: 0,
    },
    {
        id: "es_nie",
        valid: "X2482300W",
        invalid: "X2482300X",
        accepts: 0,
    },
    {
        id: "es_nss",
        valid: "281234567840",
        invalid: "281234567841",
        accepts: 0,
    },
    {
        id: "et_nid",
        valid: "123456789012",
        invalid: "1234567890120",
        accepts: 22,
    },
    {
        id: "fi_hetu",
        valid: "131052-308T",
        invalid: "131052-308U",
        accepts: 0,
    },
    {
        id: "fr_nif",
        valid: "3023217600053",
        invalid: "3023217600054",
        accepts: 0,
    },
    {
        id: "fr_nir",
        valid: "295109912611193",
        invalid: "295109912611194",
        accepts: 0,
    },
    {
        id: "gb_nino",
        valid: "HH012345D",
        invalid: "HH012345E",
        accepts: 14,
    },
    {
        id: "ge_nid",
        valid: "01234567890",
        invalid: "012345678900",
        accepts: 19,
    },
    {
        id: "gr_amka",
        valid: "01013099997",
        invalid: "01013099998",
        accepts: 0,
    },
    {
        id: "gt_cui",
        valid: "1587564440904",
        invalid: "15875644409040",
        accepts: 2,
    },
    {
        id: "hk_hkid",
        valid: "AB9876543",
        invalid: "AB9876544",
        accepts: 0,
    },
    {
        id: "hr_oib",
        valid: "33392005961",
        invalid: "33392005962",
        accepts: 0,
    },
    {
        id: "id_nik",
        valid: "3273015708900001",
        invalid: "32730157089000010",
        accepts: 20,
    },
    {
        id: "ie_pps",
        valid: "6433435F",
        invalid: "6433435G",
        accepts: 0,
    },
    {
        id: "il_idnr",
        valid: "39337423",
        invalid: "39337424",
        accepts: 0,
    },
    {
        id: "in_aadhaar",
        valid: "234123412346",
        invalid: "234123412347",
        accepts: 0,
    },
    {
        id: "in_vid",
        valid: "2341234123412341",
        invalid: "2341234123412342",
        accepts: 0,
    },
    {
        id: "in_epic",
        valid: "WKH1186253",
        invalid: "WKH1186254",
        accepts: 3,
    },
    {
        id: "is_kennitala",
        valid: "1201743399",
        invalid: "1201743389",
        accepts: 1,
    },
    {
        id: "it_codicefiscale",
        valid: "RCCMNL83S18D969H",
        invalid: "RCCMNL83S18D969I",
        accepts: 0,
    },
    {
        id: "kr_rrn",
        valid: "9710139019902",
        invalid: "9710139019903",
        accepts: 0,
    },
    {
        id: "lk_nic",
        valid: "199439848733",
        invalid: "1994398487330",
        accepts: 21,
    },
    {
        id: "lt_asmens",
        valid: "33309240064",
        invalid: "33309240065",
        accepts: 3,
    },
    {
        id: "me_jmbg",
        valid: "0101006500006",
        invalid: "0101006500007",
        accepts: 0,
    },
    {
        id: "mk_jmbg",
        valid: "0101006500006",
        invalid: "0101006500007",
        accepts: 0,
    },
    {
        id: "mu_nid",
        valid: "M090497290349B",
        invalid: "M090497290349C",
        accepts: 0,
    },
    {
        id: "mx_curp",
        valid: "BOXW310820HNERXN09",
        invalid: "BOXW310820HNERXN00",
        accepts: 2,
    },
    {
        id: "my_nric",
        valid: "770305021234",
        invalid: "7703050212340",
        accepts: 16,
    },
    {
        id: "mz_bi",
        valid: "110504162779A",
        invalid: "110504162779A0",
        accepts: 21,
    },
    {
        id: "ng_nid",
        valid: "12345678901",
        invalid: "123456789010",
        accepts: 20,
    },
    {
        id: "nl_bsn",
        valid: "111222333",
        invalid: "111222334",
        accepts: 0,
    },
    {
        id: "nl_onderwijsnummer",
        valid: "101222331",
        invalid: "101222332",
        accepts: 0,
    },
    {
        id: "no_fodselsnummer",
        valid: "15108695088",
        invalid: "15108695089",
        accepts: 0,
    },
    {
        id: "np_nid",
        valid: "1234567890",
        invalid: "12345678900",
        accepts: 18,
    },
    {
        id: "pe_ce",
        valid: "001766062",
        invalid: "0017660620",
        accepts: 15,
    },
    {
        id: "pe_cui",
        valid: "101174102",
        invalid: "101174103",
        accepts: 0,
    },
    {
        id: "pk_cnic",
        valid: "5410498905786",
        invalid: "54104989057860",
        accepts: 19,
    },
    {
        id: "pl_pesel",
        valid: "44051401359",
        invalid: "44051401350",
        accepts: 0,
    },
    {
        id: "pt_cc",
        valid: "000000000ZZ4",
        invalid: "000000000ZZ5",
        accepts: 1,
    },
    {
        id: "pt_nif",
        valid: "123456789",
        invalid: "123456780",
        accepts: 0,
    },
    {
        id: "py_cedula",
        valid: "6001234",
        invalid: "60012340",
        accepts: 12,
    },
    {
        id: "ro_cnp",
        valid: "1630615123457",
        invalid: "1630615123458",
        accepts: 0,
    },
    {
        id: "rs_jmbg",
        valid: "0101006500006",
        invalid: "0101006500007",
        accepts: 0,
    },
    {
        id: "se_personnummer",
        valid: "198803200016",
        invalid: "198803200017",
        accepts: 0,
    },
    {
        id: "si_emso",
        valid: "0101006500006",
        invalid: "0101006500007",
        accepts: 0,
    },
    {
        id: "sk_rc",
        valid: "7103192745",
        invalid: "7103192746",
        accepts: 0,
    },
    {
        id: "th_idnr",
        valid: "1112034563562",
        invalid: "1112034563563",
        accepts: 2,
    },
    {
        id: "tr_tckimlik",
        valid: "17291716060",
        invalid: "17291716061",
        accepts: 0,
    },
    {
        id: "tt_nid",
        valid: "1234567890",
        invalid: "12345678900",
        accepts: 18,
    },
    {
        id: "tw_natid",
        valid: "A200501505",
        invalid: "A200501506",
        accepts: 2,
    },
    {
        id: "tw_ui",
        valid: "AB00501503",
        invalid: "AB00501504",
        accepts: 2,
    },
    {
        id: "tw_tax_code",
        valid: "9000503",
        invalid: "90005030",
        accepts: 4,
    },
    {
        id: "tz_nid",
        valid: "19850312123456789012",
        invalid: "198503121234567890120",
        accepts: 36,
    },
    {
        id: "us_ssn",
        valid: "536904399",
        invalid: "5369043990",
        accepts: 12,
    },
    {
        id: "uy_nie",
        valid: "912345670",
        invalid: "912345671",
        accepts: 0,
    },
    {
        id: "uy_cedula",
        valid: "12345672",
        invalid: "12345673",
        accepts: 1,
    },
    {
        id: "za_idnr",
        valid: "7503305044089",
        invalid: "7503305044080",
        accepts: 0,
    },
] as const;

type SampleType = {
    id: string;
    valid: string;
    invalid: string;
    accepts: number;
};

/** Every rule of a table, by its id. */
function listRules(
    table: Readonly<Record<string, readonly IdRuleType[]>>,
): Map<string, IdRuleType> {
    return new Map(
        Object.values(table)
            .flat()
            .map((rule) => [rule.id, rule]),
    );
}

/** Counts the one-character changes of `text` to `0`, `9` or `A` that `rule` accepts. */
function countAccepted(rule: IdRuleType, text: string): number {
    let count = 0;
    for (let index = 0; index < text.length; index += 1) {
        for (const character of "09A") {
            const changed =
                text.slice(0, index) + character + text.slice(index + 1);
            if (changed !== text && matchesIdRules([rule], changed)) count += 1;
        }
    }

    return count;
}

/** Checks each rule of `table` against its sample. */
function expectSamples(
    table: Readonly<Record<string, readonly IdRuleType[]>>,
    samples: readonly SampleType[],
): void {
    const rules = listRules(table);
    expect(samples.map((sample) => sample.id)).toEqual([...rules.keys()]);
    expect(
        samples.map(({ id, valid, invalid }) => ({
            id,
            valid,
            invalid,
            accepts: countAccepted(rules.get(id)!, valid),
        })),
    ).toEqual(samples);
    expect(
        samples.filter(
            ({ id, valid }) => !matchesIdRules([rules.get(id)!], valid),
        ),
    ).toEqual([]);
    expect(
        samples.filter(
            ({ id, valid }) =>
                !matchesIdRules([rules.get(id)!], valid.toLowerCase()),
        ),
    ).toEqual([]);
    expect(
        samples.filter(({ id, invalid }) =>
            matchesIdRules([rules.get(id)!], invalid),
        ),
    ).toEqual([]);
}

it("holds no rule twice for one country", () => {
    const repeated = [taxIdRulesByCountry, nationalIdRulesByCountry].flatMap(
        (table) =>
            Object.values(table).flatMap((rules) => {
                const shapes = rules.map(({ id: _id, ...rule }) =>
                    JSON.stringify(rule, (_key, value: unknown) =>
                        value instanceof RegExp || typeof value === "function"
                            ? String(value)
                            : value,
                    ),
                );

                return rules.filter(
                    (_rule, index) => shapes.indexOf(shapes[index]!) !== index,
                );
            }),
    );

    expect(repeated.map((rule) => rule.id)).toEqual([]);
});

/**
 * The other shapes of the Spanish numbers: an NIE that starts with X, a K
 * number and a CIF.
 */
const spanishForms = [
    { id: "es_nif", valid: "X2482300W" },
    { id: "es_nif", valid: "K1234567L" },
    { id: "es_nif", valid: "B58378431" },
    { id: "es_nie", valid: "X2482300W" },
];

/**
 * The digit positions of the valid samples where `rule` accepts one of
 * `characters`. With `anyEnd` the last character may change too, so that a
 * check character cannot hide a digit that was never checked.
 */
function findAcceptedPositions(
    rule: IdRuleType,
    text: string,
    { characters, anyEnd }: { characters: string; anyEnd: boolean },
): number[] {
    const ends = anyEnd ? "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ" : "";
    const positions: number[] = [];
    for (let index = 0; index < text.length; index += 1) {
        if (!/\d/.test(text.charAt(index))) continue;

        const isAccepted = [...characters]
            .filter((character) => !rule.separators.includes(character))
            .some((character) => {
                const changed =
                    text.slice(0, index) + character + text.slice(index + 1);
                // A changed last character must not be written over again.
                const variants = [...(index < text.length - 1 ? ends : "")].map(
                    (end) => changed.slice(0, -1) + end,
                );
                return [changed, ...variants].some((variant) =>
                    matchesIdRules([rule], variant),
                );
            });
        if (isAccepted) positions.push(index);
    }

    return positions;
}

/** The accepted positions of every sample, keyed by rule id and sample. */
function findAllAcceptedPositions(options: {
    characters: string;
    anyEnd: boolean;
}): Record<string, number[]> {
    const rules = new Map([
        ...listRules(taxIdRulesByCountry),
        ...listRules(nationalIdRulesByCountry),
    ]);
    const samples = [...taxSamples, ...nationalSamples, ...spanishForms];
    const found = samples.map(
        ({ id, valid }) =>
            [
                `${id} ${valid}`,
                findAcceptedPositions(rules.get(id)!, valid, options),
            ] as const,
    );
    return Object.fromEntries(
        found.filter(([, positions]) => positions.length > 0),
    );
}

describe("country id rules", () => {
    it("checks one published sample of every tax rule", () => {
        expectSamples(taxIdRulesByCountry, taxSamples);
    });

    it("checks one published sample of every identity rule", () => {
        expectSamples(nationalIdRulesByCountry, nationalSamples);
    });

    it("refuses a sign in place of a digit", () => {
        expect(
            findAllAcceptedPositions({
                characters: "!?*+#=",
                anyEnd: true,
            }),
        ).toEqual({});
    });

    it("accepts a letter in place of a digit only where the number has one", () => {
        expect(
            findAllAcceptedPositions({
                characters: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
                anyEnd: false,
            }),
        ).toEqual({
            // A FIN code of letters and digits.
            "az_pin 5VBK5VR": [0, 4],
            // An alphanumeric CNPJ.
            "br_cnpj 16727230000197": [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
            // A check character that may be a letter.
            "es_nif B58378431": [8],
            "pe_cui 101174102": [8],
            // The two key characters of a French TVA number.
            "fr_tva 40303265045": [0, 1],
            "mc_tva 53000004605": [0, 1],
            // A homoclave character.
            "mx_curp BOXW310820HNERXN09": [16],
            "mx_rfc GODE561231GR8": [12],
        });
    });
});
