const quotaFailure = "type.googleapis.com/google.rpc.QuotaFailure";

/** Whether the details of a Gemini error name a quota counted per day. */
export function isDailyQuota(details: unknown): boolean {
    if (!Array.isArray(details)) return false;

    return details.some((detail: unknown) => {
        const { "@type": type, violations } = (detail ?? {}) as {
            "@type"?: unknown;
            violations?: unknown;
        };

        return (
            type === quotaFailure &&
            Array.isArray(violations) &&
            violations.some((violation) => {
                const id = (violation as { quotaId?: unknown } | null)?.quotaId;

                return typeof id === "string" && id.includes("PerDay");
            })
        );
    });
}
