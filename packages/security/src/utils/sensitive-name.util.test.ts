import { describe, expect, it } from "vitest";
import { isSensitiveName, normalizeName } from "./sensitive-name.util.js";

describe("isSensitiveName", () => {
    it("knows secret names in any spelling", () => {
        for (const name of [
            "password",
            "X-API-Key",
            "client_secret",
            "refreshToken",
            "refreshTokens",
            "access_tokens",
            "authTokens",
            "apiTokens",
            "Set-Cookie",
            "user[password]",
            "token[]",
            "password[0]",
            "user[password][1]",
            "passphrase",
            "ssh_passphrase",
            "passcode",
            "passwordHash",
            "password2",
            "password_confirmation",
            "PIN",
            "cvv",
            "cvc",
            "DB_PASS",
            "dbPass",
            "encryptionKey",
            "signing_key",
            "secret_key_base",
            "Ocp-Apim-Subscription-Key",
            "confirmPass",
            "otpCode",
        ]) {
            expect(isSensitiveName(name)).toBe(true);
        }
        for (const name of [
            "tokenCount",
            "tokens",
            "maxTokens",
            "code",
            "key",
            "passenger",
            "shipping",
            "bypass",
            "compass",
            "primaryKey",
            "seed",
            "phrase",
            "mnemonicCount",
            "pinned",
            "items[0]",
            "",
        ]) {
            expect(isSensitiveName(name)).toBe(false);
        }
        expect(isSensitiveName("Lic-ence", new Set(["licence"]))).toBe(true);
        expect(normalizeName("%zz")).toBe("%zz");
    });
    it.each([
        "SMTP_PASS",
        "SMTP_PASS_BASE64",
        "smtpPassB64",
        "MYSQL_PWD",
        "REDIS_PASS",
        "userPass",
        "SMTPPass",
        "user[smtp_pass]",
        "passwordConfirm",
        "X-Auth-Key",
        "auth key",
        "AccountKey",
        "account_key",
    ])("counts %s as secret", (name) => {
        expect(isSensitiveName(name)).toBe(true);
    });

    it.each(["bypass", "compass", "BYPASS", "pass_rate", "passed"])(
        "leaves %s visible",
        (name) => {
            expect(isSensitiveName(name)).toBe(false);
        },
    );
});

/** A `snake_case` name as `.env`, camel, Pascal and kebab case write it. */
function spell(name: string): string[] {
    const words = name.split("_");
    const pascal = words
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join("");

    return [
        name,
        name.toUpperCase(),
        pascal.charAt(0).toLowerCase() + pascal.slice(1),
        pascal,
        words.join("-"),
    ];
}

/** A name with a number, or a word after it, that keeps it the same secret. */
function withSuffixes(name: string): string[] {
    return [
        name,
        `${name}1`,
        `${name}2`,
        `${name}_2`,
        `${name}_new`,
        `${name}_old`,
        `${name}_current`,
        `${name}_repeat`,
        `${name}_confirm`,
        `${name}_confirmation`,
        `${name}_hash`,
    ];
}

// Secret names of web frameworks, sign-up forms, `.env` files, OAuth and cloud
// SDKs.
const credentials = [
    "password",
    "passwd",
    "pwd",
    "pass",
    "pw",
    "psw",
    "pswd",
    "passcode",
    "passphrase",
    "seed_phrase",
    "mnemonic",
    "wallet_mnemonic",
    "pin",
    "cvv",
    "cvc",
    "otp",
];
const secrets = [
    "password_digest",
    "PRIVATE_KEY_BASE64",
    "privateKeyBase64",
    "CLIENT_SECRET_B64",
    "tokenB64",
    "api_key_base64_2",
    "password_salt",
    "encrypted_password",
    "plain_password",
    "user_pass",
    "user_password",
    "db_password",
    "mail_password",
    "j_password",
    "key_store_password",
    "secret",
    "client_secret",
    "app_secret",
    "jwt_secret",
    "nextauth_secret",
    "otp_secret",
    "secret_key",
    "secret_key_base",
    "secret_access_key",
    "secret_string",
    "secret_value",
    "master_key",
    "app_key",
    "api_key",
    "jwt_key",
    "hmac_key",
    "account_key",
    "shared_access_key",
    "shared_access_signature",
    "private_key",
    "encryption_key",
    "signing_key",
    "subscription_key",
    "service_role_key",
    "functions_key",
    "connection_string",
    "token",
    "access_token",
    "refresh_token",
    "id_token",
    "session_token",
    "csrf_token",
    "authenticity_token",
    "remember_token",
    "reset_password_token",
    "confirmation_token",
    "request_verification_token",
    "credential",
    "cookie",
    "authorization",
    "authorization_code",
    "device_code",
    "code_verifier",
    "client_assertion",
    "saml_response",
    "recovery_codes",
    "backup_codes",
    "security_stamp",
    "session_id",
    "session",
    "auth",
    "jwt",
    "totp",
];

describe("the class of secret names", () => {
    it.each([...credentials, ...secrets])(
        "knows every spelling of %s",
        (name) => {
            const missed = withSuffixes(name)
                .flatMap(spell)
                .filter((spelling) => !isSensitiveName(spelling));
            expect(missed).toEqual([]);
        },
    );

    it.each(credentials)("knows %s with a word before it", (name) => {
        const missed = ["new", "old", "current", "repeat", "retype", "confirm"]
            .flatMap((word) => withSuffixes(`${word}_${name}`))
            .flatMap(spell)
            .filter((spelling) => !isSensitiveName(spelling));
        expect(missed).toEqual([]);
    });

    it.each([
        "password1",
        "new_password2",
        "_password",
        "_token",
        "__RequestVerificationToken",
        "csrfmiddlewaretoken",
        "JSESSIONID",
        "ASP.NET_SessionId",
        ".ASPXAUTH",
        ".AspNetCore.Cookies",
        "__Secure-next-auth.session-token",
        "spring.datasource.password",
        "psw-repeat",
        "repassword",
        "confirmpass",
        "newpass",
        "user[plainPassword][first]",
        "registration%5Bpassword%5D%5Bsecond%5D",
        "card_cvc",
        "cardCvc",
        "email_otp",
        "userPin",
        "PASS_2",
    ])("counts %s as secret", (name) => {
        expect(isSensitiveName(name)).toBe(true);
    });

    it.each([
        "password_reset_url",
        "password_reset_at",
        "password_changed_at",
        "password_expires_in",
        "password_min_length",
        "password_policy",
        "password_strength",
        "password_hint",
        "passwordless",
        "passwordlessLogin",
        "tokenCount",
        "token_count",
        "max_tokens",
        "maxTokens",
        "prompt_tokens",
        "tokens",
        "token_type",
        "token_url",
        "token_expires_at",
        "tokenizer",
        "keyboard",
        "key",
        "keys",
        "key_id",
        "public_key",
        "publicKey",
        "primary_key",
        "foreign_key",
        "sort_key",
        "partition_key",
        "cache_key",
        "idempotency_key",
        "monkey",
        "secretary",
        "secretName",
        "secret_arn",
        "secret_version",
        "credential_type",
        "cookie_policy",
        "signature_method",
        "author",
        "authority",
        "auth_method",
        "auth_type",
        "oauth",
        "oauth2",
        "authenticated",
        "session_count",
        "session_timeout",
        "sessions",
        "connection_string_name",
        "pin_code",
        "pinned",
        "pinned1",
        "spin",
        "new_spin",
        "passenger",
        "passport_number",
        "passed",
        "passing_score",
        "bypass_cache",
        "compass",
        "compass2",
        "new_email",
        "old_price",
        "current_page",
        "current_user",
        "confirm_email",
        "email_confirmation",
        "confirmation_number",
        "repeat_count",
        "hash",
        "commit_hash",
        "file_hash",
        "content_digest",
        "base64",
        "image_base64",
        "publicKeyB64",
        "address1",
        "address2",
        "version_2",
        "sha256",
        "code",
        "zip_code",
        "error_code",
        "first",
        "user[first]",
        "second",
        "new",
        "2",
    ])("leaves %s visible", (name) => {
        expect(isSensitiveName(name)).toBe(false);
    });

    it("reads a very long name in time", () => {
        for (const piece of ["1", "old", "_2", "new_"]) {
            expect(isSensitiveName(`${piece.repeat(50_000)}x`)).toBe(false);
            expect(isSensitiveName(`x${piece.repeat(50_000)}`)).toBe(false);
        }
    });
});
