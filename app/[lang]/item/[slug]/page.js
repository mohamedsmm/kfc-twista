import Link from "next/link";
import menu from "../../../../lib/menu-data.json";
import { categories } from "../../../../lib/catalog";
import Buy from "./buy";

const SITE = "https://kfc.twista.eg";
const CAT = { 31: "sides", 32: "salad", 105: "sandwiches", 119: "meals", 129: "sauce", 208: "drinks" };

const itemBySlug = (slug) => menu.find((i) => i.slug === slug);
const catOf = (item, lang) => {
  const slug = CAT[item.cat];
  const c = categories.find((x) => x.slug === slug);
  if (!c) return lang === "en" ? "Menu" : "المنيو";
  return lang === "en" ? c.en : c.ar;
};

export async function generateMetadata({ params }) {
  const { lang, slug } = await params;
  const item = itemBySlug(slug);
  if (!item) return {};
  const ar = lang !== "en";
  const name = ar ? item.ar : item.en;
  const brand = ar ? "كنتاكي شرم الشيخ" : "KFC Sharm El Sheikh";
  const price = `${item.price} ${ar ? "ج.م" : "EGP"}`;
  const title = `${name} — ${brand} | ${price}`;
  const description = ar
    ? `${name} من ${brand} بـ ${price}. اطلب أونلاين من Twista والتوصيل لكل مناطق شرم الشيخ.`
    : `${name} from ${brand} for ${price}. Order online with Twista, delivered across Sharm El Sheikh.`;
  return {
    title,
    description,
    alternates: {
      canonical: `${SITE}/${ar ? "ar" : "en"}/item/${slug}`,
      languages: { ar: `${SITE}/ar/item/${slug}`, en: `${SITE}/en/item/${slug}` }
    },
    openGraph: { title, description, url: `${SITE}/${ar ? "ar" : "en"}/item/${slug}`, images: [item.img] }
  };
}

export default async function Page({ params }) {
  const { lang: raw, slug } = await params;
  const lang = raw === "en" ? "en" : "ar";
  const ar = lang === "ar";
  const item = itemBySlug(slug);
  if (!item) {
    return (
      <main className="sh">
        <header className="sh-head">
          <Link href={`/${lang}`} className="sh-back" aria-label={ar ? "رجوع" : "Back"}>←</Link>
          <b>{ar ? "الصنف مش موجود" : "Item not found"}</b>
        </header>
        <div className="sh-empty">
          <b>{ar ? "الصنف مش موجود" : "Item not found"}</b>
          <p>{ar ? "ارجع للمنيو واختار تاني." : "Go back to the menu and pick again."}</p>
          <Link className="sh-btn" href={`/${lang}`}>{ar ? "المنيو" : "Menu"}</Link>
        </div>
      </main>
    );
  }

  const name = ar ? item.ar : item.en;
  const brand = ar ? "كنتاكي شرم الشيخ" : "KFC Sharm El Sheikh";
  const cat = catOf(item, lang);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    image: item.img,
    brand: { "@type": "Brand", name: ar ? "كنتاكي" : "KFC" },
    offers: {
      "@type": "Offer",
      price: item.price,
      priceCurrency: "EGP",
      url: `${SITE}/${lang}/item/${item.slug}`,
      seller: { "@type": "Restaurant", name: brand }
    }
  };

  return (
    <main className="sh">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="sh-head">
        <Link href={`/${lang}#menu`} className="sh-back" aria-label={ar ? "رجوع" : "Back"}>←</Link>
        <b>{cat}</b>
      </header>

      <div className="ip-hero">
        <img src={item.img} alt={name} width="320" height="320" />
      </div>

      <div className="ip-title">
        <h1>{name}</h1>
        <div className="ip-price">{item.price} <span>{ar ? "ج.م" : "EGP"}</span></div>
      </div>

      <Buy item={item} lang={lang} />

      <p className="ip-note">
        {ar
          ? "الأسعار من منيو كنتاكي شرم الشيخ على Twista. الطلب والتوصيل عبر تطبيق Twista."
          : "Prices from the KFC Sharm El Sheikh menu on Twista. Ordering and delivery happen in the Twista app."}
      </p>
    </main>
  );
}
