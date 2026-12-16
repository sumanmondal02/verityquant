const TOKEN_KEY = "vq_token";
const USER_KEY = "vq_user";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getSavedUser = () => {
  try { return getToken() ? JSON.parse(localStorage.getItem(USER_KEY)) : null; }
  catch { return null; }
};
export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}
export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function api(path, { method = "GET", body } = {}) {
  const token = getToken();
  const res = await fetch("/api" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event("vq-logout"));
    throw new Error((data && data.error) || "Request failed (" + res.status + ")");
  }
  return data;
}