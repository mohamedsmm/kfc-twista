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

// Verified against the live API on 7 Dec 2026: model must be "Item",
// anything else answers "The selected model is invalid."
export function cartAdd({ item_id, price, qty = 1 }, lang = "ar") {
  return call("POST", `/customer/cart/add?store_id=${STORE_ID}`, {
    lang,
    body: {
      model: "Item",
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

export const rowItemId = (r) => (r && (r.item_id || (r.item && r.item.id))) || 0;
export const rowUnitPrice = (r) => Number((r && (r.price != null ? r.price : r.item && r.item.price)) || 0);

// /customer/cart/update answers "Variation is required" to every payload the
// add endpoint accepts, so a quantity change is a remove followed by a re-add.
export async function cartSetQty(row, quantity, lang = "ar") {
  await cartRemove(row.id, lang);
  if (Number(quantity) > 0) {
    await cartAdd({ item_id: rowItemId(row), price: rowUnitPrice(row), qty: Number(quantity) }, lang);
  }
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

// /customer/order is 404 on this build; the list lives at /customer/order/last.
export async function orderList(lang = "ar") {
  const c = await call("GET", "/customer/order/last", { lang });
  if (Array.isArray(c)) return c;
  return (c && (c.data || c.orders)) || [];
}

// Returns the order's item rows (an array).
export async function orderDetails(id, lang = "ar") {
  const c = await call("GET", `/customer/order/details?order_id=${id}`, { lang });
  if (Array.isArray(c)) return c;
  return (c && (c.details || c.data)) || [];
}

// Returns the order header plus the status timestamps.
export const orderTrack = (id, lang = "ar") =>
  call("GET", `/customer/order/track?order_id=${id}`, { lang });

export const orderCancel = (order_id, lang = "ar") =>
  call("POST", "/customer/order/cancel", { lang, body: { order_id } });

// Item page: the customer picked the item's real options, so the choice travels
// with the line. Same endpoint and body as cartAdd, plus the picked options.
export function cartAddWithOptions({ item_id, price, qty = 1, variation = [] }, lang = "ar") {
  return call("POST", `/customer/cart/add?store_id=${STORE_ID}`, {
    lang,
    body: {
      model: "Item",
      item_id,
      price,
      quantity: qty,
      add_on_ids: [],
      add_on_qtys: [],
      variant: [],
      variation
    }
  });
}
