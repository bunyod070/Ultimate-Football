// Thin API client. All game state lives on the server; the client only displays it.
function getCookie(name) {
  const m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : null;
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (method !== "GET") headers["X-CSRFToken"] = getCookie("csrftoken") || "";
  const res = await fetch("/api" + path, {
    method, headers, credentials: "same-origin",
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(extractError(data) || "Request failed");
    err.status = res.status;
    throw err;
  }
  return data;
}

function extractError(d) {
  if (!d) return "";
  if (d.detail) return d.detail;
  return Object.values(d).flat().join(" ");
}

export const ensureCsrf = () => api("/csrf/");
