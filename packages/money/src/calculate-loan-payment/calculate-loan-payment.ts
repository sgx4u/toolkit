import type { MoneyType } from "../types/money.type.js";
import type { CalculateLoanPaymentArgumentsType } from "./calculate-loan-payment.type.js";
import { getLoanPayment } from "../utils/finance.util.js";

/**
 * Returns the fixed payment that repays a loan, the EMI.
 *
 * The interest of a period is `rate / paymentsPerYear` percent and payments are
 * made at the end of each period. It is the `PMT` of a spreadsheet, as a
 * positive amount. With a rate of 0 it is the principal divided by the number
 * of payments. Since it is rounded, the last payment of
 * {@link createAmortizationSchedule} differs from it, usually by little. On a
 * long loan at a high rate the difference can be large: 1,000.00 at 30% over
 * 360 months is 25.00 a month, which only covers the interest, so the last
 * payment is 1,025.00. It is exact while the powers stay short enough, as for
 * 2800 payments at a rate such as `8.25`. A plan of more payments, or of fewer
 * at a rate with many decimals such as `16 / 3`, is worked out in floating
 * point, so a very large payment can be some minor units off.
 *
 * @throws {@link RangeError} When the principal is not money or is negative,
 * `rate` is negative or not finite, `payments` is not a whole number from 1 to
 * 12000, `paymentsPerYear` is not a whole number of 1 or more, or the result is
 * outside the safe integer range.
 * @example
 * calculateLoanPayment({ principal: { amount: 1000000, currency: "USD" }, rate: 8, payments: 10 }) // { amount: 103703, currency: "USD" }
 * @see {@link createAmortizationSchedule}
 */
export function calculateLoanPayment(
    loan: CalculateLoanPaymentArgumentsType,
): MoneyType {
    return getLoanPayment(loan, "calculateLoanPayment");
}
