/** Short error codes shown in the login URL so arbitrary text is never reflected. */
export type LoginErrorCode = "required" | "rate" | "invalid" | "forbidden";

const LOGIN_ERROR_MESSAGES: Record<LoginErrorCode, string> = {
  required: "Email/username and password are required.",
  rate: "Too many login attempts. Try again later.",
  invalid: "Invalid email, username, or password.",
  forbidden: "This account cannot sign in here.",
};

/** Turn a login error code from the query string into a safe, fixed message. */
export function loginErrorMessage(code: string | null | undefined): string | null {
  if (!code) return null;
  return LOGIN_ERROR_MESSAGES[code as LoginErrorCode] ?? LOGIN_ERROR_MESSAGES.invalid;
}
