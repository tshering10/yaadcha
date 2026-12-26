type JsonObject = Record<string, unknown>;

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeApiPath(endpoint: string): string {
  const [path, query] = endpoint.split("?", 2);
  return `${path.replace(/\/+$/, "")}${query ? `?${query}` : ""}`;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function readResponse(response: Response): Promise<unknown> {
  const body = await response.text();
  if (!body) {
    return null;
  }

  try {
    return JSON.parse(body) as unknown;
  } catch {
    return body;
  }
}

function getErrorMessage(value: unknown, status: number): string {
  if (typeof value === "string" && value.trim()) {
    return value;
  }
  if (isJsonObject(value)) {
    if (typeof value.detail === "string") {
      return value.detail;
    }

    const messages = Object.entries(value).flatMap(([field, errors]) => {
      const details = Array.isArray(errors)
        ? errors.filter((item): item is string => typeof item === "string")
        : typeof errors === "string"
          ? [errors]
          : [];
      return details.map((detail) =>
        field === "non_field_errors" ? detail : `${field}: ${detail}`,
      );
    });
    if (messages.length) {
      return messages.join(" ");
    }
  }

  return `The request could not be completed (HTTP ${status}). Please try again.`;
}

async function request(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new Error(
      "Could not connect to YaadCha. Check your connection and try again.",
    );
  }
}

async function getCsrfToken(): Promise<string> {
  const response = await request("/api/auth/csrf", {
    cache: "no-store",
    credentials: "same-origin",
  });
  const body = await readResponse(response);

  if (
    !response.ok ||
    !isJsonObject(body) ||
    typeof body.csrfToken !== "string"
  ) {
    throw new ApiError(
      getErrorMessage(body, response.status) ||
        "Could not start a secure request. Refresh the page and try again.",
      response.status,
    );
  }

  return body.csrfToken;
}

export async function getApi<T>(endpoint: string): Promise<T> {
  const response = await request(normalizeApiPath(endpoint), {
    cache: "no-store",
    credentials: "same-origin",
  });
  const body = await readResponse(response);

  if (!response.ok) {
    throw new ApiError(getErrorMessage(body, response.status), response.status);
  }
  if (body === null) {
    throw new Error("YaadCha returned an empty response. Please try again.");
  }

  return body as T;
}

async function postApiResponse(
  endpoint: string,
  payload: JsonObject,
): Promise<unknown> {
  const csrfToken = await getCsrfToken();
  const apiPath = endpoint.replace(/\/+$/, "");
  const response = await request(apiPath, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRFToken": csrfToken,
    },
    body: JSON.stringify(payload),
  });
  const body = await readResponse(response);

  if (!response.ok) {
    throw new ApiError(getErrorMessage(body, response.status), response.status);
  }

  return body;
}

export async function postApi(
  endpoint: string,
  payload: JsonObject,
): Promise<JsonObject> {
  const body = await postApiResponse(endpoint, payload);
  if (!isJsonObject(body)) {
    throw new Error("YaadCha returned an unexpected response. Please try again.");
  }

  return body;
}

export async function postApiAction(
  endpoint: string,
  payload: JsonObject,
): Promise<void> {
  await postApiResponse(endpoint, payload);
}
