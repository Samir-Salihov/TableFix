import { API_BASE_URL } from "@/lib/constants";
import type { ApiErrorBody, ApiResponse, AuthLoginData } from "@/types/user";

const retryWithRefreshedToken = async (
  token: string,
  makeRequest: (accessToken: string) => Promise<Response>,
): Promise<Response> => {
  const response = await makeRequest(token);
  if (response.status !== 401) {
    return response;
  }

  let refreshedToken: string | undefined;

  if (typeof window !== "undefined") {
    const sessionResponse = await fetch("/api/auth/session", {
      cache: "no-store",
    });
    if (sessionResponse.ok) {
      const session = (await sessionResponse.json()) as {
        accessToken?: string;
      };
      refreshedToken = session.accessToken;
    }
  }

  if (!refreshedToken) {
    const { getSession } = await import("next-auth/react");
    const session = await getSession();
    refreshedToken = session?.accessToken;
  }

  if (!refreshedToken || refreshedToken === token) {
    return response;
  }

  return makeRequest(refreshedToken);
};

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function parseError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as {
      detail?: string | ApiErrorBody;
    };

    if (typeof body.detail === "object" && body.detail !== null) {
      return new ApiError(
        body.detail.detail,
        body.detail.code,
        response.status,
      );
    }

    if (typeof body.detail === "string") {
      return new ApiError(body.detail, "UNKNOWN_ERROR", response.status);
    }
  } catch {
    // fall through
  }

  return new ApiError("Request failed", "UNKNOWN_ERROR", response.status);
}

export async function apiRegister<T>(body: {
  name: string;
  email: string;
  password: string;
}): Promise<T> {
  const response = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw await parseError(response);
  }

  const json = (await response.json()) as ApiResponse<T>;
  return json.data;
}

export async function apiLogin(body: {
  email: string;
  password: string;
}): Promise<AuthLoginData> {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw await parseError(response);
  }

  const json = (await response.json()) as ApiResponse<AuthLoginData>;
  return json.data;
}

export async function apiPost<T>(
  path: string,
  body: unknown,
  token?: string,
): Promise<T> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  const response = token
    ? await retryWithRefreshedToken(token, (accessToken) =>
        fetch(`${API_BASE_URL}${path}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify(body),
        }),
      )
    : await fetch(`${API_BASE_URL}${path}`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });

  if (!response.ok) {
    throw await parseError(response);
  }

  const json = (await response.json()) as ApiResponse<T>;
  return json.data;
}

const buildUrl = (path: string, params?: Record<string, string | undefined>) => {
  const url = new URL(`${API_BASE_URL}${path}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") {
        url.searchParams.set(key, value);
      }
    });
  }
  return url.toString();
};

export async function apiGet<T>(
  path: string,
  token?: string,
  params?: Record<string, string | undefined>,
): Promise<T> {
  const response = token
    ? await retryWithRefreshedToken(token, (accessToken) =>
        fetch(buildUrl(path, params), {
          method: "GET",
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      )
    : await fetch(buildUrl(path, params), { method: "GET" });

  if (!response.ok) {
    throw await parseError(response);
  }

  const json = (await response.json()) as ApiResponse<T>;
  return json.data;
}

export async function apiGetList<TData, TMeta>(
  path: string,
  token?: string,
  params?: Record<string, string | undefined>,
): Promise<{ data: TData; meta: TMeta }> {
  const response = token
    ? await retryWithRefreshedToken(token, (accessToken) =>
        fetch(buildUrl(path, params), {
          method: "GET",
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      )
    : await fetch(buildUrl(path, params), { method: "GET" });

  if (!response.ok) {
    throw await parseError(response);
  }

  return (await response.json()) as { data: TData; meta: TMeta };
}

export async function apiPut<T>(
  path: string,
  body: unknown,
  token?: string,
): Promise<T> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  const response = token
    ? await retryWithRefreshedToken(token, (accessToken) =>
        fetch(`${API_BASE_URL}${path}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify(body),
        }),
      )
    : await fetch(`${API_BASE_URL}${path}`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body),
      });

  if (!response.ok) {
    throw await parseError(response);
  }

  const json = (await response.json()) as ApiResponse<T>;
  return json.data;
}

export async function apiDelete(path: string, token?: string): Promise<void> {
  const response = token
    ? await retryWithRefreshedToken(token, (accessToken) =>
        fetch(`${API_BASE_URL}${path}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      )
    : await fetch(`${API_BASE_URL}${path}`, { method: "DELETE" });

  if (!response.ok) {
    throw await parseError(response);
  }
}

export async function apiPreviewUpload<T>(
  file: File,
  token?: string,
): Promise<T> {
  const formData = new FormData();
  formData.append("file", file);

  const response = token
    ? await retryWithRefreshedToken(token, (accessToken) =>
        fetch(`${API_BASE_URL}/api/v1/tasks/preview`, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
          body: formData,
        }),
      )
    : await fetch(`${API_BASE_URL}/api/v1/tasks/preview`, {
        method: "POST",
        body: formData,
      });

  if (!response.ok) {
    throw await parseError(response);
  }

  const json = (await response.json()) as ApiResponse<T>;
  return json.data;
}

export async function apiUpload<T>(
  path: string,
  file: File,
  token?: string,
  extraFields?: Record<string, string>,
): Promise<T> {
  const formData = new FormData();
  formData.append("file", file);

  if (extraFields) {
    Object.entries(extraFields).forEach(([key, value]) => {
      formData.append(key, value);
    });
  }

  const response = token
    ? await retryWithRefreshedToken(token, (accessToken) =>
        fetch(`${API_BASE_URL}${path}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
          body: formData,
        }),
      )
    : await fetch(`${API_BASE_URL}${path}`, {
        method: "POST",
        body: formData,
      });

  if (!response.ok) {
    throw await parseError(response);
  }

  const json = (await response.json()) as ApiResponse<T>;
  return json.data;
}

export async function apiDownload(
  path: string,
  token: string,
  filename: string,
): Promise<void> {
  const response = await retryWithRefreshedToken(token, (accessToken) =>
    fetch(`${API_BASE_URL}${path}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
  );

  if (!response.ok) {
    throw await parseError(response);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
