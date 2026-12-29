import { getBillingPeriod } from "../get-billing-period/get-billing-period.js";
import type {
    GetRotationMemberArgumentsType,
    RotationMemberType,
} from "./get-rotation-member.type.js";

/**
 * Returns who is on duty at `date` in a rotation.
 *
 * The first shift belongs to `members[0]` and starts at `start`. Each
 * later shift lasts `every` and is counted from `start` the same way
 * `getBillingPeriod` counts periods, so a handover at 09:00 stays at
 * 09:00 across a clock change when `every` is a calendar unit. A date
 * equal to a handover belongs to the shift that starts there. `index` is
 * the member's index in `members`. A date before `start`, an empty
 * `members` list, a duration that does not move forward, an unusable date,
 * zone, or duration, or a shift number of `2 ** 53` or more gives
 * `undefined`. A date far from `start`
 * costs no more than a near one. The returned `Date` objects are new, and
 * the inputs are not mutated.
 *
 * @returns The shift, or `undefined` when the call has no usable answer.
 * @example
 * getRotationMember({
 *     members: ["Ada", "Grace", "Alan"],
 *     start: "2026-01-05T09:00:00Z",
 *     every: { days: 1 },
 *     date: "2026-01-07T10:00:00Z",
 *     timeZone: "UTC",
 * })?.member // "Alan"
 * @see {@link getBillingPeriod} Counts the same shifts as billing periods.
 * @see {@link addDuration} Moves a date by one shift.
 */
export function getRotationMember<Member>(
    getRotationMemberArguments: GetRotationMemberArgumentsType<Member>,
): RotationMemberType<Member> | undefined {
    const { members, start, ...shift } = getRotationMemberArguments;
    if (members.length === 0) return undefined;

    const period = getBillingPeriod({ ...shift, anchor: start });
    if (period === undefined) return undefined;

    const index = period.index % members.length;

    return {
        member: members[index] as Member,
        index,
        start: period.start,
        end: period.end,
    };
}
