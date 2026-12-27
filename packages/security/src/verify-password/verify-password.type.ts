/** The arguments of `verifyPassword`. */
export type VerifyPasswordArgumentsType = {
    /** The password as the person typed it. */
    password: string;
    /** The stored string `hashPassword` returned. */
    hash: string;
    /**
     * The count your app hashes with now, used to set `needsRehash`. Pass the
     * same value as to `hashPassword`.
     *
     * @defaultValue 600000
     */
    iterations?: number;
};

/** The result of `verifyPassword`. */
export type VerifyPasswordResultType =
    | {
          /** The password is the one that was hashed. */
          isValid: true;
          /**
           * The stored string is weaker than a current one: hash the password
           * again and store the new string.
           */
          needsRehash: boolean;
      }
    | {
          /** The password must be refused. */
          isValid: false;
          /**
           * `"wrongPassword"`, or `"unreadableHash"` for a stored string this
           * function cannot check, which points to a fault in the data.
           */
          reason: "wrongPassword" | "unreadableHash";
      };
