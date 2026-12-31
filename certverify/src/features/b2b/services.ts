import type {
  B2BApiKeySummary,
  GenerateB2BApiKeyResponse,
  ListB2BApiKeysResponse,
  RotateB2BApiKeyResponse,
} from "@/types/b2b";

export class B2BApiError extends Error {
  // Keeps the status available for handling expired sessions.
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "B2BApiError";
  }
}

// Shares authentication and error handling across key requests.
async function requestB2BKeys(
  path: "/keys/generate" | `/keys?${string}` | `/keys/${string}`,
  accessToken: string,
  options: RequestInit,
): Promise<unknown> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  if (!apiUrl) throw new Error("NEXT_PUBLIC_API_URL is missing.");

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${accessToken}`);

  let response: Response;
  try {
    response = await fetch(`${apiUrl}/third_party/api/v1${path}`, {
      ...options,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new Error("Could not reach the API key service. Please try again.");
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = typeof body === "object" && body !== null && "detail" in body
      ? body.detail
      : undefined;
    throw new B2BApiError(
      typeof detail === "string" && detail.trim() ? detail : "API key request failed.",
      response.status,
    );
  }

  return body;
}

// Checks the metadata shared by all key responses.
function isKeyMetadata(value: unknown): value is Omit<B2BApiKeySummary, "created_at"> {
  return typeof value === "object" && value !== null &&
    "id" in value && typeof value.id === "string" &&
    "name" in value && typeof value.name === "string" &&
    "masked_key" in value && typeof value.masked_key === "string" &&
    "credits" in value && typeof value.credits === "number" &&
    "is_active" in value && typeof value.is_active === "boolean";
}

// Checks the fields shown in the paginated list.
function isKeySummary(value: unknown): value is B2BApiKeySummary {
  return isKeyMetadata(value) && "created_at" in value && typeof value.created_at === "string";
}

// Checks the secret shown once after creation or rotation.
function hasKeySecret(value: unknown): value is RotateB2BApiKeyResponse {
  return isKeyMetadata(value) &&
    "api_key" in value && typeof value.api_key === "string" && Boolean(value.api_key.trim()) &&
    "message" in value && typeof value.message === "string";
}

// Creates a named key and returns its one-time secret.
export async function generateApiKey(
  name: string,
  accessToken: string,
): Promise<GenerateB2BApiKeyResponse> {
  const body = await requestB2BKeys("/keys/generate", accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });

  if (!isKeySummary(body) || !hasKeySecret(body)) {
    throw new Error("The API key service returned an invalid creation response.");
  }

  return body;
}

// Returns the replacement secret for the existing key record.
export async function rotateApiKey(keyId: string, accessToken: string): Promise<RotateB2BApiKeyResponse> {
  const body = await requestB2BKeys(`/keys/${encodeURIComponent(keyId)}/rotate`, accessToken, { method: "POST" });
  if (!hasKeySecret(body)) {
    throw new Error("The API key service returned an invalid rotation response.");
  }
  return body;
}

// Deactivates the existing key and checks the backend confirmation.
export async function revokeApiKey(keyId: string, accessToken: string): Promise<void> {
  const body = await requestB2BKeys(`/keys/${encodeURIComponent(keyId)}`, accessToken, { method: "DELETE" });
  if (typeof body !== "object" || body === null || !("success" in body) || body.success !== true) {
    throw new Error("The API key service did not confirm revocation.");
  }
}

// Loads one page of masked keys for the signed-in user.
export async function listApiKeys(
  accessToken: string,
  page = 1,
  pageSize = 20,
): Promise<ListB2BApiKeysResponse> {
  const query = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
  const body = await requestB2BKeys(`/keys?${query}`, accessToken, { method: "GET" });

  if (typeof body !== "object" || body === null ||
    !("count" in body) || typeof body.count !== "number" ||
    !("page" in body) || typeof body.page !== "number" ||
    !("page_size" in body) || typeof body.page_size !== "number" ||
    !("api_keys" in body) || !Array.isArray(body.api_keys) || !body.api_keys.every(isKeySummary)) {
    throw new Error("The API key service returned an invalid key list.");
  }

  return {
    count: body.count,
    page: body.page,
    page_size: body.page_size,
    api_keys: body.api_keys,
  };
}
