import type {
  AuthValidationIssue,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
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

async function postAuth<ResponseBody>(
  path: "/login" | "/register",
  credentials: LoginRequest | RegisterRequest,
): Promise<ResponseBody> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

  if (!apiUrl) {
    throw new Error("NEXT_PUBLIC_API_URL is missing.");
  }

  let response: Response;

  try {
    response = await fetch(`${apiUrl}/auth${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
  } catch {
    throw new Error("Could not reach the authentication service. Please try again.");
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

export function login(credentials: LoginRequest) {
  return postAuth<LoginResponse>("/login", credentials);
}

export function register(credentials: RegisterRequest) {
  return postAuth<RegisterResponse>("/register", credentials);
}
