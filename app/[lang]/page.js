import { store, zones, categories, items } from "../../lib/catalog";

const SITE = "https://kfc.twista.eg";

const STORE_ID = 197;
const CAIRO = "Africa/Cairo";

// Real open/closed state, read from the same store record the Twista app reads.
// open, current_opening_time and schedules come from
// GET /api/v1/stores/details/197. If the call fails, no badge is rendered:
// better nothing than a claim we cannot check.
async function storeStatus() {
  try {
    const res = await fetch(`https://dashboard.twista.eg/api/v1/stores/details/${STORE_ID}`, {
      headers: {
        Accept: "application/json",
        zoneid: "[2]",
        moduleId: "2",
        "X-localization": "ar",
        "X-software-id": "33571750",
        latitude: "27.9158",
        longitude: "34.3300"
      },
      next: { revalidate: 300 }
    });
    if (!res.ok) return null;
    const body = await res.json();
    const s = body && body.content ? body.content : body;
    if (!s || typeof s.open === "undefined" || !Array.isArray(s.schedules)) return null;

    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: CAIRO, weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false
    }).formatToParts(new Date());
    const part = (type) => (parts.find((p) => p.type === type) || {}).value;
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(part("weekday"));
    const mins = (Number(part("hour")) % 24) * 60 + Number(part("minute"));

    const toMin = (t) => {
      const [h, m] = String(t || "0:0").split(":").map(Number);
      return (h || 0) * 60 + (m || 0);
    };
    const windowsFor = (d) =>
      s.schedules
        .filter((w) => Number(w.day) === d)
        .map((w) => ({ from: toMin(w.opening_time), to: toMin(w.closing_time) }))
        .sort((a, b) => a.from - b.from);

    const isOpen = s.open === 1 || s.open === true;
    const today = windowsFor(day);
    const current = today.find((w) => mins >= w.from && mins < w.to);

    if (isOpen) {
      let at = current ? current.to : null;
      // A window ending at midnight continues into the next day's 00:00 window,
      // so the real closing time is that window's end.
      if (at !== null && at >= 1439) {
        const midnight = windowsFor((day + 1) % 7).find((w) => w.from === 0);
        if (midnight) at = midnight.to;
      }
      return { open: true, at };
    }

    const next = today.find((w) => w.from > mins) || windowsFor((day + 1) % 7)[0];
    return { open: false, at: next ? next.from : null };
  } catch (e) {
    return null;
  }
}

function clockLabel(mins, lang) {
  const h24 = Math.floor(mins / 60);
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  const mm = String(mins % 60).padStart(2, "0");
  if (lang === "ar") return `${h}:${mm} ${h24 < 12 ? "ص" : "م"}`;
  return `${h}:${mm} ${h24 < 12 ? "AM" : "PM"}`;
}

const dict = {
  ar: {
    langHref: "/en",
    langLabel: "EN",
    nav: { menu: "المنيو", offers: "العروض", areas: "مناطق التوصيل", faq: "الأسئلة" },
    open: "مفتوح الآن",
    closed: "مقفول",
    closes: "يقفل",
    opens: "يفتح",
    fee: "توصيل 25 ج.م",
    h1a: "دجاج كنتاكي المقرمش،",
    h1b: "لحد باب فندقك",
    sub: "منيو كنتاكي شرم الشيخ كامل بالأسعار، متزامن لحظياً مع تطبيق Twista. اطلب من نعمة أو الهضبة أو سوهو أو نبق ووصلك في 22–32 دقيقة.",
    rating: "تقييم",
    itemsLabel: "صنف في المنيو",
    avgLabel: "متوسط التوصيل",
    cta: "اطلب من المنيو",
    call: "اتصل",
    cart: "السلة",
    cartEmpty: "السلة فاضية — اطلب من التطبيق",
    trust1: "كاش · فيزا · إنستاباي · ميزة",
    trust2: "تتبع المندوب لحظة بلحظة",
    trust3: "أسعار المنيو الرسمية",
    offersTitle: "عروض النهاردة",
    offersNote: "من Twista",
    off1tag: "أول أوردر على Twista",
    off1title: "خصم 10% على أول طلب",
    off1small: "الحد الأدنى 100 ج.م · استخدم الكود",
    off2tag: "Twista Pass",
    off2title: "اجمع نقاط مع كل أوردر",
    off2small: "واستبدلها بأوردرات مجانية من أي مطعم على Twista",
    off3tag: "توصيل ثابت",
    off3title: "25 ج.م لأي منطقة في شرم",
    off3small: "نعمة 22د · الهضبة 24د · سوهو 26د · نبق 32د · السوق القديم 28د",
    deliveryTitle: "التوصيل والمناطق",
    deliveryFee: "25 ج.م · لكل منطقة",
    phoneLabel: "اطلب بالتليفون",
    payLabel: "طرق الدفع",
    payValue: "كاش · فيزا / ماستركارد · إنستاباي · ميزة",
    hotlineLabel: "الخط الساخن",
    menuTitle: "المنيو",
    menuNote: "الأسعار بالجنيه المصري · الطلب من تطبيق Twista",
    faqTitle: "أسئلة عن التوصيل",
    faq: [
      ["إزاي أطلب من كنتاكي شرم الشيخ؟", "الطلب من خلال تطبيق Twista: تختار الأصناف، تدفع كاش أو فيزا أو إنستاباي أو ميزة، والمندوب يوصل الأوردر لحد باب الفندق أو البيت."],
      ["كام رسوم التوصيل؟", "٢٥ جنيه لكل مناطق شرم الشيخ الخمسة، ومفيش رسوم زيادة على مسافة أطول."],
      ["بتوصلوا لفين؟", "خليج نعمة، الهضبة (إل ميركاتو)، سوهو سكوير وخليج القرش، السوق القديم، وخليج نبق — من ٢٢ لـ ٣٢ دقيقة حسب المنطقة."],
      ["الأسعار محدثة؟", "الأسعار متزامنة لحظياً مع تطبيق Twista، ونفس أسعار منيو كنتاكي من غير أي زيادة."]
    ],
    footTitle: "كنتاكي شرم الشيخ",
    footNote: "موقع المنيو والتوصيل من Twista — منصة التوصيل في شرم الشيخ ودهب.",
    footLink: "كل مطاعم شرم الشيخ",
    orderBar: "اطلب عبر تطبيق Twista",
    orderBarSub: "التوصيل 25 ج.م · 22–32 دقيقة"
  },
  en: {
    langHref: "/ar",
    langLabel: "عربي",
    nav: { menu: "Menu", offers: "Offers", areas: "Delivery areas", faq: "FAQ" },
    open: "Open now",
    closed: "Closed",
    closes: "closes",
    opens: "opens",
    fee: "Delivery 25 EGP",
    h1a: "Crispy KFC chicken,",
    h1b: "to your hotel door",
    sub: "The full KFC Sharm El Sheikh menu with live prices, synced with the Twista app. Order in Naama Bay, Hadaba, Soho, the Old Market or Nabq Bay in 22–32 minutes.",
    rating: "rating",
    itemsLabel: "items on the menu",
    avgLabel: "average delivery",
    cta: "Browse the menu",
    call: "Call",
    cart: "Cart",
    cartEmpty: "Cart is empty — order in the app",
    trust1: "Cash · Visa · InstaPay · Meeza",
    trust2: "Live courier tracking",
    trust3: "Official menu prices",
    offersTitle: "Today's offers",
    offersNote: "From Twista",
    off1tag: "First order on Twista",
    off1title: "10% off your first order",
    off1small: "Minimum 100 EGP · use the code",
    off2tag: "Twista Pass",
    off2title: "Earn points on every order",
    off2small: "Redeem them for free orders from any Twista restaurant",
    off3tag: "Flat delivery",
    off3title: "25 EGP to any area in Sharm",
    off3small: "Naama 22m · Hadaba 24m · Soho 26m · Nabq 32m · Old Market 28m",
    deliveryTitle: "Delivery and areas",
    deliveryFee: "25 EGP · every area",
    phoneLabel: "Order by phone",
    payLabel: "Payment",
    payValue: "Cash · Visa / Mastercard · InstaPay · Meeza",
    hotlineLabel: "Hotline",
    menuTitle: "Menu",
    menuNote: "Prices in Egyptian pounds · ordering happens in the Twista app",
    faqTitle: "Delivery questions",
    faq: [
      ["How do I order KFC in Sharm El Sheikh?", "Order through the Twista app: pick your items, pay by cash, Visa, InstaPay or Meeza, and the courier brings it to your hotel gate or home."],
      ["What is the delivery fee?", "25 EGP to all five Sharm El Sheikh areas, with no extra charge for longer distances."],
      ["Where do you deliver?", "Naama Bay, Hadaba and Il Mercato, Soho Square and Sharks Bay, the Old Market, and Nabq Bay — in 22 to 32 minutes depending on the area."],
      ["Are the prices up to date?", "Prices are synced live with the Twista app and match the official KFC menu with no markup."]
    ],
    footTitle: "KFC Sharm El Sheikh",
    footNote: "Menu and delivery site by Twista, the delivery platform for Sharm El Sheikh and Dahab.",
    footLink: "All Sharm El Sheikh restaurants",
    orderBar: "Order in the Twista app",
    orderBarSub: "25 EGP delivery · 22–32 min"
  }
};

const small = (u) => u.replace("w=3840", "w=400");
const big = (u) => u.replace("w=3840", "w=1200");

export function generateStaticParams() {
  return [{ lang: "ar" }, { lang: "en" }];
}

function schema(lang, t) {
  const base = `${SITE}/${lang}`;
  const name = lang === "ar" ? store.nameAr : store.nameEn;
  const restaurant = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": `${base}#restaurant`,
    name,
    alternateName: lang === "ar" ? store.nameEn : store.nameAr,
    url: base,
    image: [store.cover],
    logo: store.logo,
    telephone: store.phone,
    servesCuisine: lang === "ar" ? ["دجاج مقرمش", "وجبات سريعة"] : ["Fried Chicken", "Fast Food"],
    priceRange: "55–1050 EGP",
    currenciesAccepted: "EGP",
    paymentAccepted: lang === "ar" ? "كاش، فيزا، ماستركارد، إنستاباي، ميزة" : "Cash, Visa, Mastercard, InstaPay, Meeza",
    address: {
      "@type": "PostalAddress",
      streetAddress: lang === "ar" ? store.addressAr : store.addressEn,
      addressLocality: lang === "ar" ? "شرم الشيخ" : "Sharm El Sheikh",
      addressRegion: "South Sinai",
      addressCountry: "EG"
    },
    areaServed: zones.map((z) => ({ "@type": "Place", name: lang === "ar" ? z.ar : z.en })),
    hasMenu: {
      "@type": "Menu",
      name: lang === "ar" ? "منيو كنتاكي" : "KFC menu",
      hasMenuSection: categories.map((c) => ({
        "@type": "MenuSection",
        name: lang === "ar" ? c.ar : c.en,
        numberOfItems: c.count,
        hasMenuItem: items
          .filter((i) => i.cat === c.slug)
          .map((i) => ({
            "@type": "MenuItem",
            name: lang === "ar" ? i.nameAr : i.nameEn,
            image: i.img,
            offers: { "@type": "Offer", price: i.price, priceCurrency: "EGP" }
          }))
      }))
    }
  };
  const list = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: lang === "ar" ? "منيو كنتاكي شرم الشيخ بالأسعار" : "KFC Sharm El Sheikh menu with prices",
    numberOfItems: items.length,
    itemListElement: items.map((i, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: lang === "ar" ? i.nameAr : i.nameEn,
      url: `${base}#item-${i.id}`
    }))
  };
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Twista", item: "https://www.twista.eg/" },
      { "@type": "ListItem", position: 2, name: lang === "ar" ? "مطاعم شرم الشيخ" : "Sharm El Sheikh restaurants", item: "https://www.twista.eg/restaurants" },
      { "@type": "ListItem", position: 3, name, item: base }
    ]
  };
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: t.faq.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a }
    }))
  };
  return [restaurant, list, crumbs, faq];
}

export default async function Page({ params }) {
  const { lang } = await params;
  const t = dict[lang] || dict.ar;
  const name = lang === "ar" ? store.nameAr : store.nameEn;
  const storePage = lang === "ar" ? store.storePageAr : store.storePageEn;
  const status = await storeStatus();

  return (
    <main>
      {schema(lang, t).map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}

      <header className="top">
        <div className="wrap">
          <a className="brand" href={`/${lang}`}>
            <span className="mark"><img src={store.logo} alt={name} width="36" height="36" /></span>
            <span>
              <b>{name}</b>
              <span>{lang === "ar" ? store.areaAr : store.areaEn} · {store.itemCount} {t.itemsLabel}</span>
            </span>
          </a>
          <span className="spacer" />
          <a className="lang" href={t.langHref}>{t.langLabel}</a>
          <a className="cartbtn" href={store.appUrl} title={t.cartEmpty}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 6h15l-1.5 9h-12z" /><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M6 6L5 3H2" /></svg>
            {t.cart}
          </a>
        </div>
      </header>

      <section className="hero">
        <div className="wrap hero-inner">
          <div>
            <div className="pills">
              {status ? (
                <span className={status.open ? "pill open" : "pill closed"}>
                  <span className="dot" />
                  {status.open ? t.open : t.closed}
                  {status.at !== null && status.at !== undefined
                    ? ` \u00b7 ${status.open ? t.closes : t.opens} ${clockLabel(status.at, lang)}`
                    : ""}
                </span>
              ) : null}
              <span className="pill">{t.fee}</span>
            </div>
            <h1>{t.h1a}<br /><em>{t.h1b}</em></h1>
            <p className="sub">{t.sub}</p>
            <div className="meta">
              <span><span className="star">★</span> <b>3.1</b> (5 {t.rating})</span>
              <span className="sep" />
              <span><b>{store.itemCount}</b> {t.itemsLabel}</span>
              <span className="sep" />
              <span><b>38</b> {lang === "ar" ? "دقيقة" : "min"} {t.avgLabel}</span>
            </div>
            <div className="cta">
              <a className="btn primary" href="#menu">
                {t.cta}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M19 12H5" /><path d="M11 6l-6 6 6 6" /></svg>
              </a>
              <a className="btn ghost" href={`tel:${store.phone}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>
                {t.call}
              </a>
            </div>
            <div className="trust">
              <span>{t.trust1}</span><span className="sep" /><span>{t.trust2}</span><span className="sep" /><span>{t.trust3}</span>
            </div>
          </div>
          <div className="visual">
            <img src={big(items[2].img)} alt={lang === "ar" ? items[2].nameAr : items[2].nameEn} width="600" height="450" />
            <span className="tag">WELCOME −10%</span>
          </div>
        </div>
      </section>

      <section className="sec" id="offers">
        <div className="wrap">
          <div className="sec-head"><h2>{t.offersTitle}</h2><span>{t.offersNote}</span></div>
          <div className="offers">
            <div className="offer dark">
              <div className="tag">{t.off1tag}</div>
              <b>{t.off1title}</b>
              <div className="small">{t.off1small}</div>
              <span className="code">{store.promoCode}</span>
            </div>
            <div className="offer orange">
              <div className="tag">{t.off2tag}</div>
              <b>{t.off2title}</b>
              <div className="small">{t.off2small}</div>
            </div>
            <div className="offer cream">
              <div className="tag">{t.off3tag}</div>
              <b>{t.off3title}</b>
              <div className="small">{t.off3small}</div>
            </div>
          </div>
        </div>
      </section>

      <section className="sec" id="areas">
        <div className="wrap">
          <div className="dcard">
            <div className="r1"><b>{t.deliveryTitle}</b><span className="pill">{t.deliveryFee}</span></div>
            <div className="zones">
              {zones.map((z) => (
                <span className="zone" key={z.en}>{lang === "ar" ? z.ar : z.en} <span className="t">{z.mins}{lang === "ar" ? "د" : "m"}</span></span>
              ))}
            </div>
            <div className="dgrid">
              <div className="drow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>
                <div><b>{t.phoneLabel}</b><a href={`tel:${store.phone}`} className="num">{store.phoneDisplay}</a></div>
              </div>
              <div className="drow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></svg>
                <div><b>{t.payLabel}</b>{t.payValue}</div>
              </div>
              <div className="drow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9" /><path d="M3 4v5h5" /></svg>
                <div><b>{t.hotlineLabel}</b><span className="num">{store.hotline}</span></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <nav className="cats" aria-label={t.menuTitle}>
        <div className="wrap"><div className="scroll">
          {categories.map((c) => (
            <a className="cat" key={c.slug} href={`#${c.slug}`}>{lang === "ar" ? c.ar : c.en} <span className="n">{c.count}</span></a>
          ))}
        </div></div>
      </nav>

      <section id="menu">
        <div className="wrap">
          <div className="sec-head" style={{ marginTop: 16 }}>
            <h2>{t.menuTitle}</h2><span>{t.menuNote}</span>
          </div>
          {categories.map((c) => (
            <section className="msec" id={c.slug} key={c.slug}>
              <h2>{lang === "ar" ? c.ar : c.en} <span>{c.count}</span></h2>
              <div className="items">
                {items.filter((i) => i.cat === c.slug).map((i) => (
                  <article className="item" id={`item-${i.id}`} key={i.id}>
                    <div className="ph"><img src={small(i.img)} alt={lang === "ar" ? i.nameAr : i.nameEn} width="140" height="140" loading="lazy" /></div>
                    <div className="body">
                      <h3 className="nm">{lang === "ar" ? i.nameAr : i.nameEn}</h3>
                      <div className="row">
                        <div className="pr">{i.price} <span>{lang === "ar" ? "ج.م" : "EGP"}</span></div>
                        <a className="add" href={storePage} aria-label={`${lang === "ar" ? i.nameAr : i.nameEn}`}>+</a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      </section>

      <section className="faq" id="faq">
        <div className="wrap">
          <div className="sec-head"><h2>{t.faqTitle}</h2></div>
          {t.faq.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>

      <div className="pad-bottom" />

      <footer className="foot">
        <div className="wrap">
          <b>{t.footTitle}</b>
          <p>{lang === "ar" ? store.addressAr : store.addressEn}</p>
          <p>{t.footNote}</p>
          <div className="row">
            <a href={storePage}>{t.footLink}</a>
            <a href={`tel:${store.phone}`} className="num">{store.phoneDisplay}</a>
            <a href={`mailto:info@twista.eg`}>info@twista.eg</a>
          </div>
        </div>
      </footer>

      <div className="orderbar">
        <a href={store.appUrl}>
          <span className="l">{t.orderBar}<small>{t.orderBarSub}</small></span>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M19 12H5" /><path d="M11 6l-6 6 6 6" /></svg>
        </a>
      </div>
    </main>
  );
                }
    deliveryFee: "25 ج.م · لكل منطقة",
    phoneLabel: "اطلب بالتليفون",
    payLabel: "طرق الدفع",
    payValue: "كاش · فيزا / ماستركارد · إنستاباي · ميزة",
    hotlineLabel: "الخط الساخن",
    menuTitle: "المنيو",
    menuNote: "الأسعار بالجنيه المصري · الطلب من تطبيق Twista",
    faqTitle: "أسئلة عن التوصيل",
    faq: [
      ["إزاي أطلب من كنتاكي شرم الشيخ؟", "الطلب من خلال تطبيق Twista: تختار الأصناف، تدفع كاش أو فيزا أو إنستاباي أو ميزة، والمندوب يوصل الأوردر لحد باب الفندق أو البيت."],
      ["كام رسوم التوصيل؟", "٢٥ جنيه لكل مناطق شرم الشيخ الخمسة، ومفيش رسوم زيادة على مسافة أطول."],
      ["بتوصلوا لفين؟", "خليج نعمة، الهضبة (إل ميركاتو)، سوهو سكوير وخليج القرش، السوق القديم، وخليج نبق — من ٢٢ لـ ٣٢ دقيقة حسب المنطقة."],
      ["الأسعار محدثة؟", "الأسعار متزامنة لحظياً مع تطبيق Twista، ونفس أسعار منيو كنتاكي من غير أي زيادة."]
    ],
    footTitle: "كنتاكي شرم الشيخ",
    footNote: "موقع المنيو والتوصيل من Twista — منصة التوصيل في شرم الشيخ ودهب.",
    footLink: "كل مطاعم شرم الشيخ",
    orderBar: "اطلب عبر تطبيق Twista",
    orderBarSub: "التوصيل 25 ج.م · 22–32 دقيقة"
  },
  en: {
    langHref: "/ar",
    langLabel: "عربي",
    nav: { menu: "Menu", offers: "Offers", areas: "Delivery areas", faq: "FAQ" },
    open: "Open now",
    fee: "Delivery 25 EGP",
    h1a: "Crispy KFC chicken,",
    h1b: "to your hotel door",
    sub: "The full KFC Sharm El Sheikh menu with live prices, synced with the Twista app. Order in Naama Bay, Hadaba, Soho, the Old Market or Nabq Bay in 22–32 minutes.",
    rating: "rating",
    itemsLabel: "items on the menu",
    avgLabel: "average delivery",
    cta: "Browse the menu",
    call: "Call",
    cart: "Cart",
    cartEmpty: "Cart is empty — order in the app",
    trust1: "Cash · Visa · InstaPay · Meeza",
    trust2: "Live courier tracking",
    trust3: "Official menu prices",
    offersTitle: "Today's offers",
    offersNote: "From Twista",
    off1tag: "First order on Twista",
    off1title: "10% off your first order",
    off1small: "Minimum 100 EGP · use the code",
    off2tag: "Twista Pass",
    off2title: "Earn points on every order",
    off2small: "Redeem them for free orders from any Twista restaurant",
    off3tag: "Flat delivery",
    off3title: "25 EGP to any area in Sharm",
    off3small: "Naama 22m · Hadaba 24m · Soho 26m · Nabq 32m · Old Market 28m",
    deliveryTitle: "Delivery and areas",
    deliveryFee: "25 EGP · every area",
    phoneLabel: "Order by phone",
    payLabel: "Payment",
    payValue: "Cash · Visa / Mastercard · InstaPay · Meeza",
    hotlineLabel: "Hotline",
    menuTitle: "Menu",
    menuNote: "Prices in Egyptian pounds · ordering happens in the Twista app",
    faqTitle: "Delivery questions",
    faq: [
      ["How do I order KFC in Sharm El Sheikh?", "Order through the Twista app: pick your items, pay by cash, Visa, InstaPay or Meeza, and the courier brings it to your hotel gate or home."],
      ["What is the delivery fee?", "25 EGP to all five Sharm El Sheikh areas, with no extra charge for longer distances."],
      ["Where do you deliver?", "Naama Bay, Hadaba and Il Mercato, Soho Square and Sharks Bay, the Old Market, and Nabq Bay — in 22 to 32 minutes depending on the area."],
      ["Are the prices up to date?", "Prices are synced live with the Twista app and match the official KFC menu with no markup."]
    ],
    footTitle: "KFC Sharm El Sheikh",
    footNote: "Menu and delivery site by Twista, the delivery platform for Sharm El Sheikh and Dahab.",
    footLink: "All Sharm El Sheikh restaurants",
    orderBar: "Order in the Twista app",
    orderBarSub: "25 EGP delivery · 22–32 min"
  }
};

const small = (u) => u.replace("w=3840", "w=400");
const big = (u) => u.replace("w=3840", "w=1200");

export function generateStaticParams() {
  return [{ lang: "ar" }, { lang: "en" }];
}

function schema(lang, t) {
  const base = `${SITE}/${lang}`;
  const name = lang === "ar" ? store.nameAr : store.nameEn;
  const restaurant = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": `${base}#restaurant`,
    name,
    alternateName: lang === "ar" ? store.nameEn : store.nameAr,
    url: base,
    image: [store.cover],
    logo: store.logo,
    telephone: store.phone,
    servesCuisine: lang === "ar" ? ["دجاج مقرمش", "وجبات سريعة"] : ["Fried Chicken", "Fast Food"],
    priceRange: "55–1050 EGP",
    currenciesAccepted: "EGP",
    paymentAccepted: lang === "ar" ? "كاش، فيزا، ماستركارد، إنستاباي، ميزة" : "Cash, Visa, Mastercard, InstaPay, Meeza",
    address: {
      "@type": "PostalAddress",
      streetAddress: lang === "ar" ? store.addressAr : store.addressEn,
      addressLocality: lang === "ar" ? "شرم الشيخ" : "Sharm El Sheikh",
      addressRegion: "South Sinai",
      addressCountry: "EG"
    },
    areaServed: zones.map((z) => ({ "@type": "Place", name: lang === "ar" ? z.ar : z.en })),
    hasMenu: {
      "@type": "Menu",
      name: lang === "ar" ? "منيو كنتاكي" : "KFC menu",
      hasMenuSection: categories.map((c) => ({
        "@type": "MenuSection",
        name: lang === "ar" ? c.ar : c.en,
        numberOfItems: c.count,
        hasMenuItem: items
          .filter((i) => i.cat === c.slug)
          .map((i) => ({
            "@type": "MenuItem",
            name: lang === "ar" ? i.nameAr : i.nameEn,
            image: i.img,
            offers: { "@type": "Offer", price: i.price, priceCurrency: "EGP" }
          }))
      }))
    }
  };
  const list = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: lang === "ar" ? "منيو كنتاكي شرم الشيخ بالأسعار" : "KFC Sharm El Sheikh menu with prices",
    numberOfItems: items.length,
    itemListElement: items.map((i, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: lang === "ar" ? i.nameAr : i.nameEn,
      url: `${base}#item-${i.id}`
    }))
  };
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Twista", item: "https://www.twista.eg/" },
      { "@type": "ListItem", position: 2, name: lang === "ar" ? "مطاعم شرم الشيخ" : "Sharm El Sheikh restaurants", item: "https://www.twista.eg/restaurants" },
      { "@type": "ListItem", position: 3, name, item: base }
    ]
  };
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: t.faq.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a }
    }))
  };
  return [restaurant, list, crumbs, faq];
}

export default async function Page({ params }) {
  const { lang } = await params;
  const t = dict[lang] || dict.ar;
  const name = lang === "ar" ? store.nameAr : store.nameEn;
  const storePage = lang === "ar" ? store.storePageAr : store.storePageEn;

  return (
    <main>
      {schema(lang, t).map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}

      <header className="top">
        <div className="wrap">
          <a className="brand" href={`/${lang}`}>
            <span className="mark"><img src={store.logo} alt={name} width="36" height="36" /></span>
            <span>
              <b>{name}</b>
              <span>{lang === "ar" ? store.areaAr : store.areaEn} · {store.itemCount} {t.itemsLabel}</span>
            </span>
          </a>
          <span className="spacer" />
          <a className="lang" href={t.langHref}>{t.langLabel}</a>
          <a className="cartbtn" href={store.appUrl} title={t.cartEmpty}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 6h15l-1.5 9h-12z" /><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M6 6L5 3H2" /></svg>
            {t.cart}
          </a>
        </div>
      </header>

      <section className="hero">
        <div className="wrap hero-inner">
          <div>
            <div className="pills">
              <span className="pill open"><span className="dot" />{t.open}</span>
              <span className="pill">{t.fee}</span>
            </div>
            <h1>{t.h1a}<br /><em>{t.h1b}</em></h1>
            <p className="sub">{t.sub}</p>
            <div className="meta">
              <span><span className="star">★</span> <b>3.1</b> (5 {t.rating})</span>
              <span className="sep" />
              <span><b>{store.itemCount}</b> {t.itemsLabel}</span>
              <span className="sep" />
              <span><b>38</b> {lang === "ar" ? "دقيقة" : "min"} {t.avgLabel}</span>
            </div>
            <div className="cta">
              <a className="btn primary" href="#menu">
                {t.cta}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M19 12H5" /><path d="M11 6l-6 6 6 6" /></svg>
              </a>
              <a className="btn ghost" href={`tel:${store.phone}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>
                {t.call}
              </a>
            </div>
            <div className="trust">
              <span>{t.trust1}</span><span className="sep" /><span>{t.trust2}</span><span className="sep" /><span>{t.trust3}</span>
            </div>
          </div>
          <div className="visual">
            <img src={big(items[2].img)} alt={lang === "ar" ? items[2].nameAr : items[2].nameEn} width="600" height="450" />
            <span className="tag">WELCOME −10%</span>
          </div>
        </div>
      </section>

      <section className="sec" id="offers">
        <div className="wrap">
          <div className="sec-head"><h2>{t.offersTitle}</h2><span>{t.offersNote}</span></div>
          <div className="offers">
            <div className="offer dark">
              <div className="tag">{t.off1tag}</div>
              <b>{t.off1title}</b>
              <div className="small">{t.off1small}</div>
              <span className="code">{store.promoCode}</span>
            </div>
            <div className="offer orange">
              <div className="tag">{t.off2tag}</div>
              <b>{t.off2title}</b>
              <div className="small">{t.off2small}</div>
            </div>
            <div className="offer cream">
              <div className="tag">{t.off3tag}</div>
              <b>{t.off3title}</b>
              <div className="small">{t.off3small}</div>
            </div>
          </div>
        </div>
      </section>

      <section className="sec" id="areas">
        <div className="wrap">
          <div className="dcard">
            <div className="r1"><b>{t.deliveryTitle}</b><span className="pill">{t.deliveryFee}</span></div>
            <div className="zones">
              {zones.map((z) => (
                <span className="zone" key={z.en}>{lang === "ar" ? z.ar : z.en} <span className="t">{z.mins}{lang === "ar" ? "د" : "m"}</span></span>
              ))}
            </div>
            <div className="dgrid">
              <div className="drow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>
                <div><b>{t.phoneLabel}</b><a href={`tel:${store.phone}`} className="num">{store.phoneDisplay}</a></div>
              </div>
              <div className="drow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></svg>
                <div><b>{t.payLabel}</b>{t.payValue}</div>
              </div>
              <div className="drow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9" /><path d="M3 4v5h5" /></svg>
                <div><b>{t.hotlineLabel}</b><span className="num">{store.hotline}</span></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <nav className="cats" aria-label={t.menuTitle}>
        <div className="wrap"><div className="scroll">
          {categories.map((c) => (
            <a className="cat" key={c.slug} href={`#${c.slug}`}>{lang === "ar" ? c.ar : c.en} <span className="n">{c.count}</span></a>
          ))}
        </div></div>
      </nav>

      <section id="menu">
        <div className="wrap">
          <div className="sec-head" style={{ marginTop: 16 }}>
            <h2>{t.menuTitle}</h2><span>{t.menuNote}</span>
          </div>
          {categories.map((c) => (
            <section className="msec" id={c.slug} key={c.slug}>
              <h2>{lang === "ar" ? c.ar : c.en} <span>{c.count}</span></h2>
              <div className="items">
                {items.filter((i) => i.cat === c.slug).map((i) => (
                  <article className="item" id={`item-${i.id}`} key={i.id}>
                    <div className="ph"><img src={small(i.img)} alt={lang === "ar" ? i.nameAr : i.nameEn} width="140" height="140" loading="lazy" /></div>
                    <div className="body">
                      <h3 className="nm">{lang === "ar" ? i.nameAr : i.nameEn}</h3>
                      <div className="row">
                        <div className="pr">{i.price} <span>{lang === "ar" ? "ج.م" : "EGP"}</span></div>
                        <a className="add" href={storePage} aria-label={`${lang === "ar" ? i.nameAr : i.nameEn}`}>+</a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      </section>

      <section className="faq" id="faq">
        <div className="wrap">
          <div className="sec-head"><h2>{t.faqTitle}</h2></div>
          {t.faq.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>

      <div className="pad-bottom" />

      <footer className="foot">
        <div className="wrap">
          <b>{t.footTitle}</b>
          <p>{lang === "ar" ? store.addressAr : store.addressEn}</p>
          <p>{t.footNote}</p>
          <div className="row">
            <a href={storePage}>{t.footLink}</a>
            <a href={`tel:${store.phone}`} className="num">{store.phoneDisplay}</a>
            <a href={`mailto:info@twista.eg`}>info@twista.eg</a>
          </div>
        </div>
      </footer>

      <div className="orderbar">
        <a href={store.appUrl}>
          <span className="l">{t.orderBar}<small>{t.orderBarSub}</small></span>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M19 12H5" /><path d="M11 6l-6 6 6 6" /></svg>
        </a>
      </div>
    </main>
  );
                }
