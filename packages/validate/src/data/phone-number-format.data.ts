/**
 * Telephone number format rules for every region in Google's libphonenumber
 * metadata, taken through libphonenumber-js metadata.max.json.
 *
 * Source: Google libphonenumber, through libphonenumber-js 1.13.19 with
 * metadata version 4, in the shape of the types below.
 *
 * Copyright Google Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not
 * use this file except in compliance with the License. You may obtain a copy
 * of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
 * WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the
 * License for the specific language governing permissions and limitations
 * under the License.
 *
 * MIT License
 *
 * Copyright (c) 2016 @catamphetamine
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

/** One libphonenumber format rule. */
export type PhoneFormatRuleType = {
    pattern: string;
    format: string;
    /** The start of the numbers this rule is for. Without it, the rule is for all. */
    leading?: string;
    /** The first group with the national prefix, in place of the plan's `npRule`. */
    npRule?: string;
    /** The international form, when it differs from `format`. */
    intlFormat?: string;
};

/** Format rules of one numbering plan. */
export type PhoneFormatPlanType = {
    formats: PhoneFormatRuleType[];
    npRule?: string;
};

/** Format rules of every region `isPhoneNumber` knows. */
export const phoneFormatByCountry: Readonly<
    Record<string, PhoneFormatPlanType>
> = {
    AC: {
        formats: [],
    },
    AD: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})",
                format: "$1 $2",
                leading: "[135-9]",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "6",
            },
        ],
    },
    AE: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2,9})",
                format: "$1 $2",
                leading: "60|8",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[236]|[479][2-8]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d)(\\d{5})",
                format: "$1 $2 $3",
                leading: "[479]",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "5",
                npRule: "0$1",
            },
        ],
    },
    AF: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[2-7]",
                npRule: "0$1",
            },
        ],
    },
    AG: {
        formats: [],
    },
    AI: {
        formats: [],
    },
    AL: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3,4})",
                format: "$1 $2",
                leading: "80|9",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "4[2-6]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[2358][2-5]|4",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{5})",
                format: "$1 $2",
                leading: "[23578]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "6",
                npRule: "0$1",
            },
        ],
    },
    AM: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[89]0",
                npRule: "0 $1",
            },
            {
                pattern: "(\\d{3})(\\d{5})",
                format: "$1 $2",
                leading: "2|3[12]",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{2})(\\d{6})",
                format: "$1 $2",
                leading: "1|47",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{2})(\\d{6})",
                format: "$1 $2",
                leading: "[3-9]",
                npRule: "0$1",
            },
        ],
    },
    AO: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[29]",
            },
        ],
    },
    AR: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{2})(\\d{4})",
                format: "$1 $2-$3",
                leading:
                    "2(?:[23]02|6(?:[25]|4(?:64|[78]))|9(?:[02356]|4(?:[0268]|5[2-6])|72|8[23]))|3(?:3[28]|4(?:[04679]|3(?:5(?:4[0-25689]|[56])|[78])|58|8[2379])|5(?:[2467]|3[237]|8(?:[23]|4(?:[45]|60)|5(?:4[0-39]|5|64)))|7[1-578]|8(?:[2469]|3[278]|54(?:4|5[13-7]|6[89])|86[3-6]))|2(?:2[24-9]|3[1-59]|47)|38(?:[58][78]|7[378])|3(?:454|85[56])[46]|3(?:4(?:36|5[56])|8(?:[38]5|76))[4-6]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4})",
                format: "$1 $2-$3",
                leading: "1",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1-$2-$3",
                leading: "[68]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2-$3",
                leading: "[23]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{4})(\\d{2})(\\d{4})",
                format: "$2 15-$3-$4",
                leading:
                    "9(?:2(?:[23]02|6(?:[25]|4(?:64|[78]))|9(?:[02356]|4(?:[0268]|5[2-6])|72|8[23]))|3(?:3[28]|4(?:[04679]|3(?:5(?:4[0-25689]|[56])|[78])|5(?:4[46]|8)|8[2379])|5(?:[2467]|3[237]|8(?:[23]|4(?:[45]|60)|5(?:4[0-39]|5|64)))|7[1-578]|8(?:[2469]|3[278]|5(?:4(?:4|5[13-7]|6[89])|[56][46]|[78])|7[378]|8(?:6[3-6]|[78]))))|92(?:2[24-9]|3[1-59]|47)|93(?:4(?:36|5[56])|8(?:[38]5|76))[4-6]",
                npRule: "0$1",
                intlFormat: "$1 $2 $3-$4",
            },
            {
                pattern: "(\\d)(\\d{2})(\\d{4})(\\d{4})",
                format: "$2 15-$3-$4",
                leading: "91",
                npRule: "0$1",
                intlFormat: "$1 $2 $3-$4",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{5})",
                format: "$1-$2-$3",
                leading: "8",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{3})(\\d{4})",
                format: "$2 15-$3-$4",
                leading: "9",
                npRule: "0$1",
                intlFormat: "$1 $2 $3-$4",
            },
        ],
    },
    AS: {
        formats: [],
    },
    AT: {
        formats: [
            {
                pattern: "(\\d)(\\d{3,12})",
                format: "$1 $2",
                leading: "1(?:11|[2-9])",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})",
                format: "$1 $2",
                leading: "517",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3,5})",
                format: "$1 $2",
                leading: "5[079]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3,10})",
                format: "$1 $2",
                leading:
                    "(?:31|4)6|51|6(?:485|5[0-3579]|[6-9])|7(?:20|32|8)|[89]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{3,9})",
                format: "$1 $2",
                leading: "[2-467]|5[2-6]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "5",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4,7})",
                format: "$1 $2 $3",
                leading: "5",
                npRule: "0$1",
            },
        ],
    },
    AU: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3,4})",
                format: "$1 $2",
                leading: "16",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2,4})",
                format: "$1 $2 $3",
                leading: "16",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "14|4",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[2378]",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "1(?:30|[89])",
            },
        ],
    },
    AW: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[25-9]",
            },
        ],
    },
    AX: {
        formats: [],
    },
    AZ: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "90",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "1[28]|2|365(?:4|5[02])|46",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[13-9]",
                npRule: "0$1",
            },
        ],
    },
    BA: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "6[1-3]|[7-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2-$3",
                leading: "[3-5]|6[56]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "6",
                npRule: "0$1",
            },
        ],
    },
    BB: {
        formats: [],
    },
    BD: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{4,6})",
                format: "$1-$2",
                leading: "31[5-8]|[459]1",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3,7})",
                format: "$1-$2",
                leading:
                    "3(?:[67]|8[013-9])|4(?:6[168]|7|[89][18])|5(?:6[128]|9)|6(?:[15]|28)|7[2-589]|8(?:0[014-9]|[12])|9[358]|(?:3[2-5]|4[235]|5[2-578]|6[0389]|76|8[3-7]|9[24])1|(?:44|66)[01346-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{3,6})",
                format: "$1-$2",
                leading: "[13-9]|2[23]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{7,8})",
                format: "$1-$2",
                leading: "2",
                npRule: "0$1",
            },
        ],
    },
    BE: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2})(\\d{3})",
                format: "$1 $2 $3",
                leading: "(?:80|9)0",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[239]|4[23]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[15-8]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "4",
                npRule: "0$1",
            },
        ],
    },
    BF: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[024-7]",
            },
        ],
    },
    BG: {
        formats: [
            {
                pattern: "(\\d)(\\d)(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "2",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "43[1-6]|70[1-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "2",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2,3})",
                format: "$1 $2 $3",
                leading: "[356]|4[124-7]|7[1-9]|8[1-6]|9[1-7]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{3})",
                format: "$1 $2 $3",
                leading: "(?:70|8)0",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{2})",
                format: "$1 $2 $3",
                leading: "43[1-7]|7",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[48]|9[08]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "9",
                npRule: "0$1",
            },
        ],
    },
    BH: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[13679]|8[02-4679]",
            },
        ],
    },
    BI: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[2367]",
            },
        ],
    },
    BJ: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4 $5",
                leading: "0",
            },
        ],
    },
    BL: {
        formats: [],
    },
    BM: {
        formats: [],
    },
    BN: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[2-578]",
            },
        ],
    },
    BO: {
        formats: [
            {
                pattern: "(\\d)(\\d{7})",
                format: "$1 $2",
                leading: "[23]|4[46]|50",
            },
            {
                pattern: "(\\d{8})",
                format: "$1",
                leading: "[5-7]",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{4})",
                format: "$1 $2 $3",
                leading: "8",
            },
        ],
    },
    BQ: {
        formats: [],
    },
    BR: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1-$2",
                leading: "300|4(?:0(?:0|20)|370|864)",
            },
            {
                pattern: "(\\d{3})(\\d{2,3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "(?:[358]|90)0",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4})",
                format: "$1 $2-$3",
                leading:
                    "(?:[14689][1-9]|2[12478]|3[1-578]|5[13-5]|7[13-579])[2-57]",
                npRule: "($1)",
            },
            {
                pattern: "(\\d{2})(\\d{5})(\\d{4})",
                format: "$1 $2-$3",
                leading: "[16][1-9]|[2-57-9]",
                npRule: "($1)",
            },
        ],
    },
    BS: {
        formats: [],
    },
    BT: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[2-6]|7[246]|8[2-4]",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "1[67]|[78]",
            },
        ],
    },
    BW: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{5})",
                format: "$1 $2",
                leading: "90",
            },
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[2-6]",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "7",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "0",
            },
            {
                pattern: "(\\d{3})(\\d{4})(\\d{3})",
                format: "$1 $2 $3",
                leading: "8",
            },
        ],
    },
    BY: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})",
                format: "$1 $2",
                leading: "800",
                npRule: "8 $1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2,4})",
                format: "$1 $2 $3",
                leading: "800",
                npRule: "8 $1",
            },
            {
                pattern: "(\\d{4})(\\d{2})(\\d{3})",
                format: "$1 $2-$3",
                leading:
                    "1(?:5[169]|6(?:3[1-3]|4|5[125])|7(?:1[3-9]|7[0-24-6]|9[2-7]))|2(?:1[35]|2[34]|3[3-5])",
                npRule: "8 0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2-$3-$4",
                leading: "1(?:[56]|7[467])|2[1-3]",
                npRule: "8 0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2-$3-$4",
                leading: "[1-4]",
                npRule: "8 0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3,4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[89]",
                npRule: "8 $1",
            },
        ],
    },
    BZ: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1-$2",
                leading: "[2-8]",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{4})(\\d{3})",
                format: "$1-$2-$3-$4",
                leading: "0",
            },
        ],
    },
    CA: {
        formats: [],
    },
    CC: {
        formats: [],
    },
    CD: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{3})",
                format: "$1 $2 $3",
                leading: "88",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{5})",
                format: "$1 $2",
                leading: "[1-6]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{4})",
                format: "$1 $2 $3",
                leading: "2",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "1",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[89]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "5",
                npRule: "0$1",
            },
        ],
    },
    CF: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[26-8]",
            },
        ],
    },
    CG: {
        formats: [
            {
                pattern: "(\\d)(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "8",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[02]",
            },
        ],
    },
    CH: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "8[047]|90",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[2-79]|81",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4 $5",
                leading: "8",
                npRule: "0$1",
            },
        ],
    },
    CI: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d)(\\d{5})",
                format: "$1 $2 $3 $4",
                leading: "2",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{4})",
                format: "$1 $2 $3 $4",
                leading: "0",
            },
        ],
    },
    CK: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})",
                format: "$1 $2",
                leading: "[2-578]",
            },
        ],
    },
    CL: {
        formats: [
            {
                pattern: "(\\d{5})(\\d{4})",
                format: "$1 $2",
                leading: "2196",
                npRule: "($1)",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "60|809",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "44",
            },
            {
                pattern: "(\\d)(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "2[1-36]",
                npRule: "($1)",
            },
            {
                pattern: "(\\d)(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "9(?:10|[2-9])",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "3[2-5]|[47]|5[1-3578]|6[13-57]|8(?:0[1-8]|[1-9])",
                npRule: "($1)",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "60|8",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{2})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "60",
            },
        ],
    },
    CM: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "88",
            },
            {
                pattern: "(\\d)(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4 $5",
                leading: "[26]|88",
            },
        ],
    },
    CN: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{5})",
                format: "$1 $2",
                leading: "10100",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{5,6})",
                format: "$1 $2",
                leading:
                    "10(?:123|9[56])|2[0-57-9](?:1(?:00|23)|9[56])|(?:3(?:[15]\\d|35|49|7[0-79]|9[1-68])|4(?:1[125-9]|2[179]|[35][1-9]|6[47-9]|7\\d|8[23])|5(?:[1357]\\d|2[37]|4[36]|6[1-46]|80|9[1-9])|6(?:3[1-35]|6[0238]|9[12])|7(?:01|[1579]\\d|2[248]|3[014-9]|4[3-6]|6[023689])|8(?:1[236-8]|2[5-7]|[37]\\d|5[14-9]|8[36-8]|9[1-8])|9(?:0[1-3689]|1[1-79]|3\\d|4[13]|5[1-5]|7[0-79]|9[0-35-9]))123",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "1010",
            },
            {
                pattern: "(\\d{3})(\\d{5,6})",
                format: "$1 $2",
                leading:
                    "(?:3(?:[15]\\d|35|49|7[0-79]|9[1-68])|4(?:1[125-9]|2[179]|[35][1-9]|6[47-9]|7\\d|8[23])|5(?:[1357]\\d|2[37]|4[36]|6[1-46]|80|9[1-9])|6(?:3[1-35]|6[0238]|9[12])|7(?:01|[1579]\\d|2[248]|3[014-9]|4[3-6]|6[023689])|8(?:1[236-8]|2[5-7]|[37]\\d|5[14-9]|8[36-8]|9[1-8])|9(?:0[1-3689]|1[1-79]|[379]\\d|4[13]|5[1-5]))(?:100|9[56])",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[48]0",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading:
                    "10[0-79]|2(?:[02-57-9]|1[1-79])|(?:10|21)8(?:0[1-9]|[1-9])",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading:
                    "3(?:[3-59]|7[02-6])|4(?:1[25-9]|[26-8]|3[3-9]|5[2-9])|5(?:3[03-9]|[468]|7[028]|9[2-46-9])|6|7(?:[0-247]|3[04-9]|5[0-4689]|6[2368])|8(?:[1-358]|9[1-7])|9(?:[013479]|5[1-5])|(?:31|55|79|87)[02-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{7,8})",
                format: "$1 $2",
                leading: "9",
            },
            {
                pattern: "(\\d{3})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[3-578]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "1[3-9]",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3 $4",
                leading: "[12]",
                npRule: "0$1",
            },
        ],
    },
    CO: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "46",
            },
            {
                pattern: "(\\d{3})(\\d{7})",
                format: "$1 $2",
                leading: "6|90",
                npRule: "($1)",
            },
            {
                pattern: "(\\d{3})(\\d{7})",
                format: "$1 $2",
                leading: "3[0-357]|94",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{7})",
                format: "$1-$2-$3",
                leading: "1",
                npRule: "0$1",
                intlFormat: "$1 $2 $3",
            },
        ],
    },
    CR: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[2-7]|8[3-9]",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1-$2-$3",
                leading: "[89]",
            },
        ],
    },
    CU: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{4,6})",
                format: "$1 $2",
                leading: "2[1-4]|[34]",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d)(\\d{6,7})",
                format: "$1 $2",
                leading: "7",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d)(\\d{7})",
                format: "$1 $2",
                leading: "[56]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{7})",
                format: "$1 $2",
                leading: "8",
                npRule: "0$1",
            },
        ],
    },
    CV: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3",
                leading: "[2-589]",
            },
        ],
    },
    CW: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[3467]",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "9[4-8]",
            },
        ],
    },
    CX: {
        formats: [],
    },
    CY: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{6})",
                format: "$1 $2",
                leading: "[257-9]",
            },
        ],
    },
    CZ: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[2-8]|9[015-7]",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "96",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "9",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "9",
            },
        ],
    },
    DE: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3,13})",
                format: "$1 $2",
                leading: "3[02]|40|[68]9",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3,12})",
                format: "$1 $2",
                leading:
                    "2(?:0[1-389]|12[0-8])|3(?:[35-9][15]|4[015])|906|2(?:[13][14]|2[18])|(?:2[4-9]|4[2-9]|[579][1-9]|[68][1-8])1",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{2,11})",
                format: "$1 $2",
                leading:
                    "[24-6]|3(?:3(?:0[1-467]|2[127-9]|3[124578]|7[1257-9]|8[1256]|9[145])|4(?:2[135]|4[13578]|9[1346])|5(?:0[14]|2[1-3589]|6[1-4]|7[13468]|8[13568])|6(?:2[1-489]|3[124-6]|6[13]|7[12579]|8[1-356]|9[135])|7(?:2[1-7]|4[145]|6[1-5]|7[1-4])|8(?:21|3[1468]|6|7[1467]|8[136])|9(?:0[12479]|2[1358]|4[134679]|6[1-9]|7[136]|8[147]|9[1468]))|70[2-8]|8(?:0[2-9]|[1-8])|90[7-9]|[79][1-9]|3[68]4[1347]|3(?:47|60)[1356]|3(?:3[46]|46|5[49])[1246]|3[4579]3[1357]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "138",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{5})(\\d{2,10})",
                format: "$1 $2",
                leading: "3",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{5,11})",
                format: "$1 $2",
                leading: "181",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d)(\\d{4,10})",
                format: "$1 $2 $3",
                leading: "1(?:3|80)|9",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{7,8})",
                format: "$1 $2",
                leading: "1[67]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{7,12})",
                format: "$1 $2",
                leading: "8",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{5})(\\d{6})",
                format: "$1 $2",
                leading: "18500",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "7",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{7})",
                format: "$1 $2",
                leading: "18[68]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{7})",
                format: "$1 $2",
                leading: "15[1279]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{5})(\\d{6})",
                format: "$1 $2",
                leading: "15(?:[0568]|3[13]|41)",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{8})",
                format: "$1 $2",
                leading: "18",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{7,8})",
                format: "$1 $2 $3",
                leading: "1(?:6[023]|7)",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{2})(\\d{7})",
                format: "$1 $2 $3",
                leading: "15[279]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{8})",
                format: "$1 $2 $3",
                leading: "15",
                npRule: "0$1",
            },
        ],
    },
    DJ: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[27]",
            },
        ],
    },
    DK: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[2-9]",
            },
        ],
    },
    DM: {
        formats: [],
    },
    DO: {
        formats: [],
    },
    DZ: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[1-4]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "9",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[5-8]",
                npRule: "0$1",
            },
        ],
    },
    EC: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1 $2-$3",
                leading: "[2-7]",
                npRule: "(0$1)",
                intlFormat: "$1-$2-$3",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "9",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "1",
            },
        ],
    },
    EE: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading:
                    "[369]|4[3-8]|5(?:[02]|1(?:[0-8]|95)|4[67]0|5[0-478]|6(?:4[0-4]|5[1-589]))|7[1-9]|88",
            },
            {
                pattern: "(\\d{4})(\\d{3,4})",
                format: "$1 $2",
                leading: "[45]|8(?:00[1-9]|[1-49])",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{4})",
                format: "$1 $2 $3",
                leading: "7",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "8",
            },
        ],
    },
    EG: {
        formats: [
            {
                pattern: "(\\d)(\\d{7,8})",
                format: "$1 $2",
                leading: "[23]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{6,7})",
                format: "$1 $2",
                leading: "1[35]|[4-6]|8[2468]|9[235-7]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[89]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{8})",
                format: "$1 $2",
                leading: "1",
                npRule: "0$1",
            },
        ],
    },
    EH: {
        formats: [],
    },
    ER: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[178]",
                npRule: "0$1",
            },
        ],
    },
    ES: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[89]00",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[4-9]",
            },
        ],
    },
    ET: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[1-57-9]",
                npRule: "0$1",
            },
        ],
    },
    FI: {
        formats: [
            {
                pattern: "(\\d{5})",
                format: "$1",
                leading: "20[2-59]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3,7})",
                format: "$1 $2",
                leading: "(?:[1-3]0|[68])0|70[07-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{4,8})",
                format: "$1 $2",
                leading: "[14]|2[09]|50|7[135]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{6,10})",
                format: "$1 $2",
                leading: "7",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{4,9})",
                format: "$1 $2",
                leading: "(?:19|[2568])[1-8]|3(?:0[1-9]|[1-9])|9",
                npRule: "0$1",
            },
        ],
    },
    FJ: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[235-9]|45",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "0",
            },
        ],
    },
    FK: {
        formats: [],
    },
    FM: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[389]",
            },
        ],
    },
    FO: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3",
                leading: "[2-9]",
            },
        ],
    },
    FR: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "8",
                npRule: "0 $1",
            },
            {
                pattern: "(\\d)(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4 $5",
                leading: "[1-79]",
                npRule: "0$1",
            },
        ],
    },
    GA: {
        formats: [
            {
                pattern: "(\\d)(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[2-7]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "0",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "11|[67]",
                npRule: "0$1",
            },
        ],
    },
    GB: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "8001111",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3",
                leading: "845464",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{6})",
                format: "$1 $2",
                leading: "800",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{5})(\\d{4,5})",
                format: "$1 $2",
                leading: "1(?:3873|5(?:242|39[4-6])|(?:697|768)[347]|9467)",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{5,6})",
                format: "$1 $2",
                leading: "1(?:[2-69][02-9]|[78])",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[25]|7(?:0|6(?:[03-9]|2[356]))",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{6})",
                format: "$1 $2",
                leading: "7",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[1389]",
                npRule: "0$1",
            },
        ],
    },
    GD: {
        formats: [],
    },
    GE: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "70",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "32",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[57]",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[348]",
                npRule: "0$1",
            },
        ],
    },
    GF: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[5-7]|80[6-9]|9[47]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[89]",
                npRule: "0$1",
            },
        ],
    },
    GG: {
        formats: [],
    },
    GH: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{5})",
                format: "$1 $2",
                leading: "8",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[2358]",
                npRule: "0$1",
            },
        ],
    },
    GI: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{5})",
                format: "$1 $2",
                leading: "2",
            },
        ],
    },
    GL: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3",
                leading: "19|[2-9]",
            },
        ],
    },
    GM: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[235-9]|4(?:[0-35]|4[16-9])",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[48]",
            },
        ],
    },
    GN: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "3",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[67]",
            },
        ],
    },
    GP: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[5-79]|80[6-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "8",
                npRule: "0$1",
            },
        ],
    },
    GQ: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[235]",
            },
            {
                pattern: "(\\d{3})(\\d{6})",
                format: "$1 $2",
                leading: "[89]",
            },
        ],
    },
    GR: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "21|7",
            },
            {
                pattern: "(\\d{4})(\\d{6})",
                format: "$1 $2",
                leading:
                    "2(?:2|3[2-57-9]|4[2-469]|5[2-59]|6[2-9]|7[2-69]|8[2-49])|5",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[2689]",
            },
            {
                pattern: "(\\d{3})(\\d{3,4})(\\d{5})",
                format: "$1 $2 $3",
                leading: "8",
            },
        ],
    },
    GT: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[2-8]",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "1",
            },
        ],
    },
    GU: {
        formats: [],
    },
    GW: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "40",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[49]",
            },
        ],
    },
    GY: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[2-9]",
            },
        ],
    },
    HK: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2,5})",
                format: "$1 $2",
                leading: "9003",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[2-7]|8[1-4]|9(?:0[1-9]|[1-8])",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "8",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "9",
            },
        ],
    },
    HN: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1-$2",
                leading: "[237-9]",
            },
        ],
    },
    HR: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{3})",
                format: "$1 $2 $3",
                leading: "6[01]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2,3})",
                format: "$1 $2 $3",
                leading: "8",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{4})(\\d{3})",
                format: "$1 $2 $3",
                leading: "1",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "6|7[245]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "9",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[2-57]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "8",
                npRule: "0$1",
            },
        ],
    },
    HT: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[2-589]",
            },
        ],
    },
    HU: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "1",
                npRule: "(06 $1)",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[27][2-9]|3[2-7]|4[24-9]|5[2-79]|6|8[2-57-9]|9[2-69]",
                npRule: "(06 $1)",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[2-9]",
                npRule: "06 $1",
            },
        ],
    },
    ID: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "15",
            },
            {
                pattern: "(\\d{2})(\\d{5,9})",
                format: "$1 $2",
                leading: "2[124]|[36]1",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{3})(\\d{5,7})",
                format: "$1 $2",
                leading: "800",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{5,8})",
                format: "$1 $2",
                leading: "[2-79]",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{3})(\\d{3,4})(\\d{3})",
                format: "$1-$2-$3",
                leading: "8[1-35-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{6,8})",
                format: "$1 $2",
                leading: "1",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "804",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d)(\\d{3})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "80",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{4})(\\d{4,5})",
                format: "$1-$2-$3",
                leading: "8",
                npRule: "0$1",
            },
        ],
    },
    IE: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{5})",
                format: "$1 $2",
                leading: "2[24-9]|47|58|6[237-9]|9[35-9]",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{3})(\\d{5})",
                format: "$1 $2",
                leading: "[45]0",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d)(\\d{3,4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "1",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[2569]|4[1-69]|7[14]",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "70|81",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[78]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "1",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "4",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{2})(\\d)(\\d{3})(\\d{4})",
                format: "$1 $2 $3 $4",
                leading: "8",
                npRule: "0$1",
            },
        ],
    },
    IL: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{3})",
                format: "$1-$2",
                leading: "125",
            },
            {
                pattern: "(\\d{4})(\\d{2})(\\d{2})",
                format: "$1-$2-$3",
                leading: "121",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1-$2-$3",
                leading: "[2-489]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1-$2-$3",
                leading: "[57]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{3})",
                format: "$1-$2-$3",
                leading: "12",
            },
            {
                pattern: "(\\d{4})(\\d{6})",
                format: "$1-$2",
                leading: "159",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{3})(\\d{3})",
                format: "$1-$2-$3-$4",
                leading: "1[7-9]",
            },
            {
                pattern: "(\\d{3})(\\d{1,2})(\\d{3})(\\d{4})",
                format: "$1-$2 $3-$4",
                leading: "15",
            },
        ],
    },
    IM: {
        formats: [],
    },
    IN: {
        formats: [
            {
                pattern: "(\\d{8})",
                format: "$1",
                leading: "5(?:0|2(?:21|3)|3(?:0|3[23])|616|717|8888)",
            },
            {
                pattern: "(\\d{4})(\\d{4,5})",
                format: "$1 $2",
                leading: "1800",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "140",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading:
                    "11|2[02]|33|4[04]|79(?:[1245]|3(?:[02-9]|1[0-24-9]))|80(?:[2-4]|6[0-589])",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading:
                    "1(?:2[0-24]|3[0-25]|4[145]|[59][14]|6[1-9]|7[1257]|8[1-57-9])|2(?:1[257]|3[013]|4[01]|5[0137]|6[058]|78|8[1568]|9[14])|3(?:26|4[1-3]|5[34]|6[01489]|7[02-46]|8[159])|4(?:1[36]|2[1-47]|3[15]|5[12]|6[0-26-9]|7[0-24-9]|8[013-57]|9[014-7])|5(?:1[025]|22|[36][25]|4[28]|[578]1|9[15])|6(?:12(?:[2-6]|7[0-8])|74[2-7])|7(?:3171|5[15][2-6]|61[346]|88(?:[2-7]|82))|8(?:70[2-6]|84(?:[2356]|7[19])|91(?:[3-6]|7[19]))|73[134][2-6]|8(?:16|2[014]|3[126]|6[136]|7[78]|83)(?:[2-6]|7[19])|(?:1(?:29|60|8[06])|261|552|6(?:[2-4]1|5[17]|6[13]|7(?:1|4[0189])|80)|7(?:12|88[01]))[2-7]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading:
                    "1(?:[2-479]|5(?:[0236-9]|5[013-9]))|[2-5]|6(?:2(?:84|95)|355|8(?:28[235-7]|3))|73179|807(?:1|9[1-3])|(?:1552|6(?:(?:1[1358]|2[2457]|3[2-4]|4[235-7]|5[2-689]|6[24578])\\d|7(?:[23569]\\d|8[0-57-9])|8(?:[14-6]\\d|2[0-79]))|7(?:1(?:[013-8]\\d|9[6-9])|3(?:2[0-49]|9[2-57])|5(?:2[1-3]|9[0-6])|6(?:0[5689]|2[5-9]|3[02-8]|4\\d|5[0-367])|70[13-7]))[2-7]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{5})(\\d{5})",
                format: "$1 $2",
                leading: "16|[6-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{2,4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "18[06]0",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "18",
            },
        ],
    },
    IO: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "3",
            },
        ],
    },
    IQ: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "1",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[2-6]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "7",
                npRule: "0$1",
            },
        ],
    },
    IR: {
        formats: [
            {
                pattern: "(\\d{4,5})",
                format: "$1",
                leading: "96",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{4,5})",
                format: "$1 $2",
                leading:
                    "(?:1[137]|2[13-68]|3[1458]|4[145]|5[1468]|6[16]|7[1467]|8[13467])[12689]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "9",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[1-8]",
                npRule: "0$1",
            },
        ],
    },
    IS: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[4-9]",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "3",
            },
        ],
    },
    IT: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{4,6})",
                format: "$1 $2",
                leading: "0[26]",
            },
            {
                pattern: "(\\d{3})(\\d{3,6})",
                format: "$1 $2",
                leading:
                    "0[13-57-9][0159]|8(?:03|4[17]|9(?:2|3[04]|[45][0-4]))",
            },
            {
                pattern: "(\\d{4})(\\d{2,6})",
                format: "$1 $2",
                leading: "0(?:[13-579][2-46-8]|8[236-8])",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "894",
            },
            {
                pattern: "(\\d{2})(\\d{3,4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "0[26]|5",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "1(?:44|[679])|[378]|43",
            },
            {
                pattern: "(\\d{3})(\\d{3,4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "0[13-57-9][0159]|14",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{5})",
                format: "$1 $2 $3",
                leading: "0[26]",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "0",
            },
            {
                pattern: "(\\d{3})(\\d{4})(\\d{4,5})",
                format: "$1 $2 $3",
                leading: "[03]",
            },
        ],
    },
    JE: {
        formats: [],
    },
    JM: {
        formats: [],
    },
    JO: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[2356]|87",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{3})(\\d{5,6})",
                format: "$1 $2",
                leading: "[89]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{7})",
                format: "$1 $2",
                leading: "70",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[47]",
                npRule: "0$1",
            },
        ],
    },
    JP: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1-$2-$3",
                leading: "(?:12|57|99)0",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d)(\\d{4})",
                format: "$1-$2-$3",
                leading:
                    "1(?:267|3(?:7[247]|9[278])|466|5(?:47|58|64)|6(?:3[245]|48|5[4-68]))|499[2468]|5(?:769|979[2-69])|7468|8(?:3(?:8[7-9]|96[2457-9])|477|51[2-9])|9(?:802|9(?:1[23]|69))|1(?:45|58)[67]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1-$2-$3",
                leading: "60",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{4})(\\d{4})",
                format: "$1-$2-$3",
                leading: "3|4(?:2(?:0|9[02-69])|7(?:0[019]|1))|6[1-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1-$2-$3",
                leading:
                    "1(?:1|5(?:4[018]|5[017])|77|88|9[69])|2(?:2[127]|3[0-269]|4[59]|5(?:[1-3]|5[0-69]|9(?:17|99))|6(?:2|4[016-9])|7(?:[1-35]|8[0189])|8(?:[16]|3[0134]|9[0-5])|9(?:[028]|17))|4(?:2(?:[13-79]|8[014-6])|3[0-57]|[45]|6[248]|7[2-47]|9[29])|5(?:2|3(?:[045]|9(?:[0-58]|6[4-9]|7[0-35689]))|4[0-369]|5[29]|8[02389]|9[0-3])|7(?:2[02-46-9]|34|[58]|6[0249]|7[57]|9(?:[23]|4[0-59]|5[01569]|6[0167]))|8(?:2(?:[1258]|4[0-39]|9[0169])|3(?:[29]|60|7(?:[017-9]|6[6-8]))|49|51|6(?:[0-24]|36[2-57-9]|5(?:[0-389]|5[23])|6(?:[01]|9[178])|7(?:2[2-468]|3[78])|9[0145])|7[0-468]|8[68])|9(?:4[15]|5[138]|7[156]|8[189]|9(?:[1289]|3(?:31|4[357])|4[0178]))|(?:8294|96)[1-3]|2(?:57|93)[015-9]|(?:223|8699)[014-9]|(?:25[0468]|422|838)[01]|(?:48|8292|9[23])[1-9]|(?:47[59]|59[89]|8(?:68|9))[019]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{4})",
                format: "$1-$2-$3",
                leading: "[14]|[289][2-9]|5[3-9]|7[2-4679]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1-$2-$3",
                leading: "800",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4})",
                format: "$1-$2-$3",
                leading: "[25-9]",
                npRule: "0$1",
            },
        ],
    },
    KE: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{5,7})",
                format: "$1 $2",
                leading: "[24-6]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{6})",
                format: "$1 $2",
                leading: "[17]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[89]",
                npRule: "0$1",
            },
        ],
    },
    KG: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{5})",
                format: "$1 $2",
                leading: "3(?:1[346]|[24-79])",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[235-79]|88",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d)(\\d{2,3})",
                format: "$1 $2 $3 $4",
                leading: "8",
                npRule: "0$1",
            },
        ],
    },
    KH: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[1-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "1",
            },
        ],
    },
    KI: {
        formats: [],
    },
    KM: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3",
                leading: "[3478]",
            },
        ],
    },
    KN: {
        formats: [],
    },
    KP: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "8",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[2-7]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "1",
                npRule: "0$1",
            },
        ],
    },
    KR: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3,4})",
                format: "$1-$2",
                leading: "(?:3[1-3]|[46][1-4]|5[1-5])1",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1-$2",
                leading: "1",
            },
            {
                pattern: "(\\d)(\\d{3,4})(\\d{4})",
                format: "$1-$2-$3",
                leading: "2",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1-$2-$3",
                leading: "[36]0|8",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3,4})(\\d{4})",
                format: "$1-$2-$3",
                leading: "[1346]|5[1-5]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4})",
                format: "$1-$2-$3",
                leading: "[57]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{5})(\\d{4})",
                format: "$1-$2-$3",
                leading: "5",
                npRule: "0$1",
            },
        ],
    },
    KW: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{3,4})",
                format: "$1 $2",
                leading: "[169]|2(?:[235]|4[1-35-9])|52",
            },
            {
                pattern: "(\\d{3})(\\d{5})",
                format: "$1 $2",
                leading: "[245]",
            },
        ],
    },
    KY: {
        formats: [],
    },
    KZ: {
        formats: [],
    },
    LA: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "2[13]|3[14]|[4-8]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "3",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "2",
                npRule: "0$1",
            },
        ],
    },
    LB: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[13-69]|7(?:[2-57]|62|8[0-6]|9[04-9])|8[02-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[27-9]",
            },
        ],
    },
    LC: {
        formats: [],
    },
    LI: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3",
                leading: "[2379]|8(?:0(?:02|9)|7)",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "8",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "69",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "6",
            },
        ],
    },
    LK: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "7",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[1-689]",
                npRule: "0$1",
            },
        ],
    },
    LR: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "4[67]|[56]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "2",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[2-578]",
                npRule: "0$1",
            },
        ],
    },
    LS: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[2568]",
            },
        ],
    },
    LT: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "52[0-7]",
                npRule: "(0-$1)",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[7-9]",
                npRule: "0 $1",
            },
            {
                pattern: "(\\d{2})(\\d{6})",
                format: "$1 $2",
                leading: "37|4(?:[15]|6[1-8])",
                npRule: "(0-$1)",
            },
            {
                pattern: "(\\d{3})(\\d{5})",
                format: "$1 $2",
                leading: "[3-6]",
                npRule: "(0-$1)",
            },
        ],
    },
    LU: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})",
                format: "$1 $2",
                leading:
                    "2(?:0[2-689]|[2-9])|[3-57]|8(?:0[2-9]|[13-9])|9(?:0[89]|[2-579])",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3",
                leading:
                    "2(?:0[2-689]|[2-9])|[3-57]|8(?:0[2-9]|[13-9])|9(?:0[89]|[2-579])",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{3})",
                format: "$1 $2 $3",
                leading: "20[2-689]",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{1,2})",
                format: "$1 $2 $3 $4",
                leading: "20",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{1,5})",
                format: "$1 $2 $3 $4",
                leading: "[3-57]|8[13-9]|9(?:0[89]|[2-579])|(?:2|80)[2-9]",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{3})",
                format: "$1 $2 $3",
                leading: "80[01]|90[015]",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "20",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "6",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})(\\d{1,2})",
                format: "$1 $2 $3 $4 $5",
                leading: "20",
            },
        ],
    },
    LV: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[2679]|8[01]",
            },
        ],
    },
    LY: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{7})",
                format: "$1-$2",
                leading: "[2-9]",
                npRule: "0$1",
            },
        ],
    },
    MA: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{5})",
                format: "$1-$2",
                leading: "892",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{7})",
                format: "$1-$2",
                leading: "8(?:0[0-7]|9)",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4 $5",
                leading: "[5-8]",
                npRule: "0$1",
            },
        ],
    },
    MC: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "4",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[39]",
            },
            {
                pattern: "(\\d)(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4 $5",
                leading: "[67]",
                npRule: "0$1",
            },
        ],
    },
    MD: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{5})",
                format: "$1 $2",
                leading: "[89]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "22|3",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[25-7]",
                npRule: "0$1",
            },
        ],
    },
    ME: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[2-9]",
                npRule: "0$1",
            },
        ],
    },
    MF: {
        formats: [],
    },
    MG: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{3})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[23]",
                npRule: "0$1",
            },
        ],
    },
    MH: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1-$2",
                leading: "[2-6]",
            },
        ],
    },
    MK: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "2|34[47]|4(?:[37]7|5[47]|64)",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[347]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d)(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[58]",
                npRule: "0$1",
            },
        ],
    },
    ML: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[24-9]",
            },
        ],
    },
    MM: {
        formats: [
            {
                pattern: "(\\d)(\\d{2})(\\d{3})",
                format: "$1 $2 $3",
                leading: "16|2",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{3})",
                format: "$1 $2 $3",
                leading:
                    "4(?:[2-46]|5[3-5])|5|6(?:[1-689]|7[235-7])|7(?:[0-4]|5[2-7])|8[1-5]|(?:60|86)[23]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[12]|452|6788|86",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[4-7]|8[1-35]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{4,6})",
                format: "$1 $2 $3",
                leading: "9(?:2[0-4]|[35-9]|4[137-9])",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "2",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "8",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "92",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{5})(\\d{4})",
                format: "$1 $2 $3",
                leading: "9",
                npRule: "0$1",
            },
        ],
    },
    MN: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{4})",
                format: "$1 $2 $3",
                leading: "11|2[16]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[5-9]",
            },
            {
                pattern: "(\\d{3})(\\d{5,6})",
                format: "$1 $2",
                leading: "[12]2[1-3]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{5,6})",
                format: "$1 $2",
                leading: "[12](?:27|3[2-8]|4[2-68]|5[1-4689])[0-3]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{5})(\\d{4,5})",
                format: "$1 $2",
                leading: "[12]",
                npRule: "0$1",
            },
        ],
    },
    MO: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{3})",
                format: "$1 $2",
                leading: "0",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[268]",
            },
        ],
    },
    MP: {
        formats: [],
    },
    MQ: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[5-79]|8(?:0[6-9]|[36])",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "8",
                npRule: "0$1",
            },
        ],
    },
    MR: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[2-478]",
            },
        ],
    },
    MS: {
        formats: [],
    },
    MT: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[2357-9]",
            },
        ],
    },
    MU: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[2-46]|8[013]",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[57]",
            },
            {
                pattern: "(\\d{5})(\\d{5})",
                format: "$1 $2",
                leading: "8",
            },
        ],
    },
    MV: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1-$2",
                leading: "[34679]",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[89]",
            },
        ],
    },
    MW: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "1[2-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[1-37-9]",
                npRule: "0$1",
            },
        ],
    },
    MX: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "33|5[56]|81",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[2-9]",
            },
        ],
    },
    MY: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1-$2 $3",
                leading: "[4-79]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1-$2 $3",
                leading: "1(?:[02469]|[37][1-9]|53|8(?:[1-46-9]|5[7-9]))|8",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{4})(\\d{4})",
                format: "$1-$2 $3",
                leading: "3",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{2})(\\d{4})",
                format: "$1-$2-$3-$4",
                leading: "1(?:[367]|80)",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1-$2 $3",
                leading: "15",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4})",
                format: "$1-$2 $3",
                leading: "1",
                npRule: "0$1",
            },
        ],
    },
    MZ: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "2|8[2-9]",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "8",
            },
        ],
    },
    NA: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "88",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "6",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "87",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "8",
                npRule: "0$1",
            },
        ],
    },
    NC: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})",
                format: "$1.$2.$3",
                leading: "[02-57-9]",
            },
        ],
    },
    NE: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "08",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[089]|2[013]|7[0467]",
            },
        ],
    },
    NF: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{4})",
                format: "$1 $2",
                leading: "1[0-3]",
            },
            {
                pattern: "(\\d)(\\d{5})",
                format: "$1 $2",
                leading: "[13]",
            },
        ],
    },
    NG: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[7-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "20[129]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{2})(\\d{4})",
                format: "$1 $2 $3",
                leading: "2",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{4})(\\d{4,5})",
                format: "$1 $2 $3",
                leading: "[78]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{5})(\\d{5,6})",
                format: "$1 $2 $3",
                leading: "[78]",
                npRule: "0$1",
            },
        ],
    },
    NI: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[125-8]",
            },
        ],
    },
    NL: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4,7})",
                format: "$1 $2",
                leading: "[89]0",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{7})",
                format: "$1 $2",
                leading: "66",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{8})",
                format: "$1 $2",
                leading: "6",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "1[16-8]|2[259]|3[124]|4[17-9]|5[124679]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[1-578]|91",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{5})",
                format: "$1 $2 $3",
                leading: "9",
                npRule: "0$1",
            },
        ],
    },
    NO: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2})(\\d{3})",
                format: "$1 $2 $3",
                leading: "8",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[2-79]",
            },
        ],
    },
    NP: {
        formats: [
            {
                pattern: "(\\d)(\\d{7})",
                format: "$1-$2",
                leading: "1[2-6]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{6})",
                format: "$1-$2",
                leading: "1[01]|[2-8]|9(?:[1-59]|[67][2-6])",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{7})",
                format: "$1-$2",
                leading: "9",
            },
        ],
    },
    NR: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[24-9]",
            },
        ],
    },
    NU: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "8",
            },
        ],
    },
    NZ: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3,8})",
                format: "$1 $2",
                leading: "8[1-79]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2,3})",
                format: "$1 $2 $3",
                leading: "50(?:[0367]|88)|8|90",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "24|[346]|7[2-57-9]|9[2-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "2(?:10|74)|[589]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3,4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "2[028]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})(\\d{2,6})",
                format: "$1 $2 $3 $4",
                leading: "1",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,5})",
                format: "$1 $2 $3",
                leading: "2(?:[169]|7[0-35-9])|7",
                npRule: "0$1",
            },
        ],
    },
    OM: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4,6})",
                format: "$1 $2",
                leading: "[58]",
            },
            {
                pattern: "(\\d{2})(\\d{6})",
                format: "$1 $2",
                leading: "2",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[179]",
            },
        ],
    },
    PA: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1-$2",
                leading: "[1-57-9]",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1-$2",
                leading: "[68]",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "8",
            },
        ],
    },
    PE: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{5})",
                format: "$1 $2",
                leading: "80",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d)(\\d{7})",
                format: "$1 $2",
                leading: "1",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{2})(\\d{6})",
                format: "$1 $2",
                leading: "[4-8]",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "9",
            },
        ],
    },
    PF: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3",
                leading: "44",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "4|8[7-9]",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "8",
            },
        ],
    },
    PG: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "18|[2-69]|85[02-46-9]",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[78]",
            },
        ],
    },
    PH: {
        formats: [
            {
                pattern: "(\\d)(\\d{5})",
                format: "$1 $2",
                leading: "2",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{4})(\\d{4,6})",
                format: "$1 $2",
                leading:
                    "3(?:230|397|461)|4(?:2(?:35|[46]4|51)|396|4(?:22|63)|59[347]|76[15])|5(?:221|446)|642[23]|8(?:622|8(?:[24]2|5[13]))",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{5})(\\d{4})",
                format: "$1 $2",
                leading: "3469|4(?:279|9(?:30|56))|8834",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d)(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "2",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[3-7]|8[2-8]",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[89]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "1",
            },
            {
                pattern: "(\\d{4})(\\d{1,2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3 $4",
                leading: "1",
            },
        ],
    },
    PK: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{2,7})",
                format: "$1 $2 $3",
                leading: "[89]0",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{5})",
                format: "$1 $2",
                leading: "1",
            },
            {
                pattern: "(\\d{3})(\\d{6,7})",
                format: "$1 $2",
                leading:
                    "9(?:2[3-8]|98)|(?:2(?:3[2358]|4[2-4]|9[2-8])|45[3479]|54[2-467]|60[468]|72[236]|8(?:2[2-689]|3[23578]|4[3478]|5[2356])|9(?:22|3[27-9]|4[2-6]|6[3569]|9[25-7]))[2-9]",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{2})(\\d{7,8})",
                format: "$1 $2",
                leading:
                    "(?:2[125]|4[0-246-9]|5[1-35-7]|6[1-8]|7[14]|8[16]|91)[2-9]",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{5})(\\d{5})",
                format: "$1 $2",
                leading: "58",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{3})(\\d{7})",
                format: "$1 $2",
                leading: "3",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "2[125]|4[0-246-9]|5[1-35-7]|6[1-8]|7[14]|8[16]|91",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "[24-9]",
                npRule: "(0$1)",
            },
        ],
    },
    PL: {
        formats: [
            {
                pattern: "(\\d{5})",
                format: "$1",
                leading: "19",
            },
            {
                pattern: "(\\d{3})(\\d{3})",
                format: "$1 $2",
                leading: "11|20|64",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{3})",
                format: "$1 $2 $3",
                leading:
                    "30|(?:1[2-8]|2[2-69]|3[2-4]|4[1-468]|5[24-689]|6[1-3578]|7[14-7]|8[1-79]|9[145])19",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2,3})",
                format: "$1 $2 $3",
                leading: "64",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "21|39|45|5[0137]|6[0469]|7[02389]|8(?:0[14]|8)",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "1[2-8]|[2-7]|8[1-79]|9[145]",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "8",
            },
        ],
    },
    PM: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3",
                leading: "[2-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "7",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "8",
                npRule: "0$1",
            },
        ],
    },
    PR: {
        formats: [],
    },
    PS: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[2489]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "5",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "1",
            },
        ],
    },
    PT: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "2[12]",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "16|[236-9]",
            },
        ],
    },
    PW: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[2-9]",
            },
        ],
    },
    PY: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3,6})",
                format: "$1 $2",
                leading: "[2-9]0",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{5})",
                format: "$1 $2",
                leading: "3[289]|4[246-8]|61|7[1-3]|8[1-36]",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{3})(\\d{4,5})",
                format: "$1 $2",
                leading:
                    "2[279]|3[13-5]|4[359]|5|6(?:[34]|7[1-46-8])|7[46-8]|85",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "2[14-68]|3[26-9]|4[1246-8]|6(?:1|75)|7[1-35]|8[1-36]",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "87",
            },
            {
                pattern: "(\\d{3})(\\d{6})",
                format: "$1 $2",
                leading: "9(?:[5-79]|8[1-8])",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[2-8]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "9",
            },
        ],
    },
    QA: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "2[136]|8",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[3-7]",
            },
        ],
    },
    RE: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[26-9]",
                npRule: "0$1",
            },
        ],
    },
    RO: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})",
                format: "$1 $2",
                leading: "2[3-6]\\d9",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{4})",
                format: "$1 $2",
                leading: "219|31",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[23]1",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[237-9]",
                npRule: "0$1",
            },
        ],
    },
    RS: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3,9})",
                format: "$1 $2",
                leading: "(?:2[389]|39)0|[7-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{5,10})",
                format: "$1 $2",
                leading: "[1-36]",
                npRule: "0$1",
            },
        ],
    },
    RU: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading:
                    "7(?:1(?:[0-356]2|4[29]|7|8[27])|2(?:13[03-69]|62[013-9]))|72[1-57-9]2",
                npRule: "8 ($1)",
            },
            {
                pattern: "(\\d{5})(\\d)(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading:
                    "7(?:1(?:0(?:[356]|4[023])|[18]|2(?:3[013-9]|5)|3[45]|43[013-79]|5(?:3[1-8]|4[1-7]|5)|6(?:3[0-35-9]|[4-6]))|2(?:1(?:3[178]|[45])|[24-689]|3[35]|7[457]))|7(?:14|23)4[0-8]|71(?:33|45)[1-79]",
                npRule: "8 ($1)",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "7",
                npRule: "8 ($1)",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2-$3-$4",
                leading: "[349]|8(?:[02-7]|1[1-8])",
                npRule: "8 ($1)",
            },
            {
                pattern: "(\\d{4})(\\d{4})(\\d{3})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "8",
                npRule: "8 ($1)",
            },
        ],
    },
    RW: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "0",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "2",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[7-9]",
                npRule: "0$1",
            },
        ],
    },
    SA: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{5})",
                format: "$1 $2",
                leading: "9",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "1",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "5",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "8",
            },
        ],
    },
    SB: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{5})",
                format: "$1 $2",
                leading: "6[89]|7|8[4-9]|9(?:[0-8]|9[0-8])",
            },
        ],
    },
    SC: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[246]|9[57]",
            },
        ],
    },
    SD: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[19]",
                npRule: "0$1",
            },
        ],
    },
    SE: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2,3})(\\d{2})",
                format: "$1-$2 $3",
                leading: "20",
                npRule: "0$1",
                intlFormat: "$1 $2 $3",
            },
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1-$2",
                leading: "9(?:00|39|44|9)",
                npRule: "0$1",
                intlFormat: "$1 $2",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2})",
                format: "$1-$2 $3",
                leading: "[12][136]|3[356]|4[0246]|6[03]|90[1-9]",
                npRule: "0$1",
                intlFormat: "$1 $2 $3",
            },
            {
                pattern: "(\\d)(\\d{2,3})(\\d{2})(\\d{2})",
                format: "$1-$2 $3 $4",
                leading: "8",
                npRule: "0$1",
                intlFormat: "$1 $2 $3 $4",
            },
            {
                pattern: "(\\d{3})(\\d{2,3})(\\d{2})",
                format: "$1-$2 $3",
                leading:
                    "1[2457]|2(?:[247-9]|5[0138])|3[0247-9]|4[1357-9]|5[0-35-9]|6(?:[125689]|4[02-57]|7[0-2])|9(?:[125-8]|3[02-5]|4[0-3])",
                npRule: "0$1",
                intlFormat: "$1 $2 $3",
            },
            {
                pattern: "(\\d{3})(\\d{2,3})(\\d{3})",
                format: "$1-$2 $3",
                leading: "9(?:00|39|44)",
                npRule: "0$1",
                intlFormat: "$1 $2 $3",
            },
            {
                pattern: "(\\d{2})(\\d{2,3})(\\d{2})(\\d{2})",
                format: "$1-$2 $3 $4",
                leading: "1[13689]|2[0136]|3[1356]|4[0246]|54|6[03]|90[1-9]",
                npRule: "0$1",
                intlFormat: "$1 $2 $3 $4",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1-$2 $3 $4",
                leading: "10|7",
                npRule: "0$1",
                intlFormat: "$1 $2 $3 $4",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{3})(\\d{2})",
                format: "$1-$2 $3 $4",
                leading: "8",
                npRule: "0$1",
                intlFormat: "$1 $2 $3 $4",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1-$2 $3 $4",
                leading:
                    "[13-5]|2(?:[247-9]|5[0138])|6(?:[124-689]|7[0-2])|9(?:[125-8]|3[02-5]|4[0-3])",
                npRule: "0$1",
                intlFormat: "$1 $2 $3 $4",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{3})",
                format: "$1-$2 $3 $4",
                leading: "9",
                npRule: "0$1",
                intlFormat: "$1 $2 $3 $4",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1-$2 $3 $4 $5",
                leading: "[26]",
                npRule: "0$1",
                intlFormat: "$1 $2 $3 $4 $5",
            },
        ],
    },
    SG: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[369]|8(?:0[1-9]|[1-9])",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "8",
            },
            {
                pattern: "(\\d{4})(\\d{4})(\\d{3})",
                format: "$1 $2 $3",
                leading: "7",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "1",
            },
        ],
    },
    SH: {
        formats: [],
    },
    SI: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3,6})",
                format: "$1 $2",
                leading: "8[09]|9",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{5})",
                format: "$1 $2",
                leading: "59|8",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[37][01]|4[013]|51|6",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[1-57]",
                npRule: "(0$1)",
            },
        ],
    },
    SJ: {
        formats: [],
    },
    SK: {
        formats: [
            {
                pattern: "(\\d)(\\d{2})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "21",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2,3})",
                format: "$1 $2 $3",
                leading: "[3-5][1-8]1[67]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{3})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "2",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[689]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[3-5]",
                npRule: "0$1",
            },
        ],
    },
    SL: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{6})",
                format: "$1 $2",
                leading: "[236-9]",
                npRule: "(0$1)",
            },
        ],
    },
    SM: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[5-7]",
            },
            {
                pattern: "(\\d{4})(\\d{6})",
                format: "$1 $2",
                leading: "0",
            },
        ],
    },
    SN: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "8",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[379]",
            },
        ],
    },
    SO: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{4})",
                format: "$1 $2",
                leading: "8[125]",
            },
            {
                pattern: "(\\d{6})",
                format: "$1",
                leading: "[134]",
            },
            {
                pattern: "(\\d)(\\d{6})",
                format: "$1 $2",
                leading: "[15]|2[0-79]|3[0-46-8]|4[0-7]",
            },
            {
                pattern: "(\\d{2})(\\d{5,7})",
                format: "$1 $2",
                leading: "1|28|9[2-9]",
            },
            {
                pattern: "(\\d)(\\d{7})",
                format: "$1 $2",
                leading: "[267]|904",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[346-9]",
            },
        ],
    },
    SR: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})",
                format: "$1-$2-$3",
                leading: "56",
            },
            {
                pattern: "(\\d{3})(\\d{3})",
                format: "$1-$2",
                leading: "[2-5]",
            },
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1-$2",
                leading: "[6-9]",
            },
        ],
    },
    SS: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[19]",
                npRule: "0$1",
            },
        ],
    },
    ST: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[29]",
            },
        ],
    },
    SV: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[89]",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[25-7]",
            },
            {
                pattern: "(\\d{3})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[89]",
            },
        ],
    },
    SX: {
        formats: [],
    },
    SY: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[1-4]|5[1-3]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[59]",
                npRule: "0$1",
            },
        ],
    },
    SZ: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[0237]",
            },
            {
                pattern: "(\\d{5})(\\d{4})",
                format: "$1 $2",
                leading: "9",
            },
        ],
    },
    TA: {
        formats: [],
    },
    TC: {
        formats: [],
    },
    TD: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[236-9]",
            },
        ],
    },
    TG: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[279]",
            },
        ],
    },
    TH: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "2",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[13-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "1",
            },
        ],
    },
    TJ: {
        formats: [
            {
                pattern: "(\\d{6})(\\d)(\\d{2})",
                format: "$1 $2 $3",
                leading: "3317",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{4})",
                format: "$1 $2 $3",
                leading: "44[02-479]|[34]7",
            },
            {
                pattern: "(\\d{4})(\\d)(\\d{4})",
                format: "$1 $2 $3",
                leading: "3(?:[1245]|3[12])",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "\\d",
            },
        ],
    },
    TK: {
        formats: [],
    },
    TL: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[2-489]|70",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "7",
            },
        ],
    },
    TM: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2-$3-$4",
                leading: "12",
                npRule: "(8 $1)",
            },
            {
                pattern: "(\\d{3})(\\d)(\\d{2})(\\d{2})",
                format: "$1 $2-$3-$4",
                leading: "[1-5]",
                npRule: "(8 $1)",
            },
            {
                pattern: "(\\d{2})(\\d{6})",
                format: "$1 $2",
                leading: "[67]",
                npRule: "8 $1",
            },
        ],
    },
    TN: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[2-57-9]",
            },
        ],
    },
    TO: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})",
                format: "$1-$2",
                leading: "[2-4]|50|6[09]|7[0-24-69]|8[05]",
            },
            {
                pattern: "(\\d{4})(\\d{3})",
                format: "$1 $2",
                leading: "0",
            },
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[5-9]",
            },
        ],
    },
    TR: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "512|8[01589]|90",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "5",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[24][1-8]|3[1-9]",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{6,7})",
                format: "$1 $2 $3",
                leading: "80",
                npRule: "0$1",
            },
        ],
    },
    TT: {
        formats: [],
    },
    TV: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})",
                format: "$1 $2",
                leading: "2",
            },
            {
                pattern: "(\\d{2})(\\d{4})",
                format: "$1 $2",
                leading: "90",
            },
            {
                pattern: "(\\d{2})(\\d{5})",
                format: "$1 $2",
                leading: "7",
            },
        ],
    },
    TW: {
        formats: [
            {
                pattern: "(\\d{2})(\\d)(\\d{4})",
                format: "$1 $2 $3",
                leading: "202",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{5})",
                format: "$1 $2",
                leading: "826",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{3})",
                format: "$1 $2 $3",
                leading: "83",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{4})",
                format: "$1 $2 $3",
                leading: "82",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[25]0|37|49|8[09]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d)(\\d{3,4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[23568]|4(?:0[2-48]|[1-478])|(?:400|7)[1-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[49]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4,5})",
                format: "$1 $2 $3",
                leading: "7",
                npRule: "0$1",
            },
        ],
    },
    TZ: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{2})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[89]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[24]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{7})",
                format: "$1 $2",
                leading: "5",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[67]",
                npRule: "0$1",
            },
        ],
    },
    UA: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading:
                    "6[12][29]|(?:35|4[1378]|5[12457]|6[49])2|(?:56|65)[24]|(?:3[1-46-8]|46)2[013-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{5})",
                format: "$1 $2",
                leading:
                    "3[1-8]|4(?:[1367]|[45][6-9]|8[4-6])|5(?:[1-5]|6(?:[015689]|3[02389])|7[4-6])|6(?:[12][3-7]|[459])",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[3-7]|89|9[1-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[89]",
                npRule: "0$1",
            },
        ],
    },
    UG: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{5})",
                format: "$1 $2",
                leading: "20240",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{6})",
                format: "$1 $2",
                leading: "20(?:[0135-7]|2[5-9])|4(?:6[45]|[7-9])|[7-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{7})",
                format: "$1 $2",
                leading: "[2-4]",
                npRule: "0$1",
            },
        ],
    },
    US: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1-$2",
                leading: "310",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "($1) $2-$3",
                leading: "[2-9]",
                intlFormat: "$1-$2-$3",
            },
        ],
    },
    UY: {
        formats: [
            {
                pattern: "(\\d{4,5})",
                format: "$1",
                leading: "21",
            },
            {
                pattern: "(\\d{3})(\\d{3,4})",
                format: "$1 $2",
                leading: "0",
            },
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[49]0|8",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "9",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[124]",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{2,4})",
                format: "$1 $2 $3",
                leading: "0",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})(\\d{2,4})",
                format: "$1 $2 $3 $4",
                leading: "0",
            },
        ],
    },
    UZ: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "[235-9]",
            },
        ],
    },
    VA: {
        formats: [],
    },
    VC: {
        formats: [],
    },
    VE: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{7})",
                format: "$1-$2",
                leading: "[24-689]",
                npRule: "0$1",
            },
        ],
    },
    VG: {
        formats: [],
    },
    VI: {
        formats: [],
    },
    VN: {
        formats: [
            {
                pattern: "(\\d{4})(\\d{4,6})",
                format: "$1 $2",
                leading: "1(?:2[02]|[89])",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "1[26]|6",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[1357-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "2[48]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{4})(\\d{3})",
                format: "$1 $2 $3",
                leading: "2",
                npRule: "0$1",
            },
        ],
    },
    VU: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "[57-9]",
            },
        ],
    },
    WF: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3",
                leading: "[47-9]",
            },
            {
                pattern: "(\\d{3})(\\d{2})(\\d{2})(\\d{2})",
                format: "$1 $2 $3 $4",
                leading: "8",
            },
        ],
    },
    WS: {
        formats: [
            {
                pattern: "(\\d{5})",
                format: "$1",
                leading: "[2-5]|6[1-9]",
            },
            {
                pattern: "(\\d{3})(\\d{3,7})",
                format: "$1 $2",
                leading: "[68]",
            },
            {
                pattern: "(\\d{2})(\\d{5})",
                format: "$1 $2",
                leading: "7",
            },
        ],
    },
    XK: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{5})",
                format: "$1 $2",
                leading: "[89]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[2-4]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "2|39",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{7,10})",
                format: "$1 $2",
                leading: "3",
                npRule: "0$1",
            },
        ],
    },
    YE: {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "[1-6]|7(?:[24-6]|8[0-7])",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "7",
                npRule: "0$1",
            },
        ],
    },
    YT: {
        formats: [],
    },
    ZA: {
        formats: [
            {
                pattern: "(\\d{2})(\\d{3,4})",
                format: "$1 $2",
                leading: "8[1-4]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{2,3})",
                format: "$1 $2 $3",
                leading: "8[1-4]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "860",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[1-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "8",
                npRule: "0$1",
            },
        ],
    },
    ZM: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[28]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{7})",
                format: "$1 $2",
                leading: "[579]",
                npRule: "0$1",
            },
        ],
    },
    ZW: {
        formats: [
            {
                pattern: "(\\d{3})(\\d{4})",
                format: "$1 $2",
                leading: "80",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "29[013-9]",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{2})(\\d{7})",
                format: "$1 $2",
                leading: "[256]|39|8[13-59]",
                npRule: "(0$1)",
            },
            {
                pattern: "(\\d{2})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "7",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3,4})",
                format: "$1 $2 $3",
                leading: "3",
                npRule: "0$1",
            },
            {
                pattern: "(\\d{4})(\\d{6})",
                format: "$1 $2",
                leading: "8",
                npRule: "0$1",
            },
        ],
    },
};

/** Format rules of non-geographic calling codes. */
export const phoneFormatByNonGeographicCode: Readonly<
    Record<string, PhoneFormatPlanType>
> = {
    "800": {
        formats: [
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "\\d",
            },
        ],
    },
    "808": {
        formats: [
            {
                pattern: "(\\d{4})(\\d{4})",
                format: "$1 $2",
                leading: "[1-9]",
            },
        ],
    },
    "870": {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "[235-7]",
            },
        ],
    },
    "878": {
        formats: [
            {
                pattern: "(\\d{2})(\\d{5})(\\d{5})",
                format: "$1 $2 $3",
                leading: "1",
            },
        ],
    },
    "881": {
        formats: [
            {
                pattern: "(\\d)(\\d{3})(\\d{5})",
                format: "$1 $2 $3",
                leading: "[0-37-9]",
            },
            {
                pattern: "(\\d)(\\d{3})(\\d{5,6})",
                format: "$1 $2 $3",
                leading: "6",
            },
        ],
    },
    "882": {
        formats: [
            {
                pattern: "(\\d{2})(\\d{5})",
                format: "$1 $2",
                leading: "16|342",
            },
            {
                pattern: "(\\d{2})(\\d{6})",
                format: "$1 $2",
                leading: "49",
            },
            {
                pattern: "(\\d{2})(\\d{2})(\\d{4})",
                format: "$1 $2 $3",
                leading: "1[36]|9",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{3})",
                format: "$1 $2 $3",
                leading: "3[23]",
            },
            {
                pattern: "(\\d{2})(\\d{3,4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "16",
            },
            {
                pattern: "(\\d{2})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "10|23|3(?:[15]|4[57])|4|5[12]",
            },
            {
                pattern: "(\\d{3})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "34",
            },
            {
                pattern: "(\\d{2})(\\d{4,5})(\\d{5})",
                format: "$1 $2 $3",
                leading: "[1-35]",
            },
        ],
    },
    "883": {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{2,8})",
                format: "$1 $2 $3",
                leading: "[14]|2[24-689]|3[02-689]|51[24-9]",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3",
                leading: "510",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{4})",
                format: "$1 $2 $3",
                leading: "21",
            },
            {
                pattern: "(\\d{4})(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "51[13]",
            },
            {
                pattern: "(\\d{3})(\\d{3})(\\d{3})(\\d{3})",
                format: "$1 $2 $3 $4",
                leading: "[235]",
            },
        ],
    },
    "888": {
        formats: [
            {
                pattern: "(\\d{3})(\\d{3})(\\d{5})",
                format: "$1 $2 $3",
            },
        ],
    },
    "979": {
        formats: [
            {
                pattern: "(\\d)(\\d{4})(\\d{4})",
                format: "$1 $2 $3",
                leading: "[1359]",
            },
        ],
    },
};
