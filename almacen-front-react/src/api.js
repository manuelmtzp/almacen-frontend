const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV
    ? "/almacen/api"
    : "http://127.0.0.1:8085/almacen/api");
const authBaseUrl =
  import.meta.env.VITE_AUTH_BASE_URL ||
  (import.meta.env.DEV
    ? "/almacen/auth"
    : "http://127.0.0.1:8085/almacen/auth");

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const detail =
      typeof data === "object" && data
        ? data.message || data.detail || data.error
        : null;
    if (
      response.status === 401 &&
      (url.startsWith(`${apiBaseUrl}/`) || url === `${authBaseUrl}/logout`)
    ) {
      window.dispatchEvent(new Event("auth:expired"));
    }
    throw new ApiError(response.status, detail || `Error HTTP ${response.status}`);
  }

  return data;
}

export function get(path) {
  return request(`${apiBaseUrl}${path}`);
}

export function getCurrentUser() {
  return request(`${authBaseUrl}/me`);
}

async function csrfHeaders() {
  const csrf = await request(`${authBaseUrl}/csrf`);
  return { [csrf.headerName]: csrf.token };
}

async function write(path, method, payload) {
  return request(`${apiBaseUrl}${path}`, {
    method,
    headers: await csrfHeaders(),
    body: JSON.stringify(payload),
  });
}

export function create(path, payload) {
  return write(path, "POST", payload);
}

export function update(path, payload) {
  return write(path, "PUT", payload);
}

export async function remove(path) {
  return request(`${apiBaseUrl}${path}`, {
    method: "DELETE",
    headers: await csrfHeaders(),
  });
}

export async function signIn(username, password) {
  return request(`${authBaseUrl}/login`, {
    method: "POST",
    headers: await csrfHeaders(),
    body: JSON.stringify({ username, password }),
  });
}

export async function signOut() {
  return request(`${authBaseUrl}/logout`, {
    method: "POST",
    headers: await csrfHeaders(),
  });
}
