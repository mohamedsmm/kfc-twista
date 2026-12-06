"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { getToken, listAddresses, getProfile, STORE_ID } from "../../../lib/api";
import {
  cartList, cartAdd, cartSetQty, refreshCount, getCount, setCount, toast,
  storeDetails, distanceKm, checkoutSummary, placeOrder, orderList, orderDetails, orderTrack, orderCancel
} from "../../../lib/shop";

const T = {
  ar: {
    menu: "المنيو", cart: "السلة", orders: "طلباتي", account: "حسابي",
    cartTitle: "السلة", emptyTitle: "السلة فاضية", emptySub: "اختار من المنيو وابدأ طلبك.",
    loginTitle: "محتاج تسجيل دخول", loginSub: "ادخل برقم موبايلك عشان تقدر تضيف للسلة وتطلب.",
    login: "تسجيل الدخول", goMenu: "روح للمنيو", items: "أصناف",
    subtotal: "قيمة الأصناف", deliveryFee: "التوصيل", tax: "ضريبة", discount: "خصم",
    total: "الإجمالي", next: "متابعة الطلب", pay: "الدفع والتأكيد",
    added: "اتضاف للسلة", loginFirst: "سجل دخولك الأول عشان تضيف للسلة",
    checkoutTitle: "إتمام الطلب", address: "عنوان التوصيل", noAddr: "مفيش عناوين محفوظة.",
    addAddr: "أضف عنوان من حسابك", orderType: "طريقة الاستلام", delivery: "توصيل",
    pickup: "استلام من الفرع", payMethod: "طريقة الدفع", cash: "كاش عند الاستلام",
    wallet: "المحفظة", card: "بطاقة (فيزا / ماستركارد)", summary: "ملخص الطلب",
    calc: "بنجهز الحساب...", confirm: "تأكيد الطلب", confirmTitle: "متأكد من الطلب؟",
    confirmBody: "هيتم إنشاء أوردر حقيقي على حسابك بإجمالي", cancel: "رجوع",
    placing: "جاري إنشاء الطلب...",
    ordersTitle: "طلباتي", noOrders: "مفيش طلبات لسه.", order: "طلب",
    back: "رجوع", status: "الحالة", itemsList: "الأصناف", track: "تتبع", cancelOrder: "إلغاء الطلب",
    cancelAsk: "تلغي الطلب ده؟", yes: "أيوه، الغيه", no: "لا", addr: "العنوان", when: "التاريخ",
    install: "ثبّت التطبيق على شاشتك", installBtn: "تثبيت",
    installIos: "في سفاري: اضغط زر المشاركة تحت، وبعدين \"إضافة إلى الشاشة الرئيسية\".",
    later: "بعدين", note: "الأسعار بتتحسب من السيرفر قبل التأكيد.",
    walletBal: "رصيد المحفظة", notEnough: "الرصيد مش كافي — اختار كاش.",
    cardNote: "هيتفتح صفحة دفع آمنة بعد التأكيد.", savedNote: "وفّرت", savedNote2: "على التوصيل مع Twista Pro", installSub: "كنتاكي شرم الشيخ من غير ما تفتح المتصفح.",
    home: "البيت", office: "الشغل", other: "تاني", egp: "ج.م"
  },
  en: {
    menu: "Menu", cart: "Cart", orders: "Orders", account: "Account",
    cartTitle: "Cart", emptyTitle: "Your cart is empty", emptySub: "Pick something from the menu to start.",
    loginTitle: "Sign in first", loginSub: "Sign in with your mobile number to add items and order.",
    login: "Sign in", goMenu: "Go to the menu", items: "items",
    subtotal: "Items", deliveryFee: "Delivery", tax: "Tax", discount: "Discount",
    total: "Total", next: "Continue", pay: "Checkout",
    added: "Added to cart", loginFirst: "Sign in to add items to your cart",
    checkoutTitle: "Checkout", address: "Delivery address", noAddr: "No saved addresses.",
    addAddr: "Add an address in your account", orderType: "How to get it", delivery: "Delivery",
    pickup: "Pick up from the store", payMethod: "Payment", cash: "Cash on delivery",
    wallet: "Wallet", card: "Card (Visa / Mastercard)", summary: "Order summary",
    calc: "Working out the total...", confirm: "Place order", confirmTitle: "Place this order?",
    confirmBody: "This creates a real order on your account for", cancel: "Back",
    placing: "Placing your order...",
    ordersTitle: "My orders", noOrders: "No orders yet.", order: "Order",
    back: "Back", status: "Status", itemsList: "Items", track: "Tracking", cancelOrder: "Cancel order",
    cancelAsk: "Cancel this order?", yes: "Yes, cancel it", no: "No", addr: "Address", when: "Date",
    install: "Install the app on your phone", installBtn: "Install",
    installIos: "In Safari: tap the Share button below, then \"Add to Home Screen\".",
    later: "Later", note: "The final total is calculated by the server before you confirm.",
    walletBal: "Wallet balance", notEnough: "Not enough balance - pick cash.",
    cardNote: "A secure payment page opens after you confirm.", savedNote: "You saved", savedNote2: "on delivery with Twista Pro", installSub: "KFC Sharm El Sheikh, straight from your home screen.",
    home: "Home", office: "Office", other: "Other", egp: "EGP"
  }
};

const money = (n, l) =>
  new Intl.NumberFormat(l === "en" ? "en-EG" : "ar-EG", { maximumFractionDigits: 2 }).format(Number(n) || 0);

const STATUS = {
  pending: ["قيد المراجعة", "Pending"],
  confirmed: ["اتأكد", "Confirmed"],
  accepted: ["اتأكد", "Accepted"],
  processing: ["بيتحضر", "Being prepared"],
  handover: ["مع المندوب", "With the courier"],
  picked_up: ["المندوب في الطريق", "On the way"],
  delivered: ["اتسلم", "Delivered"],
  canceled: ["اتلغى", "Canceled"],
  cancelled: ["اتلغى", "Canceled"],
  failed: ["فشل", "Failed"],
  refunded: ["اترجع المبلغ", "Refunded"]
};
const statusLabel = (s, l) => {
  const k = String(s || "").toLowerCase();
  return STATUS[k] ? STATUS[k][l === "en" ? 1 : 0] : String(s || "");
};

function Icon({ name }) {
  const p = {
    menu: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
    cart: <><path d="M6 6h15l-1.5 9h-12z" /><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M6 6L5 3H2" /></>,
    orders: <><path d="M6 2h9l4 4v16H6z" /><path d="M9 12h7M9 16h5" /></>,
    account: <><circle cx="12" cy="8" r="3.6" /><path d="M4.5 21a7.5 7.5 0 0 1 15 0" /></>
  }[name];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p}</svg>
  );
}

export function TabBar({ lang }) {
  const path = usePathname() || "";
  const l = lang === "en" ? "en" : "ar";
  const t = T[l];
  const [n, setN] = useState(0);
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    const upd = () => setN(getCount());
    upd();
    const onToast = (e) => {
      setMsg(e.detail);
      window.setTimeout(() => setMsg(null), 2400);
    };
    window.addEventListener("kfc-cart", upd);
    window.addEventListener("storage", upd);
    window.addEventListener("kfc-toast", onToast);
    return () => {
      window.removeEventListener("kfc-cart", upd);
      window.removeEventListener("storage", upd);
      window.removeEventListener("kfc-toast", onToast);
    };
  }, [path]);
  const tabs = [
    { k: "menu", href: `/${l}`, icon: "menu", label: t.menu },
    { k: "cart", href: `/${l}/cart`, icon: "cart", label: t.cart },
    { k: "orders", href: `/${l}/orders`, icon: "orders", label: t.orders },
    { k: "account", href: `/${l}/account`, icon: "account", label: t.account }
  ];
  const on = (k) => (k === "menu" ? path === `/${l}` || path === `/${l}/` : path.indexOf(`/${l}/${k}`) === 0);
  return (
    <>
      {msg ? <div className={"sh-toast" + (msg.kind === "err" ? " err" : "")}>{msg.msg}</div> : null}
      <nav className="tabbar" aria-label={t.menu}>
        {tabs.map((x) => (
          <Link key={x.k} href={x.href} className={on(x.k) ? "on" : ""}>
            <Icon name={x.icon} />
            <span>{x.label}</span>
            {x.k === "cart" && n > 0 ? <b className="badge">{n > 99 ? "99+" : n}</b> : null}
          </Link>
        ))}
      </nav>
    </>
  );
}

export function Pwa({ lang }) {
  const l = lang === "en" ? "en" : "ar";
  const t = T[l];
  const [evt, setEvt] = useState(null);
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    let dismissed = 0;
    try { dismissed = Number(window.localStorage.getItem("kfc_a2hs") || 0) || 0; } catch (e) {}
    const fresh = Date.now() - dismissed > 1000 * 60 * 60 * 24 * 14;
    const onPrompt = (e) => {
      e.preventDefault();
      setEvt(e);
      if (fresh) setShow(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const standalone =
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true;
    const isIos = /iPad|iPhone|iPod/.test(window.navigator.userAgent);
    setIos(isIos);
    let id = null;
    if (isIos && !standalone && fresh) {
      id = window.setTimeout(() => setShow(true), 3000);
    }
    return () => {
      if (id) window.clearTimeout(id);
      window.removeEventListener("beforeinstallprompt", onPrompt);
    };
  }, []);

  const close = () => {
    setShow(false);
    try { window.localStorage.setItem("kfc_a2hs", String(Date.now())); } catch (e) {}
  };
  const install = async () => {
    if (!evt) { close(); return; }
    try { await evt.prompt(); } catch (e) {}
    close();
  };
  if (!show) return null;
  return (
    <div className="sh-sheet">
      <div className="sh-sheet-card">
        <b>{t.install}</b>
        <p>{ios ? t.installIos : t.installSub}</p>
        <div className="sh-sheet-row">
          {!ios ? <button className="sh-btn" onClick={install} type="button">{t.installBtn}</button> : null}
          <button className="sh-btn ghost" onClick={close} type="button">{t.later}</button>
        </div>
      </div>
    </div>
  );
}

export function AddButton({ itemId, price, lang }) {
  const l = lang === "en" ? "en" : "ar";
  const t = T[l];
  const router = useRouter();
  const [state, setState] = useState("idle");
  const add = async () => {
    if (!getToken()) {
      toast(t.loginFirst, "err");
      router.push(`/${l}/account`);
      return;
    }
    if (state !== "idle") return;
    setState("busy");
    try {
      await cartAdd({ item_id: itemId, price: price, qty: 1 }, l);
      await refreshCount(l);
      toast(t.added);
      setState("ok");
      window.setTimeout(() => setState("idle"), 900);
    } catch (e) {
      setState("idle");
      toast(e.message || "Error", "err");
    }
  };
  return (
    <button className={"add " + state} onClick={add} aria-label={t.added} type="button">
      {state === "busy" ? "…" : state === "ok" ? "✓" : "+"}
    </button>
  );
}

function NeedLogin({ lang }) {
  const l = lang === "en" ? "en" : "ar";
  const t = T[l];
  return (
    <div className="sh-empty">
      <b>{t.loginTitle}</b>
      <p>{t.loginSub}</p>
      <Link className="sh-btn" href={`/${l}/account`}>{t.login}</Link>
    </div>
  );
}

function Empty({ lang }) {
  const l = lang === "en" ? "en" : "ar";
  const t = T[l];
  return (
    <div className="sh-empty">
      <b>{t.emptyTitle}</b>
      <p>{t.emptySub}</p>
      <Link className="sh-btn" href={`/${l}`}>{t.goMenu}</Link>
    </div>
  );
}

const rowName = (r) => (r && ((r.item && r.item.name) || r.name)) || "";
const rowImg = (r) => (r && ((r.item && (r.item.image_full_url || r.item.image)) || r.image_full_url || r.image)) || "";
const rowPrice = (r) => Number((r && (r.price != null ? r.price : r.item && r.item.price)) || 0);
const rowQty = (r) => Number((r && r.quantity) || 1);

export function CartView() {
  const params = useParams();
  const l = params.lang === "en" ? "en" : "ar";
  const t = T[l];
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!getToken()) { setAuthed(false); setRows([]); setReady(true); return; }
    setAuthed(true);
    try {
      const list = await cartList(l);
      setRows(list);
      setCount(list.reduce((s, r) => s + rowQty(r), 0));
      setErr("");
    } catch (e) {
      setErr(e.message || "Error");
    }
    setReady(true);
  }, [l]);

  useEffect(() => { load(); }, [load]);

  const step = async (r, delta) => {
    if (busy) return;
    const next = rowQty(r) + delta;
    setBusy(true);
    try {
      await cartSetQty(r, next, l);
      await load();
    } catch (e) {
      toast(e.message || "Error", "err");
    }
    setBusy(false);
  };

  const subtotal = rows.reduce((s, r) => s + rowPrice(r) * rowQty(r), 0);
  const count = rows.reduce((s, r) => s + rowQty(r), 0);

  return (
    <main className="sh">
      <header className="sh-head">
        <Link href={`/${l}`} className="sh-back" aria-label={t.back}>←</Link>
        <b>{t.cartTitle}</b>
        {count ? <span className="sh-count">{count} {t.items}</span> : null}
      </header>

      {!ready ? <div className="sh-load">{t.calc}</div> : null}
      {ready && !authed ? <NeedLogin lang={l} /> : null}
      {ready && authed && err ? <div className="sh-err">{err}</div> : null}
      {ready && authed && !err && rows.length === 0 ? <Empty lang={l} /> : null}

      {rows.length > 0 ? (
        <>
          <div className="sh-rows">
            {rows.map((r) => (
              <div className="sh-row" key={r.id}>
                <div className="sh-ph">{rowImg(r) ? <img src={rowImg(r)} alt="" width="60" height="60" loading="lazy" /> : null}</div>
                <div className="sh-rowbody">
                  <b>{rowName(r)}</b>
                  <span className="sh-price">{money(rowPrice(r), l)} {t.egp}</span>
                </div>
                <div className="sh-qty">
                  <button onClick={() => step(r, -1)} disabled={busy} aria-label="minus" type="button">−</button>
                  <span>{rowQty(r)}</span>
                  <button onClick={() => step(r, 1)} disabled={busy} aria-label="plus" type="button">+</button>
                </div>
              </div>
            ))}
          </div>

          <div className="sh-sum">
            <div className="sh-sumrow"><span>{t.subtotal}</span><b>{money(subtotal, l)} {t.egp}</b></div>
            <div className="sh-note">{t.note}</div>
          </div>

          <div className="sh-cta">
            <Link className="sh-btn big" href={`/${l}/checkout`}>{t.next}</Link>
          </div>
        </>
      ) : null}
    </main>
  );
}

// Shape returned by /customer/order/checkout-summary (checked live):
// { tax:{total_price, tax_amount}, delivery:{delivery_charge, original_delivery_charge},
//   pro:{delivery_savings}, cashback, delivery_options, location_check }
// There is no grand total in the response, so it is items + delivery + tax
// using the server's own numbers. The delivery charge already carries any
// Twista Pro reduction, so savings are shown, never subtracted again.
function totalsOf(s) {
  if (!s) return null;
  const n = (v) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" && !isNaN(Number(v)) ? Number(v) : 0);
  const items = n(s.tax && s.tax.total_price);
  const delivery = n(s.delivery && s.delivery.delivery_charge);
  const tax = n(s.tax && s.tax.tax_amount);
  const savings = n(s.pro && s.pro.delivery_savings);
  return { items, delivery, tax, savings, total: items + delivery + tax };
}

export function CheckoutView() {
  const params = useParams();
  const l = params.lang === "en" ? "en" : "ar";
  const t = T[l];
  const router = useRouter();
  const [rows, setRows] = useState([]);
  const [addrs, setAddrs] = useState([]);
  const [store, setStore] = useState(null);
  const [profile, setProfile] = useState(null);
  const [addr, setAddr] = useState(null);
  const [type, setType] = useState("delivery");
  const [pay, setPay] = useState("cash_on_delivery");
  const [sum, setSum] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ask, setAsk] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    (async () => {
      if (!getToken()) { setReady(true); return; }
      setAuthed(true);
      try {
        const res = await Promise.all([
          cartList(l).catch(() => []),
          listAddresses(l).catch(() => []),
          storeDetails().catch(() => null),
          getProfile(l).catch(() => null)
        ]);
        setRows(res[0] || []);
        setAddrs(res[1] || []);
        setStore(res[2]);
        setProfile(res[3]);
        if (res[1] && res[1].length) setAddr(res[1][0]);
      } catch (e) {
        setErr(e.message || "Error");
      }
      setReady(true);
    })();
  }, [l]);

  const subtotal = rows.reduce((s, r) => s + rowPrice(r) * rowQty(r), 0);
  const addrId = addr && addr.id;

  useEffect(() => {
    if (!rows.length) return;
    if (type === "delivery" && !addr) return;
    let dead = false;
    (async () => {
      setBusy(true);
      setErr("");
      try {
        let dist = 0;
        if (type === "delivery" && store && addr) {
          dist = await distanceKm(
            { lat: store.latitude, lng: store.longitude },
            { lat: addr.latitude, lng: addr.longitude }
          );
        }
        const s = await checkoutSummary({
          order_type: type === "delivery" ? "delivery" : "take_away",
          guest_id: null,
          store_id: STORE_ID,
          order_amount: subtotal,
          distance: dist,
          latitude: addr ? addr.latitude : "",
          longitude: addr ? addr.longitude : "",
          delivery_type: "",
          schedule_at: "",
          coupon_code: ""
        }, l);
        if (!dead) setSum(s);
      } catch (e) {
        if (!dead) { setErr(e.message || "Error"); setSum(null); }
      }
      if (!dead) setBusy(false);
    })();
    return () => { dead = true; };
  }, [rows.length, addrId, type, l, subtotal]);

  const totals = totalsOf(sum);
  const grand = totals && totals.total != null ? totals.total : subtotal;
  const walletBal = Number((profile && profile.wallet_balance) || 0);

  const submit = async () => {
    setPlacing(true);
    try {
      let dist = 0;
      if (type === "delivery" && store && addr) {
        dist = await distanceKm(
          { lat: store.latitude, lng: store.longitude },
          { lat: addr.latitude, lng: addr.longitude }
        );
      }
      const body = {
        cart: JSON.stringify(rows.map((r) => ({
          add_on_ids: [], add_on_qtys: [], add_ons: [],
          item_id: r.item_id || (r.item && r.item.id),
          item_campaign_id: null,
          item_type: "AppModelsItem",
          price: rowPrice(r),
          quantity: rowQty(r),
          variant: [],
          variation: []
        }))),
        address: (addr && addr.address) || "",
        address_type: (addr && addr.address_type) || "",
        lat: addr ? addr.latitude : "",
        lng: addr ? addr.longitude : "",
        latitude: addr ? addr.latitude : "",
        longitude: addr ? addr.longitude : "",
        house: (addr && addr.house) || "",
        floor: (addr && addr.floor) || "",
        road: (addr && addr.road) || "",
        is_buy_now: 0,
        partial_payment: false,
        schedule_at: null,
        payment_method: pay,
        order_type: type === "delivery" ? "delivery" : "take_away",
        store_id: STORE_ID,
        coupon_code: "",
        coupon_discount_amount: 0,
        coupon_discount_title: "",
        discount_amount: 0,
        distance: dist,
        order_amount: totals && totals.items != null ? totals.items : subtotal,
        dm_tips: 0,
        cutlery: 0,
        unavailable_item_note: "",
        delivery_instruction: "",
        guest_id: "",
        contact_person_name: (addr && addr.contact_person_name) || (profile && (profile.f_name || profile.name)) || "",
        contact_person_number: (addr && addr.contact_person_number) || (profile && profile.phone) || "",
        contact_person_email: (addr && addr.contact_person_email) || (profile && profile.email) || "",
        extra_packaging_amount: 0,
        create_new_user: 0,
        is_guest: 0
      };
      const res = await placeOrder(body, l);
      const id = (res && (res.order_id || res.id)) || (res && res.order && res.order.id);
      setCount(0);
      if (id && pay === "digital_payment") {
        const cb = encodeURIComponent(window.location.origin + "/" + l + "/orders/" + id);
        window.location.href =
          "https://dashboard.twista.eg/payment-mobile?order_id=" + id +
          "&customer_id=" + ((profile && profile.id) || "") +
          "&payment_platform=web&payment_method=digital_payment&callback=" + cb;
        return;
      }
      if (id) router.push("/" + l + "/orders/" + id);
      else router.push("/" + l + "/orders");
    } catch (e) {
      setErr(e.message || "Error");
      setPlacing(false);
      setAsk(false);
    }
  };

  if (ready && !authed) return (<main className="sh"><NeedLogin lang={l} /></main>);
  if (ready && authed && rows.length === 0) return (<main className="sh"><Empty lang={l} /></main>);

  return (
    <main className="sh">
      <header className="sh-head">
        <Link href={`/${l}/cart`} className="sh-back" aria-label={t.back}>←</Link>
        <b>{t.checkoutTitle}</b>
      </header>

      <section className="sh-card">
        <h3>{t.orderType}</h3>
        <div className="sh-seg">
          <button className={type === "delivery" ? "on" : ""} onClick={() => setType("delivery")} type="button">{t.delivery}</button>
          <button className={type === "take_away" ? "on" : ""} onClick={() => setType("take_away")} type="button">{t.pickup}</button>
        </div>
      </section>

      {type === "delivery" ? (
        <section className="sh-card">
          <h3>{t.address}</h3>
          {addrs.length === 0 ? (
            <p className="sh-note">{t.noAddr} <Link href={`/${l}/account`}>{t.addAddr}</Link></p>
          ) : (
            <div className="sh-picks">
              {addrs.map((a) => (
                <label key={a.id} className={addr && addr.id === a.id ? "sh-pick on" : "sh-pick"}>
                  <input type="radio" name="addr" checked={!!addr && addr.id === a.id} onChange={() => setAddr(a)} />
                  <span>
                    <b>{a.address_type === "home" ? t.home : a.address_type === "office" ? t.office : t.other}</b>
                    {a.address}
                  </span>
                </label>
              ))}
              <Link className="sh-link" href={`/${l}/account`}>+ {t.addAddr}</Link>
            </div>
          )}
        </section>
      ) : null}

      <section className="sh-card">
        <h3>{t.payMethod}</h3>
        <div className="sh-picks">
          <label className={pay === "cash_on_delivery" ? "sh-pick on" : "sh-pick"}>
            <input type="radio" name="pay" checked={pay === "cash_on_delivery"} onChange={() => setPay("cash_on_delivery")} />
            <span><b>{t.cash}</b></span>
          </label>
          <label className={pay === "wallet" ? "sh-pick on" : "sh-pick"}>
            <input type="radio" name="pay" checked={pay === "wallet"} onChange={() => setPay("wallet")} />
            <span><b>{t.wallet}</b><small>{t.walletBal}: {money(walletBal, l)} {t.egp}</small></span>
          </label>
          <label className={pay === "digital_payment" ? "sh-pick on" : "sh-pick"}>
            <input type="radio" name="pay" checked={pay === "digital_payment"} onChange={() => setPay("digital_payment")} />
            <span><b>{t.card}</b><small>{t.cardNote}</small></span>
          </label>
        </div>
        {pay === "wallet" && walletBal < grand ? <p className="sh-err">{t.notEnough}</p> : null}
      </section>

      <section className="sh-card">
        <h3>{t.summary}</h3>
        <div className="sh-sumrow"><span>{t.subtotal}</span><b>{money(totals && totals.items ? totals.items : subtotal, l)}</b></div>
        {totals && totals.delivery != null ? <div className="sh-sumrow"><span>{t.deliveryFee}</span><b>{money(totals.delivery, l)}</b></div> : null}
        {totals && totals.tax ? <div className="sh-sumrow"><span>{t.tax}</span><b>{money(totals.tax, l)}</b></div> : null}
        <div className="sh-sumrow total"><span>{t.total}</span><b>{busy ? "…" : money(grand, l) + " " + t.egp}</b></div>
        {totals && totals.savings ? <div className="sh-note">{t.savedNote} {money(totals.savings, l)} {t.egp} {t.savedNote2}</div> : null}
        {err ? <p className="sh-err">{err}</p> : null}
      </section>

      <div className="sh-cta">
        <button
          className="sh-btn big"
          disabled={busy || !!err || placing || (pay === "wallet" && walletBal < grand)}
          onClick={() => setAsk(true)}
          type="button"
        >
          {placing ? t.placing : t.confirm}
        </button>
      </div>

      {ask ? (
        <div className="sh-sheet">
          <div className="sh-sheet-card">
            <b>{t.confirmTitle}</b>
            <p>{t.confirmBody} <b>{money(grand, l)} {t.egp}</b></p>
            <div className="sh-sheet-row">
              <button className="sh-btn" onClick={submit} disabled={placing} type="button">{placing ? t.placing : t.confirm}</button>
              <button className="sh-btn ghost" onClick={() => setAsk(false)} disabled={placing} type="button">{t.cancel}</button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

export function OrdersView() {
  const params = useParams();
  const l = params.lang === "en" ? "en" : "ar";
  const t = T[l];
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      if (!getToken()) { setReady(true); return; }
      setAuthed(true);
      try {
        setRows(await orderList(l));
      } catch (e) {
        setErr(e.message || "Error");
      }
      setReady(true);
    })();
  }, [l]);

  return (
    <main className="sh">
      <header className="sh-head">
        <Link href={`/${l}`} className="sh-back" aria-label={t.back}>←</Link>
        <b>{t.ordersTitle}</b>
      </header>
      {!ready ? <div className="sh-load">{t.calc}</div> : null}
      {ready && !authed ? <NeedLogin lang={l} /> : null}
      {ready && authed && err ? <div className="sh-err">{err}</div> : null}
      {ready && authed && !err && rows.length === 0 ? (
        <div className="sh-empty"><b>{t.noOrders}</b><Link className="sh-btn" href={`/${l}`}>{t.goMenu}</Link></div>
      ) : null}
      <div className="sh-rows">
        {rows.map((o) => (
          <Link className="sh-order" key={o.order_id} href={`/${l}/orders/${o.order_id}`}>
            <div className="sh-order-top">
              <b>{(o.store && o.store.name) || t.order + " #" + o.order_id}</b>
              <b>{money(o.order_amount, l)} {t.egp}</b>
            </div>
            <div className="sh-order-sub">
              <span>#{o.order_id} · {o.item_count || 0} {t.items}</span>
              <span>{o.created_at ? String(o.created_at).slice(0, 16) : ""}</span>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}

export function OrderDetailView() {
  const params = useParams();
  const l = params.lang === "en" ? "en" : "ar";
  const t = T[l];
  const seg = params.shop;
  const id = Array.isArray(seg) ? seg[1] : "";
  const [ready, setReady] = useState(false);
  const [order, setOrder] = useState(null);
  const [track, setTrack] = useState([]);
  const [err, setErr] = useState("");
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!getToken()) { setReady(true); return; }
    try {
      const d = await orderDetails(id, l);
      const tr = await orderTrack(id, l).catch(() => []);
      setOrder(d);
      setTrack(tr || []);
    } catch (e) {
      setErr(e.message || "Error");
    }
    setReady(true);
  }, [id, l]);

  useEffect(() => { load(); }, [load]);

  const cancel = async () => {
    setBusy(true);
    try {
      await orderCancel(id, l);
      setAsk(false);
      await load();
    } catch (e) {
      toast(e.message || "Error", "err");
    }
    setBusy(false);
  };

  const items = (order && (order.details || order.order_details)) || [];
  const st = String((order && order.order_status) || "").toLowerCase();
  const canCancel = order && ["pending", "confirmed", "accepted", "processing"].indexOf(st) >= 0;

  return (
    <main className="sh">
      <header className="sh-head">
        <Link href={`/${l}/orders`} className="sh-back" aria-label={t.back}>←</Link>
        <b>{t.order} #{id}</b>
      </header>
      {!ready ? <div className="sh-load">{t.calc}</div> : null}
      {err ? <div className="sh-err">{err}</div> : null}
      {order ? (
        <>
          <section className="sh-card">
            <div className="sh-sumrow"><span>{t.status}</span><b className={"sh-badge " + st}>{statusLabel(order.order_status, l)}</b></div>
            <div className="sh-sumrow"><span>{t.when}</span><b>{order.created_at ? String(order.created_at).slice(0, 16).replace("T", " ") : ""}</b></div>
            <div className="sh-sumrow total"><span>{t.total}</span><b>{money(order.order_amount, l)} {t.egp}</b></div>
          </section>

          {items.length ? (
            <section className="sh-card">
              <h3>{t.itemsList}</h3>
              {items.map((it, i) => (
                <div className="sh-sumrow" key={i}>
                  <span>{(it.item && it.item.name ? it.item.name : it.name)} × {it.quantity}</span>
                  <b>{money((Number(it.price) || 0) * (Number(it.quantity) || 1), l)}</b>
                </div>
              ))}
            </section>
          ) : null}

          {track.length ? (
            <section className="sh-card">
              <h3>{t.track}</h3>
              <div className="sh-timeline">
                {track.map((s, i) => (
                  <div className="sh-step" key={i}>
                    <span className="dot" />
                    <div>
                      <b>{statusLabel(s.order_status || s.status, l)}</b>
                      <small>{s.created_at ? String(s.created_at).slice(0, 16).replace("T", " ") : ""}</small>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {order.delivery_address ? (
            <section className="sh-card">
              <h3>{t.addr}</h3>
              <p className="sh-note">{typeof order.delivery_address === "string" ? order.delivery_address : order.delivery_address.address}</p>
            </section>
          ) : null}

          {canCancel ? (
            <div className="sh-cta">
              <button className="sh-btn ghost big" onClick={() => setAsk(true)} type="button">{t.cancelOrder}</button>
            </div>
          ) : null}

          {ask ? (
            <div className="sh-sheet">
              <div className="sh-sheet-card">
                <b>{t.cancelAsk}</b>
                <div className="sh-sheet-row">
                  <button className="sh-btn" onClick={cancel} disabled={busy} type="button">{t.yes}</button>
                  <button className="sh-btn ghost" onClick={() => setAsk(false)} disabled={busy} type="button">{t.no}</button>
                </div>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </main>
  );
}
