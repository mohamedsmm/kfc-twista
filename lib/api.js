// Browser-side client for the Twista API (dashboard.twista.eg). CORS is open, so no proxy.
export const API = "https://dashboard.twista.eg/api/v1";
export const STORE_ID = 197;
const TOKEN_KEY = "kfc_token";

export const getToken = () => (typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY));
export const setToken = (t) => window.localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => window.localStorage.removeItem(TOKEN_KEY);

// Egyptian mobile: 01xxxxxxxxx -> +201xxxxxxxxx
export function normalizePhone(raw) {
  const d = String(raw || "").replace(/[^\d+]/g, "");
  if (/^\+20\d{10}$/.test(d)) return d;
  if (/^0020\d{10}$/.test(d)) return "+" + d.slice(2);
  if (/^20\d{10}$/.test(d)) return "+" + d;
  if (/^0\d{10}$/.test(d)) return "+20" + d.slice(1);
  return null;
}

async function call(method, path, { body, lang = "ar", auth = true } = {}) {
  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
    zoneid: "[2]",
    moduleId: "2",
    "X-localization": lang,
    "X-software-id": "33571750"
  };
  const t = getToken();
  if (auth && t) headers.authorization = `Bearer ${t}`;
  const res = await fetch(`${API}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let data = null;
  try { data = await res.json(); } catch (e) {}
  if (!res.ok) {
    const msg = (data && data.errors && data.errors[0] && data.errors[0].message) || (data && data.message) || `HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return data && data.content !== undefined && data.content !== null ? data.content : data;
}

export const sendOtp = (phone, lang) => call("POST", "/auth/login", { body: { login_type: "otp", phone }, lang, auth: false });
export const verifyOtp = (phone, otp, lang) =>
  call("POST", "/auth/verify-phone", { body: { otp, verification_type: "phone", login_type: "otp", phone }, lang, auth: false });
export const signUp = (name, phone, password, lang) =>
  call("POST", "/auth/sign-up", { body: { name, f_name: name, l_name: "", phone, password }, lang, auth: false });
export const getProfile = (lang) => call("GET", "/customer/info", { lang });
export const listAddresses = async (lang) => {
  const c = await call("GET", "/customer/address/list", { lang });
  return Array.isArray(c) ? c : (c && c.addresses) || [];
};
export const addAddress = (a, lang) => call("POST", "/customer/address/add", { body: a, lang });
export const deleteAddress = (id, lang) => call("DELETE", `/customer/address/delete?address_id=${id}`, { lang });
