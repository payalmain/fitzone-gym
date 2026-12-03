const TOKEN_KEY = "fitzone_access_token";
const USER_KEY = "fitzone_current_user";

export const api = {
  getToken() {
    return localStorage.getItem(TOKEN_KEY) || "";
  },

  setSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  updateStoredUser(user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  getStoredUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },

  async request(path, options = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };
    const token = this.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(path, { ...options, headers });
    let data = null;
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      data = await res.json();
    } else {
      data = { detail: await res.text() };
    }

    if (!res.ok) {
      let msg = "Request failed. Please try again.";
      if (data && typeof data.detail === "string") {
        msg = data.detail;
      } else if (data && Array.isArray(data.detail) && data.detail.length > 0) {
        msg = data.detail.map((d) => d.msg || d.loc?.join(".")).join(" · ");
      }
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  },

  get(path) {
    return this.request(path, { method: "GET" });
  },

  post(path, body) {
    return this.request(path, { method: "POST", body: JSON.stringify(body || {}) });
  },

  put(path, body) {
    return this.request(path, { method: "PUT", body: JSON.stringify(body || {}) });
  },

  patch(path, body) {
    return this.request(path, { method: "PATCH", body: JSON.stringify(body || {}) });
  },

  del(path) {
    return this.request(path, { method: "DELETE" });
  },
};
