// Cart, checkout and order helpers. Everything runs in the browser against
// dashboard.twista.eg (CORS is open, so no proxy and no token on the server).
import { API, STORE_ID, getToken } from "./api";

async function call(method, path, { body, lang = "ar" } = {}) {
  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
    zoneid: "[2]",
    moduleId: "2",
    "X-localization": lang,
    "X-software-id": "33571750"
  };
  const t = getToken();
  if (t) headers.authorization = `Bearer ${t}`;
  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  let data = null;
  try { data = await res.json(); } catch (e) {}
  if (!res.ok) {
    const first = data && data.errors && data.errors[0];
    const msg =
      (first && (first.message || first.code)) ||
      (data && data.message) ||
      `HTTP ${res.status}`;
    const err = new Error(String(msg));
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data && data.content !== undefined && data.content !== null ? data.content : data;
}

const rows = (c) => (Array.isArray(c) ? c : (c && (c.carts || c.data || c.orders)) || []);

// ---- cart -------------------------------------------------------------
export async function cartList(lang = "ar") {
  return rows(await call("GET", `/customer/cart/list?store_id=${STORE_ID}`, { lang }));
}

// model + item_id + price + quantity is the shape the Twista app sends.
export function cartAdd({ item_id, price, qty = 1 }, lang = "ar") {
  return call("POST", `/customer/cart/add?store_id=${STORE_ID}`, {
    lang,
    body: {
      model: "AppModelsItem",
      item_id,
      price,
      quantity: qty,
      add_on_ids: [],
      add_on_qtys: [],
      variant: [],
      variation: []
    }
  });
}

export function cartUpdate(cart_id, quantity, lang = "ar") {
  return call("POST", `/customer/cart/update?store_id=${STORE_ID}`, {
    lang,
    body: { cart_id, quantity, store_id: STORE_ID }
  });
}

export function cartRemove(cart_id, lang = "ar") {
  return call("DELETE", `/customer/cart/remove-item?cart_id=${cart_id}&store_id=${STORE_ID}`, { lang });
}

// ---- cart badge -------------------------------------------------------
const COUNT_KEY = "kfc_cart_count";
export function getCount() {
  try { return Number(window.localStorage.getItem(COUNT_KEY) || 0) || 0; } catch (e) { return 0; }
}
export function setCount(n) {
  try { window.localStorage.setItem(COUNT_KEY, String(n)); } catch (e) {}
  window.dispatchEvent(new Event("kfc-cart"));
}
export async function refreshCount(lang = "ar") {
  if (!getToken()) { setCount(0); return 0; }
  try {
    const list = await cartList(lang);
    const n = list.reduce((s, r) => s + (Number(r.quantity) || 0), 0);
    setCount(n);
    return n;
  } catch (e) {
    setCount(0);
    return 0;
  }
}
export function toast(msg, kind = "ok") {
  window.dispatchEvent(new CustomEvent("kfc-toast", { detail: { msg, kind } }));
}

// ---- store / distance -------------------------------------------------
export const storeDetails = () => call("GET", `/stores/details/${STORE_ID}`, { lang: "ar" });

export async function distanceKm(from, to) {
  const c = await call(
    "GET",
    `/config/distance-api?origin_lat=${from.lat}&origin_lng=${from.lng}&destination_lat=${to.lat}&destination_lng=${to.lng}&mode=WALK`
  );
  const m = Number(c && (c.distanceMeters || c.distance_meters)) || 0;
  return Math.round(m / 100) / 10; // km, 1 decimal
}

// ---- checkout / orders ------------------------------------------------
export const checkoutSummary = (body, lang = "ar") =>
  call("POST", "/customer/order/checkout-summary", { lang, body });

export const placeOrder = (body, lang = "ar") =>
  call("POST", "/customer/order/place", { lang, body });

export async function orderList(lang = "ar") {
  return rows(await call("GET", "/customer/order?limit=20&offset=1", { lang }));
}

export const orderDetails = (id, lang = "ar") =>
  call("GET", `/customer/order/details?order_id=${id}`, { lang });

export async function orderTrack(id, lang = "ar") {
  return rows(await call("GET", `/customer/order/track?order_id=${id}`, { lang }));
}

export const orderCancel = (order_id, lang = "ar") =>
  call("POST", "/customer/order/cancel", { lang, body: { order_id } });
