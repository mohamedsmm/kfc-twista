"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import "./account.css";
import {
  getToken, setToken, clearToken, normalizePhone, sendOtp, verifyOtp, signUp,
  getProfile, listAddresses, addAddress, deleteAddress
} from "../../../lib/api";

const T = {
  ar: {
    back: "← رجوع للمنيو", title: "حسابي", loginLead: "ادخل برقم موبايلك. هنبعتلك كود على SMS.",
    phone: "رقم الموبايل", phoneHint: "01xxxxxxxxx", send: "ابعت الكود", otp: "الكود اللي وصلك", verify: "تأكيد ودخول",
    changeNum: "غيّر الرقم", name: "اسمك", newUser: "رقمك جديد على Twista. اكتب اسمك لعمل الحساب.", create: "إنشاء حساب",
    badPhone: "اكتب رقم موبايل مصري صحيح (11 رقم).", wallet: "المحفظة", points: "النقاط", orders: "أوردرات",
    addresses: "عناويني", none: "مفيش عناوين محفوظة.", del: "حذف", add: "إضافة عنوان", addrType: "النوع",
    home: "البيت", office: "الشغل", other: "تاني", addrText: "العنوان بالتفصيل", contact: "اسم المستلم", contactPhone: "موبايل المستلم",
    useLoc: "استخدم موقعي الحالي", locOk: "تم تحديد الموقع", locFail: "مقدرتش أحدد موقعك. اسمح بالوصول للموقع.", save: "حفظ العنوان",
    needLoc: "حدد موقعك الأول.", logout: "تسجيل خروج", loading: "جاري التحميل...", sent: "اتبعت الكود على", confirmDel: "تحذف العنوان ده؟",
    zoneNote: "التوصيل متاح في شرم الشيخ بس."
  },
  en: {
    back: "← Back to menu", title: "My account", loginLead: "Sign in with your mobile number. We send a code by SMS.",
    phone: "Mobile number", phoneHint: "01xxxxxxxxx", send: "Send code", otp: "Code from the SMS", verify: "Confirm and sign in",
    changeNum: "Change number", name: "Your name", newUser: "This number is new on Twista. Enter your name to create the account.", create: "Create account",
    badPhone: "Enter a valid Egyptian mobile number (11 digits).", wallet: "Wallet", points: "Points", orders: "Orders",
    addresses: "My addresses", none: "No saved addresses.", del: "Delete", add: "Add address", addrType: "Type",
    home: "Home", office: "Office", other: "Other", addrText: "Full address", contact: "Recipient name", contactPhone: "Recipient mobile",
    useLoc: "Use my current location", locOk: "Location set", locFail: "Could not get your location. Allow location access.", save: "Save address",
    needLoc: "Set your location first.", logout: "Sign out", loading: "Loading...", sent: "Code sent to", confirmDel: "Delete this address?",
    zoneNote: "Delivery is available in Sharm El Sheikh only."
  }
};

export default function Account() {
  const { lang: l } = useParams();
  const lang = l === "en" ? "en" : "ar";
  const t = T[lang];
  const dir = lang === "ar" ? "rtl" : "ltr";

  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [step, setStep] = useState("phone"); // phone | otp | name
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");
  const [profile, setProfile] = useState(null);
  const [addrs, setAddrs] = useState([]);
  const [form, setForm] = useState({ type: "home", address: "", cname: "", cphone: "", lat: "", lng: "" });

  const wrap = async (fn) => {
    setBusy(true); setErr(""); setInfo("");
    try { await fn(); } catch (e) { setErr(e.message || "Error"); }
    setBusy(false);
  };

  const loadAccount = async () => {
    const [p, a] = await Promise.all([getProfile(lang), listAddresses(lang)]);
    setProfile(p); setAddrs(a);
    setForm((f) => ({ ...f, cname: f.cname || [p.f_name, p.l_name].filter(Boolean).join(" "), cphone: f.cphone || p.phone || "" }));
    setAuthed(true);
  };

  useEffect(() => {
    (async () => {
      if (getToken()) {
        try { await loadAccount(); } catch (e) { clearToken(); }
      }
      setReady(true);
    })();
  }, []);

  const doSend = () => wrap(async () => {
    const p = normalizePhone(phone);
    if (!p) throw new Error(t.badPhone);
    const r = await sendOtp(p, lang);
    if (r && r.is_personal_info === 0 && r.is_exist_user === false) { setStep("name"); return; }
    setStep("otp"); setInfo(`${t.sent} ${p}`);
  });

  const doCreate = () => wrap(async () => {
    const p = normalizePhone(phone);
    const rnd = crypto.getRandomValues(new Uint8Array(12));
    const pw = "Kt" + Array.from(rnd, (b) => b.toString(36)).join("") + "9!";
    await signUp(name.trim(), p, pw, lang);
    setStep("otp"); setInfo(`${t.sent} ${p}`);
  });

  const doVerify = () => wrap(async () => {
    const p = normalizePhone(phone);
    const r = await verifyOtp(p, otp.trim(), lang);
    if (!r || !r.token) throw new Error("No token");
    setToken(r.token);
    await loadAccount();
  });

  const doDelete = (id) => wrap(async () => {
    if (!window.confirm(t.confirmDel)) return;
    await deleteAddress(id, lang);
    setAddrs(await listAddresses(lang));
  });

  const locate = () => {
    setErr(""); setInfo("");
    if (!navigator.geolocation) { setErr(t.locFail); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => { setForm((f) => ({ ...f, lat: String(pos.coords.latitude), lng: String(pos.coords.longitude) })); setInfo(t.locOk); },
      () => setErr(t.locFail), { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const doAdd = () => wrap(async () => {
    if (!form.lat || !form.lng) throw new Error(t.needLoc);
    const cp = normalizePhone(form.cphone);
    if (!cp) throw new Error(t.badPhone);
    await addAddress({
      contact_person_name: form.cname.trim(), contact_person_number: cp, address_type: form.type,
      address: form.address.trim(), latitude: form.lat, longitude: form.lng
    }, lang);
    setForm((f) => ({ ...f, address: "", lat: "", lng: "" }));
    setAddrs(await listAddresses(lang));
  });

  const logout = () => { clearToken(); setAuthed(false); setProfile(null); setAddrs([]); setStep("phone"); setOtp(""); };

  if (!ready) return <main className="acc" dir={dir}><p className="lead">{t.loading}</p></main>;

  return (
    <main className="acc" dir={dir}>
      <a className="back" href={`/${lang}`}>{t.back}</a>
      <h1>{t.title}</h1>

      {!authed && (
        <section className="card">
          <p className="lead">{t.loginLead}</p>
          {step === "phone" && (
            <>
              <label>{t.phone}</label>
              <input type="tel" inputMode="tel" autoComplete="tel" placeholder={t.phoneHint} value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" />
              <button className="btn2" disabled={busy || !phone} onClick={doSend}>{t.send}</button>
            </>
          )}
          {step === "name" && (
            <>
              <p className="lead">{t.newUser}</p>
              <label>{t.name}</label>
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              <button className="btn2" disabled={busy || name.trim().length < 2} onClick={doCreate}>{t.create}</button>
            </>
          )}
          {step === "otp" && (
            <>
              <label>{t.otp}</label>
              <input inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(e) => setOtp(e.target.value)} dir="ltr" />
              <button className="btn2" disabled={busy || otp.trim().length < 4} onClick={doVerify}>{t.verify}</button>
              <button className="btn2 ghost" disabled={busy} onClick={() => { setStep("phone"); setOtp(""); setInfo(""); }}>{t.changeNum}</button>
            </>
          )}
          {info && <p className="ok">{info}</p>}
          {err && <p className="err">{err}</p>}
        </section>
      )}

      {authed && profile && (
        <>
          <section className="card">
            <b style={{ fontSize: 18 }}>{[profile.f_name, profile.l_name].filter(Boolean).join(" ")}</b>
            <div dir="ltr" style={{ color: "#6b6b6b", fontSize: 13, textAlign: lang === "ar" ? "right" : "left" }}>{profile.phone}</div>
            <div className="stats">
              <div className="stat"><b>{Number(profile.wallet_balance || 0).toFixed(2)}</b><span>{t.wallet} (E£)</span></div>
              <div className="stat"><b>{profile.loyalty_point || 0}</b><span>{t.points}</span></div>
              <div className="stat"><b>{profile.order_count || 0}</b><span>{t.orders}</span></div>
            </div>
            <button className="btn2 ghost" onClick={logout}>{t.logout}</button>
          </section>

          <section className="card">
            <b>{t.addresses}</b>
            {addrs.length === 0 && <p className="lead">{t.none}</p>}
            {addrs.map((a) => (
              <div className="addr" key={a.id}>
                <p>{a.address}<small>{a.address_type} · {a.contact_person_name}</small></p>
                <button disabled={busy} onClick={() => doDelete(a.id)}>{t.del}</button>
              </div>
            ))}
          </section>

          <section className="card">
            <b>{t.add}</b>
            <p className="lead">{t.zoneNote}</p>
            <label>{t.addrType}</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="home">{t.home}</option><option value="office">{t.office}</option><option value="other">{t.other}</option>
            </select>
            <label>{t.addrText}</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            <div className="row">
              <div><label>{t.contact}</label><input value={form.cname} onChange={(e) => setForm({ ...form, cname: e.target.value })} /></div>
              <div><label>{t.contactPhone}</label><input dir="ltr" value={form.cphone} onChange={(e) => setForm({ ...form, cphone: e.target.value })} /></div>
            </div>
            <button className="btn2 ghost" onClick={locate}>{t.useLoc}</button>
            <button className="btn2" disabled={busy || form.address.trim().length < 3 || !form.cname.trim()} onClick={doAdd}>{t.save}</button>
            {info && <p className="ok">{info}</p>}
            {err && <p className="err">{err}</p>}
          </section>
        </>
      )}
    </main>
  );
}
