import { useAuthStore } from "@/features/auth/store";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Sends an authenticated request and turns FastAPI errors into ApiError.
export async function apiFetch<ResponseBody>(
  path: string,
  init: RequestInit = {},
): Promise<ResponseBody> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

  if (!apiUrl) {
    throw new Error("NEXT_PUBLIC_API_URL is missing.");
  }

  // Read at call time so a renewed token is always used.
  const accessToken = useAuthStore.getState().session?.accessToken;

  if (!accessToken) {
    throw new ApiError("Please sign in to continue.", 401);
  }

  let response: Response;

  try {
    response = await fetch(`${apiUrl}${path}`, {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${accessToken}` },
    });
  } catch {
    throw new ApiError("Could not reach the server. Check your connection and try again.", 0);
  }

  if (response.ok) {
    return response.json() as Promise<ResponseBody>;
  }

  const body: unknown = await response.json().catch(() => null);
  const detail = typeof body === "object" && body !== null && "detail" in body ? body.detail : undefined;
  const message =
    typeof detail === "string" && detail.trim() ? detail : "Something went wrong. Please try again.";

  throw new ApiError(message, response.status);
}