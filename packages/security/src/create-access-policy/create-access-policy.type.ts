/** A permission, or one that holds only when a condition is met. */
export type AccessRuleType<Context> =
    | string
    | {
          /** The permission or pattern, such as `"post:update"` or `"post:*"`. */
          permission: string;
          /**
           * Whether the rule holds in this case, such as only for the author of
           * a post. It is asked only when the check has a `context`. Load what
           * it needs first: a promise is not awaited and does not count as
           * `true`.
           */
          when: (context: Context) => boolean;
      };

export type AccessRoleType<Context> = {
    /** The roles whose rules this one has too, denials included. */
    inherits?: readonly string[];
    /** What the role may do. */
    allows?: readonly AccessRuleType<Context>[];
    /** What the role may never do, also when another rule allows it. */
    denies?: readonly AccessRuleType<Context>[];
};

export type CreateAccessPolicyArgumentsType<Context> = {
    /** The rules of each role, by its name. */
    roles: Readonly<Record<string, AccessRoleType<Context>>>;
};

export type AccessCheckArgumentsType<Context> = {
    /** The roles the user has. A role the policy does not know gives nothing. */
    roles: readonly string[];
    /** What the user wants to do, such as `"post:update"`. */
    permission: string;
    /**
     * What the conditions look at, such as the user and the record. Without it
     * a condition of `allows` does not hold and one of `denies` does.
     */
    context?: Context;
};

export type AccessPolicyType<Context> = {
    /**
     * Whether a user with these roles may do this.
     *
     * @throws {RangeError} When `permission` has an empty part or a `*`.
     */
    can: (check: AccessCheckArgumentsType<Context>) => boolean;
};
