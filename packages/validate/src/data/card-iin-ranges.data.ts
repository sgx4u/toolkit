/**
 * Issuer identification prefixes used by `getCreditCardBrand`.
 *
 * The sources below were retrieved 2026-12-23.
 *
 * - Visa `4`: Visa, "8-Digit BIN Expansion FAQ" for merchants:
 *   https://usa.visa.com/content/dam/VCOM/global/partner-with-us/documents/na-enca-visa-numerics-faq-merchants.pdf
 * - Mastercard `51`–`55` and `2221`–`2720`: Mastercard Developers, BIN
 *   Lookup support:
 *   https://developer.mastercard.com/bin-lookup/documentation/support/
 * - American Express `34` and `37`: American Express, "Get started":
 *   https://www.americanexpress.com/uk/merchant/get-started.html
 * - Discover `6011`, `644`–`649`, `622126`–`622925` and `6500`–`6589`,
 *   Diners Club `300`–`305`, `36`, `38` and `39`, and JCB `3528`–`3589`:
 *   Discover Global Network, "IIN Range Summary" of 2026:
 *   https://www.discoverglobalnetwork.com/content/dam/discover/en_us/dgn/docs/IPP-VAR-Enabler-Compliance.pdf
 * - UnionPay `62`: UnionPay International, card using instructions:
 *   https://m.unionpayintl.com/en/serviceCenter/cardUsingInstructions/816.shtml
 * - Troy `9792`: the pattern sent by BKM, which runs Troy, to the W3C
 *   payments working group in 2019:
 *   https://lists.w3.org/Archives/Public/public-payments-wg/2019Nov/0036.html
 *
 * Elo prefixes and Hipercard `606282` are the ranges in Braintree
 * `credit-card-type` (MIT), which cites the networks' published BIN
 * lists. No document of Elo or Hipercard was found to check them:
 * https://github.com/braintree/credit-card-type
 *
 * Only the English Wikipedia article "Payment card number", section
 * "Issuer identification number (IIN)", states these ranges; no document
 * of the scheme was found: the Maestro prefixes, Mir `2200`–`2204`,
 * RuPay `353`, `356`, `508`, `60`, `65`, `81` and `82`, and Discover
 * `6590`–`6599`:
 * https://en.wikipedia.org/wiki/Payment_card_number
 *
 * Wikipedia text is available under Creative Commons Attribution-ShareAlike
 * 4.0. Braintree `credit-card-type` is MIT:
 *
 * Copyright (c) 2014 Braintree
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 *
 * JCB `2131` and `1800`, UnionPay `81`, Maestro's broad `50`/`56`–`67`
 * blocks, Troy's `65`, `36` and `2205` numbers, Elo ranges that appear in
 * only one secondary list, and Hipercard `384`/`60` are left out.
 */
export const cardIinRanges: CardIinRangeType[] = [
    { brand: "american-express", start: "34", end: "34" },
    { brand: "american-express", start: "37", end: "37" },
    { brand: "diners-club", start: "300", end: "305" },
    { brand: "diners-club", start: "36", end: "36" },
    { brand: "diners-club", start: "38", end: "38" },
    { brand: "diners-club", start: "39", end: "39" },
    { brand: "jcb", start: "3528", end: "3589" },
    { brand: "rupay", start: "353", end: "353" },
    { brand: "rupay", start: "356", end: "356" },
    { brand: "visa", start: "4", end: "4" },
    { brand: "elo", start: "401178", end: "401179" },
    { brand: "elo", start: "431274", end: "431274" },
    { brand: "elo", start: "438935", end: "438935" },
    { brand: "elo", start: "451416", end: "451416" },
    { brand: "elo", start: "457393", end: "457393" },
    { brand: "elo", start: "457631", end: "457632" },
    { brand: "mastercard", start: "51", end: "55" },
    { brand: "mastercard", start: "2221", end: "2720" },
    { brand: "maestro", start: "5018", end: "5018" },
    { brand: "maestro", start: "5020", end: "5020" },
    { brand: "maestro", start: "5038", end: "5038" },
    { brand: "maestro", start: "5893", end: "5893" },
    { brand: "elo", start: "504175", end: "504175" },
    { brand: "elo", start: "506699", end: "506778" },
    { brand: "elo", start: "509000", end: "509999" },
    { brand: "rupay", start: "508", end: "508" },
    { brand: "mir", start: "2200", end: "2204" },
    { brand: "discover", start: "6011", end: "6011" },
    { brand: "discover", start: "644", end: "649" },
    { brand: "discover", start: "65", end: "65" },
    { brand: "discover", start: "622126", end: "622925" },
    { brand: "unionpay", start: "62", end: "62" },
    { brand: "maestro", start: "6304", end: "6304" },
    { brand: "maestro", start: "6759", end: "6759" },
    { brand: "maestro", start: "6761", end: "6763" },
    { brand: "rupay", start: "60", end: "60" },
    { brand: "rupay", start: "65", end: "65" },
    { brand: "rupay", start: "81", end: "81" },
    { brand: "rupay", start: "82", end: "82" },
    { brand: "hipercard", start: "606282", end: "606282" },
    { brand: "elo", start: "627780", end: "627780" },
    { brand: "elo", start: "636297", end: "636297" },
    { brand: "elo", start: "636368", end: "636368" },
    { brand: "elo", start: "650031", end: "650033" },
    { brand: "elo", start: "650035", end: "650051" },
    { brand: "elo", start: "650057", end: "650081" },
    { brand: "elo", start: "650405", end: "650439" },
    { brand: "elo", start: "650485", end: "650538" },
    { brand: "elo", start: "650541", end: "650598" },
    { brand: "elo", start: "650700", end: "650718" },
    { brand: "elo", start: "650720", end: "650727" },
    { brand: "elo", start: "650901", end: "650978" },
    { brand: "elo", start: "651652", end: "651679" },
    { brand: "elo", start: "651680", end: "651704" },
    { brand: "elo", start: "655000", end: "655019" },
    { brand: "elo", start: "655021", end: "655058" },
    { brand: "troy", start: "9792", end: "9792" },
];

export type CardIinRangeType = {
    brand:
        | "visa"
        | "mastercard"
        | "american-express"
        | "discover"
        | "diners-club"
        | "jcb"
        | "unionpay"
        | "maestro"
        | "rupay"
        | "mir"
        | "elo"
        | "hipercard"
        | "troy";
    start: string;
    end: string;
};
