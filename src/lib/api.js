/**
 * Thin client for the StudyPair API.
 *
 * - Same-origin: the browser only ever calls /api/* (Vite proxy in dev, Vercel rewrite in production),
 *   so session cookies are first-party, HttpOnly and SameSite=Lax. No tokens live in JavaScript.
 * - Unsafe requests carry the CSRF token the server issued (double-submit with Django's cookie).
 * - Errors are normalised to ApiError { status, message, field }.
 */
const BASE = "/api";
const TIMEOUT_MS = 20000;

export class ApiError extends Error {
  constructor(status, message, field, errors) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.field = field; // lets forms attach the message to the right input
    this.errors = errors;
  }
}

function readCookie(name) {
  const hit = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`));
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : "";
}

let csrfReady = null;
function ensureCsrf(force = false) {
  if (!force && readCookie("csrftoken")) return Promise.resolve();
  if (!csrfReady || force) {
    csrfReady = fetch(`${BASE}/auth/csrf/`, { credentials: "same-origin" }).finally(() => {
      csrfReady = null;
    });
  }
  return csrfReady;
}

async function request(method, path, body, { retry = true } = {}) {
  const unsafe = method !== "GET" && method !== "HEAD";
  if (unsafe) await ensureCsrf();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      credentials: "same-origin",
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(unsafe ? { "X-CSRFToken": readCookie("csrftoken") } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    throw new ApiError(0, err.name === "AbortError" ? "The request timed out. Please try again." : "Can't reach StudyPair. Check your connection and try again.");
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 204) return null;
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON error page */
  }

  if (!res.ok) {
    // An expired CSRF token: fetch a fresh one and retry once.
    if (res.status === 403 && unsafe && retry && /csrf/i.test(JSON.stringify(data || ""))) {
      await ensureCsrf(true);
      return request(method, path, body, { retry: false });
    }
    if (res.status === 401 || (res.status === 403 && data && /credentials were not provided|not authenticated/i.test(data.detail || ""))) {
      window.dispatchEvent(new CustomEvent("studypair_unauthorized"));
    }
    const first = data?.errors ? Object.entries(data.errors)[0] : null;
    throw new ApiError(res.status, (first ? first[1][0] : data?.detail) || "Something went wrong. Please try again.", data?.field || (first ? first[0] : undefined), data?.errors);
  }
  return data;
}

export const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body ?? {}),
  patch: (path, body) => request("PATCH", path, body ?? {}),
  delete: (path) => request("DELETE", path),
};
