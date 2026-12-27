import type { CalculateLoanPaymentArgumentsType } from "../calculate-loan-payment/calculate-loan-payment.type.js";
import type { AmortizationRowType } from "./create-amortization-schedule.type.js";
import { getLoanPayment } from "../utils/finance.util.js";
import { divideRounded, requireRatio } from "../utils/decimal.util.js";
import { toMoney } from "../utils/money.util.js";

/**
 * Lists every payment of a loan with its interest, principal and the balance
 * left.
 *
 * Each row's interest is that of the balance before it, rounded once, and the
 * rest of the payment repays principal. The last payment takes whatever is
 * left, so the balance ends at exactly 0 and the principal parts add up to the
 * loan. Where rounding makes the loan run out early, the later rows are 0.
 * Where the rounded payment barely exceeds the interest, as on a long loan at a
 * high rate, the last payment is large and can be most of the loan.
 *
 * @returns One row for each payment, in order.
 * @throws {@link RangeError} For the arguments {@link calculateLoanPayment}
 * refuses, or when a row is outside the safe integer range.
 * @example
 * createAmortizationSchedule({ principal: { amount: 800000, currency: "USD" }, rate: 10, payments: 3, paymentsPerYear: 1 })[2]?.interest // { amount: 29245, currency: "USD" }
 * @see {@link calculateLoanPayment}
 */
export function createAmortizationSchedule(
    loan: CalculateLoanPaymentArgumentsType,
): AmortizationRowType[] {
    const payment = BigInt(
        getLoanPayment(loan, "createAmortizationSchedule").amount,
    );
    const {
        principal,
        rate,
        payments,
        paymentsPerYear = 12,
        mode = "halfExpand",
    } = loan;
    const percent = requireRatio(rate, "createAmortizationSchedule", "rate");
    const whole = percent.denominator * 100n * BigInt(paymentsPerYear);
    const money = (amount: bigint): AmortizationRowType["balance"] =>
        toMoney(amount, principal.currency, "createAmortizationSchedule");

    let balance = BigInt(principal.amount);

    return Array.from({ length: payments }, (_, index) => {
        const interest = divideRounded(
            balance * percent.numerator,
            whole,
            mode,
        );
        let repaid = payment > interest ? payment - interest : 0n;
        if (repaid > balance || index === payments - 1) repaid = balance;
        balance -= repaid;

        return {
            number: index + 1,
            payment: money(interest + repaid),
            interest: money(interest),
            principal: money(repaid),
            balance: money(balance),
        };
    });
}
