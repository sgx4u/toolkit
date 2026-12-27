/** The kind of secret that was replaced. */
export type SecretKindType =
    | "github"
    | "gitlab"
    | "aws"
    | "stripe"
    | "openai"
    | "anthropic"
    | "slack"
    | "slackWebhook"
    | "google"
    | "cloudflare"
    | "npm"
    | "pypi"
    | "sendgrid"
    | "twilio"
    | "shopify"
    | "discord"
    | "jwt"
    | "privateKey"
    | "huggingface"
    | "groq"
    | "vercel"
    | "xai"
    | "openrouter"
    | "digitalocean"
    | "supabase"
    | "linear"
    | "notion"
    | "databricks"
    | "resend"
    | "telegram"
    | "vault"
    | "grafana"
    | "atlassian"
    | "docker"
    | "postman"
    | "sentry"
    | "newRelic"
    | "replicate"
    | "figma"
    | "perplexity"
    | "doppler"
    | "rubygems"
    | "planetscale"
    | "terraformCloud"
    | "azure"
    | "authorization"
    | "urlPassword"
    | "namedSecret";

/** Writes the replacement for one matched secret. */
export type SecretReplacementType = (
    kind: SecretKindType,
    matched: string,
) => string;

export type RedactSecretsArgumentsType = {
    /** The text to scan. */
    text: string;
    /**
     * The text written in place of each secret, or a function given the
     * kind and the matched text.
     *
     * @defaultValue `"[REDACTED]"`
     */
    replacement?: string | SecretReplacementType;
    /**
     * Whether the value written after a secret name, as in `password=x` or
     * `--token x`, is replaced too, with the kind `"namedSecret"`.
     *
     * @defaultValue `false`
     */
    isFindingNamedSecrets?: boolean;
    /**
     * More secret names, compared without case, `-`, `_` or `.`. It is used
     * only with `isFindingNamedSecrets`.
     *
     * @defaultValue `[]`
     */
    secretNames?: readonly string[];
};
