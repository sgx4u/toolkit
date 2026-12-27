/**
 * The countries of each shared calling code, the main country first.
 * Checked 2026-12-23. Source: the numbering plans of @sgx4u/validate.
 *
 * Telephone numbering plans for every region in Google's libphonenumber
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
 *
 * Written by scripts/write-data.mjs. Do not edit by hand.
 */
export const callingCodeCountries: Readonly<Record<string, readonly string[]>> =
    {
        "1": [
            "US",
            "AG",
            "AI",
            "AS",
            "BB",
            "BM",
            "BS",
            "CA",
            "DM",
            "DO",
            "GD",
            "GU",
            "JM",
            "KN",
            "KY",
            "LC",
            "MP",
            "MS",
            "PR",
            "SX",
            "TC",
            "TT",
            "VC",
            "VG",
            "VI",
        ],
        "7": ["RU", "KZ"],
        "39": ["IT", "VA"],
        "44": ["GB", "GG", "IM", "JE"],
        "47": ["NO", "SJ"],
        "61": ["AU", "CC", "CX"],
        "212": ["MA", "EH"],
        "262": ["RE", "YT"],
        "358": ["FI", "AX"],
        "590": ["GP", "BL", "MF"],
        "599": ["CW", "BQ"],
    };
