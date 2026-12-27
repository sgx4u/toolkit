/**
 * License-plate shapes by ISO 3166-1 alpha-2 country.
 *
 * Patterns are anchored and are matched against upper-case text.
 *
 * Read from these sources on 2026-12-23 and 2026-12-24:
 *
 * - `AL`, `AR`, `BR`, `FI`, `LI`, `PT` and `SG`: English Wikipedia,
 *   "Vehicle registration plates of" the country.
 * - `CZ`: English Wikipedia, "Vehicle registration plates of the Czech
 *   Republic": the standard and custom forms, without `G`, `O`, `Q` or `W`.
 * - `DE`: the district codes of validator.js, and `BEL`, `DS`, `DT`, `JB`,
 *   `LE`, `LK`, `MU`, `MUC`, `MÜL`, `NEU`, `SÄK`, `SLG`, `SNH`, `STO`, `WG`
 *   and `ZS` from German Wikipedia, "Liste der Kfz-Kennzeichen in
 *   Deutschland".
 * - `ES`: Reglamento General de Vehículos, anexo XVIII (boe.es,
 *   BOE-A-1999-1826): four digits and three letters without vowels, `Ñ` or `Q`.
 * - `FR`: justice.fr, "SIV, système d'immatriculation des véhicules": two
 *   letters, three digits, two letters, without `I`, `O` or `U`.
 * - `GB`: DVLA leaflet INF104 for the current form, without `I`, `Q` or `Z` in
 *   the first two letters, and DVLA leaflet V796 for the prefix form
 *   (`Y541 BCY`). Open Government Licence.
 * - `HU`: English and Hungarian Wikipedia, "Vehicle registration plates of
 *   Hungary": four letters and three digits since July 2022 (`AA AB-123`),
 *   and three letters and three digits before.
 * - `IE`: revenue.ie, "Registration plates and format standards", for the
 *   form, and "Registration Number Format, update to county index from
 *   1 January 2014" for the county marks. Neither gives the length of the
 *   sequence number; 1 to 6 digits pass.
 * - `IN`: the MoRTH press release of 26 August 2021 (pib.gov.in, PRID
 *   1749764) for `YY BH #### XX`, and English Wikipedia, "Vehicle
 *   registration plates of India", for the state form and for a BH series
 *   of one or two letters.
 * - `IT`: DPR 495/1992, appendix XII: two letters, three digits, two letters,
 *   from the 22 letters it lists.
 * - `NL`: rdw.nl, "Overzicht van kentekenseries": the series 1 to 14.
 * - `PK`: English Wikipedia, "Vehicle registration plates of Pakistan", and
 *   "Vehicle registration plate" for a year between letters and number
 *   (`LEL 06 4520`).
 * - `SE`: Swedish Wikipedia, "Registreringsskyltar i Sverige": `001` to `999`
 *   or two digits and a letter other than `O`.
 * - `US`: a general form, because every state sets its own. The New York DMV
 *   allows 2 to 8 characters on a passenger plate, a space counted as one, and
 *   the AAMVA License Plate Standard, edition 3, uses spaces and dashes.
 *
 * The shapes start from isLicensePlate of validator.js 13.15.35 for `AL`,
 * `AR`, `BR`, `CZ`, `DE`, `FI`, `HU`, `LI`, `PK`, `PT`, `SE` and `SG`.
 * A Brazilian plate accepts both the old and Mercosur shapes.
 *
 * MIT License
 *
 * Copyright (c) 2018 Chris O'Hara
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
export const licensePlatePatternByCountry: Readonly<Record<string, RegExp>> = {
    AL: /^[A-Z]{2}[- ]?((\d{3}[- ]?(([A-Z]{2})|T))|(R[- ]?\d{3}))$/u,
    AR: /^(([A-Z]{2}[ -]?[0-9]{3}[ -]?[A-Z]{2})|([A-Z]{3}[ -]?[0-9]{3}))$/u,
    BR: /^([A-Z]{3}[ -]?[0-9][A-Z][0-9]{2}|[A-Z]{3}[ -]?[0-9]{4})$/u,
    CZ: /^(?:[A-FH-NPR-VX-Z0-9][ -]?){4,7}[A-FH-NPR-VX-Z0-9]$/u,
    DE: /^((A|AA|AB|AC|AE|AH|AK|AM|AN|AÖ|AP|AS|AT|AU|AW|AZ|B|BA|BB|BC|BE|BF|BH|BI|BK|BL|BM|BN|BO|BÖ|BS|BT|BZ|C|CA|CB|CE|CO|CR|CW|D|DA|DD|DE|DH|DI|DL|DM|DN|DO|DU|DW|DZ|E|EA|EB|ED|EE|EF|EG|EH|EI|EL|EM|EN|ER|ES|EU|EW|F|FB|FD|FF|FG|FI|FL|FN|FO|FR|FS|FT|FÜ|FW|FZ|G|GA|GC|GD|GE|GF|GG|GI|GK|GL|GM|GN|GÖ|GP|GR|GS|GT|GÜ|GV|GW|GZ|H|HA|HB|HC|HD|HE|HF|HG|HH|HI|HK|HL|HM|HN|HO|HP|HR|HS|HU|HV|HX|HY|HZ|IK|IL|IN|IZ|J|JE|JL|K|KA|KB|KC|KE|KF|KG|KH|KI|KK|KL|KM|KN|KO|KR|KS|KT|KU|KW|KY|L|LA|LB|LC|LD|LF|LG|LH|LI|LL|LM|LN|LÖ|LP|LR|LU|M|MA|MB|MC|MD|ME|MG|MH|MI|MK|ML|MM|MN|MO|MQ|MR|MS|MÜ|MW|MY|MZ|N|NB|ND|NE|NF|NH|NI|NK|NM|NÖ|NP|NR|NT|NU|NW|NY|NZ|OA|OB|OC|OD|OE|OF|OG|OH|OK|OL|OP|OS|OZ|P|PA|PB|PE|PF|PI|PL|PM|PN|PR|PS|PW|PZ|R|RA|RC|RD|RE|RG|RH|RI|RL|RM|RN|RO|RP|RS|RT|RU|RV|RW|RZ|S|SB|SC|SE|SG|SI|SK|SL|SM|SN|SO|SP|SR|ST|SU|SW|SY|SZ|TE|TF|TG|TO|TP|TR|TS|TT|TÜ|ÜB|UE|UH|UL|UM|UN|V|VB|VG|VK|VR|VS|W|WA|WB|WE|WF|WI|WK|WL|WM|WN|WO|WR|WS|WT|WÜ|WW|WZ|Z|ZE|ZI|ZP|ZR|ZW|ZZ|DS|DT|JB|LE|LK|MU|WG|ZS)[- ]?[A-Z]{1,2}[- ]?\d{1,4}|(ABG|ABI|AIB|AIC|ALF|ALZ|ANA|ANG|ANK|APD|ARN|ART|ASL|ASZ|AUR|AZE|BAD|BAR|BBG|BCH|BED|BER|BGD|BGL|BID|BIN|BIR|BIT|BIW|BKS|BLB|BLK|BNA|BOG|BOH|BOR|BOT|BRA|BRB|BRG|BRK|BRL|BRV|BSB|BSK|BTF|BÜD|BUL|BÜR|BÜS|BÜZ|CAS|CHA|CLP|CLZ|COC|COE|CUX|DAH|DAN|DAU|DBR|DEG|DEL|DGF|DIL|DIN|DIZ|DKB|DLG|DON|DUD|DÜW|EBE|EBN|EBS|ECK|EIC|EIL|EIN|EIS|EMD|EMS|ERB|ERH|ERK|ERZ|ESB|ESW|FDB|FDS|FEU|FFB|FKB|FLÖ|FOR|FRG|FRI|FRW|FTL|FÜS|GAN|GAP|GDB|GEL|GEO|GER|GHA|GHC|GLA|GMN|GNT|GOA|GOH|GRA|GRH|GRI|GRM|GRZ|GTH|GUB|GUN|GVM|HAB|HAL|HAM|HAS|HBN|HBS|HCH|HDH|HDL|HEB|HEF|HEI|HER|HET|HGN|HGW|HHM|HIG|HIP|HMÜ|HOG|HOH|HOL|HOM|HOR|HÖS|HOT|HRO|HSK|HST|HVL|HWI|IGB|ILL|JÜL|KEH|KEL|KEM|KIB|KLE|KLZ|KÖN|KÖT|KÖZ|KRU|KÜN|KUS|KYF|LAN|LAU|LBS|LBZ|LDK|LDS|LEO|LER|LEV|LIB|LIF|LIP|LÖB|LOS|LRO|LSZ|LÜN|LUP|LWL|MAB|MAI|MAK|MAL|MED|MEG|MEI|MEK|MEL|MER|MET|MGH|MGN|MHL|MIL|MKK|MOD|MOL|MON|MOS|MSE|MSH|MSP|MST|MTK|MTL|MÜB|MÜR|MYK|MZG|NAB|NAI|NAU|NDH|NEA|NEB|NEC|NEN|NES|NEW|NMB|NMS|NOH|NOL|NOM|NOR|NVP|NWM|OAL|OBB|OBG|OCH|OHA|ÖHR|OHV|OHZ|OPR|OSL|OVI|OVL|OVP|PAF|PAN|PAR|PCH|PEG|PIR|PLÖ|PRÜ|QFT|QLB|RDG|REG|REH|REI|RID|RIE|ROD|ROF|ROK|ROL|ROS|ROT|ROW|RSL|RÜD|RÜG|SAB|SAD|SAN|SAW|SBG|SBK|SCZ|SDH|SDL|SDT|SEB|SEE|SEF|SEL|SFB|SFT|SGH|SHA|SHG|SHK|SHL|SIG|SIM|SLE|SLF|SLK|SLN|SLS|SLÜ|SLZ|SMÜ|SOB|SOG|SOK|SÖM|SON|SPB|SPN|SRB|SRO|STA|STB|STD|STE|STL|SUL|SÜW|SWA|SZB|TBB|TDO|TET|TIR|TÖL|TUT|UEM|UER|UFF|USI|VAI|VEC|VER|VIB|VIE|VIT|VOH|WAF|WAK|WAN|WAR|WAT|WBS|WDA|WEL|WEN|WER|WES|WHV|WIL|WIS|WIT|WIZ|WLG|WMS|WND|WOB|WOH|WOL|WOR|WOS|WRN|WSF|WST|WSW|WTL|WTM|WUG|WÜM|WUN|WUR|WZL|ZEL|ZIG|BEL|MUC|MÜL|NEU|SÄK|SLG|SNH|STO)[- ]?(([A-Z][- ]?\d{1,4})|([A-Z]{2}[- ]?\d{1,3})))[- ]?(E|H)?$/u,
    ES: /^\d{4}[ -]?[B-DF-HJ-NPR-TV-Z]{3}$/u,
    FI: /^(?=.{4,7}$)(([A-ZÅÄÖ]{1,3}|[0-9]{1,3})[ -]?([A-ZÅÄÖ]{1,3}|[0-9]{1,5}))$/u,
    FR: /^[A-HJ-NP-TV-Z]{2}[ -]?\d{3}[ -]?[A-HJ-NP-TV-Z]{2}$/u,
    GB: /^(?:[A-HJ-PR-Y]{2}\d{2}|[A-Z]\d{1,3}) ?[A-Z]{3}$/u,
    HU: /^((((?!AAA)(([A-NPRSTVZWXY]{1})([A-PR-Z]{1})([A-HJ-NPR-Z]))|(A[ABC]I)|A[ABC]O|A[A-W]Q|BPI|BPO|UCO|UDO|XAO)[ -]?(?!000)\d{3})|([A-Z]{2}[ :]?[A-Z]{2}[ -]?(?!000)\d{3})|(M\d{6})|((CK|DT|CD|HC|H[ABEFIKLMNPRSTVX]|MA|OT|R[A-Z]) \d{2}-\d{2})|(CD \d{3}-\d{3})|(C-(C|X) \d{4})|(X-(A|B|C) \d{4})|(([EPVZ]-\d{5}))|(S A[A-Z]{2} \d{2})|(SP \d{2}-\d{2}))$/u,
    IE: /^\d{2}[12]?[ -]?(?:C[ENW]?|DL?|G|K[EKY]|L[DHKMS]?|M[HNO]|OY|RN|SO|T[NS]?|W[DHWX]?)[ -]?\d{1,6}$/u,
    IN: /^(?:[A-Z]{2}[ -]?[0-9]{1,2}(?:[ -]?[A-Z]){1,3}[ -]?[0-9]{4}|[0-9]{2}[ -]?BH[ -]?[0-9]{4}[ -]?[A-Z]{1,2})$/u,
    IT: /^[A-HJ-NPR-TV-Z]{2}[ -]?\d{3}[ -]?[A-HJ-NPR-TV-Z]{2}$/u,
    LI: /^FL[- ]?\d{1,5}(?:[ -]?[UZ])?$/u,
    NL: /^(?:[A-Z]{2}[ -]?\d{2}[ -]?\d{2}|\d{2}[ -]?\d{2}[ -]?[A-Z]{2}|\d{2}[ -]?[A-Z]{2}[ -]?\d{2}|[A-Z]{2}[ -]?\d{2}[ -]?[A-Z]{2}|[A-Z]{2}[ -]?[A-Z]{2}[ -]?\d{2}|\d{2}[ -]?[A-Z]{2}[ -]?[A-Z]{2}|\d{2}[ -]?[A-Z]{3}[ -]?\d|\d[ -]?[A-Z]{3}[ -]?\d{2}|[A-Z]{2}[ -]?\d{3}[ -]?[A-Z]|[A-Z][ -]?\d{3}[ -]?[A-Z]{2}|[A-Z]{3}[ -]?\d{2}[ -]?[A-Z]|[A-Z][ -]?\d{2}[ -]?[A-Z]{3}|\d[ -]?[A-Z]{2}[ -]?\d{3}|\d{3}[ -]?[A-Z]{2}[ -]?\d)$/u,
    PK: /^[A-Z]{1,4}[ -]?(?:[0-9]{2}[ -])?[0-9]{3,4}(?:[ -][0-9]{2})?$/u,
    PT: /^(([A-Z]{2}[ ·-]?[0-9]{2}[ ·-]?[0-9]{2})|([0-9]{2}[ ·-]?[A-Z]{2}[ ·-]?[0-9]{2})|([0-9]{2}[ ·-]?[0-9]{2}[ ·-]?[A-Z]{2})|([A-Z]{2}[ ·-]?[0-9]{2}[ ·-]?[A-Z]{2}))$/u,
    SE: /^(?:[A-HJ-PR-UW-Z]{3} ?(?!000)(?:\d{3}|\d{2}[A-HJ-NPR-UW-Z])|[A-ZÅÄÖ]{2,7})$/u,
    SG: /^[A-Z]{1,3}[ -]?\d{1,4}[ -]?[A-EG-HJ-MPR-UX-Z]$/u,
    US: /^(?=.{2,8}$)[A-Z0-9]+(?:[ -][A-Z0-9]+)*$/u,
};
