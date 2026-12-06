import type {
  AuthValidationIssue,
  LoginRequest,
  LoginResponse,
  PasswordResetRequest,
  PasswordResetResponse,
  RefreshRequest,
  RefreshResponse,
  RegisterRequest,
  RegisterResponse,
  UserProfile,
} from "@/types/auth";

export class AuthApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly validationIssues: AuthValidationIssue[] = [],
  ) {
    super(message);
    this.name = "AuthApiError";
  }
}

export class AuthNetworkError extends Error {}

// Keeps malformed backend errors from reaching the form.
function isValidationIssue(value: unknown): value is AuthValidationIssue {
  return (
    typeof value === "object" &&
    value !== null &&
    "loc" in value &&
    Array.isArray(value.loc) &&
    value.loc.every((part: unknown) => typeof part === "string" || typeof part === "number") &&
    "msg" in value &&
    typeof value.msg === "string" &&
    "type" in value &&
    typeof value.type === "string"
  );
}

// Applies the same network and FastAPI error handling across auth requests.
async function requestAuth<ResponseBody>(
  path: "/login" | "/register" | "/forgot-password" | "/refresh" | "/me",
  options: RequestInit,
): Promise<ResponseBody> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

  if (!apiUrl) {
    throw new Error("NEXT_PUBLIC_API_URL is missing.");
  }

  let response: Response;

  try {
    response = await fetch(`${apiUrl}/auth${path}`, options);
  } catch {
    throw new AuthNetworkError("Could not reach the authentication service. Please try again.");
  }

  if (response.ok) {
    return response.json() as Promise<ResponseBody>;
  }

  const body: unknown = await response.json().catch(() => null);

  const detail = typeof body === "object" && body !== null && "detail" in body ? body.detail : undefined;

  const validationIssues = Array.isArray(detail)
    ? detail.filter(isValidationIssue)
    : [];

  const message = typeof detail === "string" && detail.trim() ? detail : "Authentication request failed. Please try again.";

  throw new AuthApiError(message, response.status, validationIssues);
}

// Sends JSON bodies for auth forms.
function postAuth<ResponseBody>(
  path: "/login" | "/register" | "/forgot-password" | "/refresh",
  payload: LoginRequest | RegisterRequest | PasswordResetRequest | RefreshRequest,
): Promise<ResponseBody> {
  return requestAuth<ResponseBody>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

// Keeps incomplete credentials out of the session.
function hasSessionTokens(response: unknown): response is RefreshResponse {
  return (
    typeof response === "object" &&
    response !== null &&
    "access_token" in response &&
    typeof response.access_token === "string" &&
    Boolean(response.access_token.trim()) &&
    "refresh_token" in response &&
    typeof response.refresh_token === "string" &&
    Boolean(response.refresh_token.trim()) &&
    "expires_in" in response &&
    typeof response.expires_in === "number" &&
    Number.isFinite(response.expires_in) &&
    response.expires_in > 0
  );
}

// Returns the session credentials and user details from login.
export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  const response = await postAuth<unknown>("/login", credentials);

  if (
    !hasSessionTokens(response) ||
    !("token_type" in response) ||
    typeof response.token_type !== "string" ||
    !("uid" in response) ||
    typeof response.uid !== "string" ||
    !("email" in response) ||
    typeof response.email !== "string" ||
    !("display_name" in response) ||
    (response.display_name !== null && typeof response.display_name !== "string")
  ) {
    throw new Error("The sign-in response was incomplete. Please try again.");
  }

  return {
    access_token: response.access_token,
    refresh_token: response.refresh_token,
    expires_in: response.expires_in,
    token_type: response.token_type,
    uid: response.uid,
    email: response.email,
    display_name: response.display_name,
  };
}

// Exchanges the refresh token for new session credentials.
export async function refreshSession(refreshToken: string): Promise<RefreshResponse> {
  const response = await postAuth<unknown>("/refresh", { refresh_token: refreshToken });

  if (!hasSessionTokens(response)) {
    throw new Error("The session renewal response was incomplete. Please sign in again.");
  }

  return {
    access_token: response.access_token,
    refresh_token: response.refresh_token,
    expires_in: response.expires_in,
  };
}

export function register(credentials: RegisterRequest) {
  return postAuth<RegisterResponse>("/register", credentials);
}

// Asks FastAPI to send a Firebase password reset.
export function requestPasswordReset(payload: PasswordResetRequest) {
  return postAuth<PasswordResetResponse>("/forgot-password", payload);
}

// Loads the profile for the signed-in session.
export async function getCurrentUser(accessToken: string): Promise<UserProfile> {
  const { user } = await requestAuth<{ user: UserProfile }>("/me", {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  return user;
}
