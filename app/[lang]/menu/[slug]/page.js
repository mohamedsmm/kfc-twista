import Link from "next/link";
import menu from "../../../../lib/menu-data.json";
import { categories } from "../../../../lib/catalog";

const SITE = "https://kfc.twista.eg";
const CAT = { sides: 31, salad: 32, sandwiches: 105, meals: 119, sauce: 129, drinks: 208 };
const catBySlug = (slug) => categories.find((c) => c.slug === slug);

export async function generateMetadata({ params }) {
  const { lang, slug } = await params;
  const c = catBySlug(slug);
  if (!c) return {};
  const ar = lang !== "en";
  const name = ar ? c.ar : c.en;
  const list = menu.filter((i) => i.cat === CAT[slug]);
  const from = Math.min(...list.map((i) => i.price));
  const title = ar ? `${name} كنتاكي شرم الشيخ — ${list.length} صنف من ${from} ج.م` : `KFC Sharm El Sheikh ${name} — ${list.length} items from ${from} EGP`;
  const description = ar
    ? `${name} كنتاكي شرم الشيخ بأسعارها: ${list.slice(0, 6).map((i) => i.ar).join("، ")}${list.length > 6 ? " وغيرها" : ""}. اطلب أونلاين من Twista.`
    : `KFC Sharm El Sheikh ${name} with prices: ${list.slice(0, 6).map((i) => i.en).join(", ")}${list.length > 6 ? " and more" : ""}. Order online with Twista.`;
  return {
    title,
    description,
    alternates: { canonical: `${SITE}/${ar ? "ar" : "en"}/menu/${slug}`, languages: { ar: `${SITE}/ar/menu/${slug}`, en: `${SITE}/en/menu/${slug}` } },
    openGraph: { title, description, url: `${SITE}/${ar ? "ar" : "en"}/menu/${slug}` }
  };
}

export default async function Page({ params }) {
  const { lang: raw, slug } = await params;
  const lang = raw === "en" ? "en" : "ar";
  const ar = lang === "ar";
  const c = catBySlug(slug);
  if (!c) {
    return (
      <main className="sh">
        <header className="sh-head">
          <Link href={`/${lang}/menu`} className="sh-back" aria-label={ar ? "رجوع" : "Back"}>←</Link>
          <b>{ar ? "القسم مش موجود" : "Category not found"}</b>
        </header>
        <div className="sh-empty">
          <b>{ar ? "القسم مش موجود" : "Category not found"}</b>
          <p>{ar ? "ارجع للمنيو واختار قسم تاني." : "Go back to the menu and pick another category."}</p>
          <Link className="sh-btn" href={`/${lang}/menu`}>{ar ? "المنيو" : "Menu"}</Link>
        </div>
      </main>
    );
  }
  const list = menu.filter((i) => i.cat === CAT[slug]);
  const name = ar ? c.ar : c.en;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${name} — ${ar ? "كنتاكي شرم الشيخ" : "KFC Sharm El Sheikh"}`,
    numberOfItems: list.length,
    itemListElement: list.map((i, n) => ({
      "@type": "ListItem",
      position: n + 1,
      name: ar ? i.ar : i.en,
      url: `${SITE}/${lang}/item/${i.slug}`
    }))
  };

  return (
    <main className="sh">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="sh-head">
        <Link href={`/${lang}/menu`} className="sh-back" aria-label={ar ? "رجوع" : "Back"}>←</Link>
        <b>{name}</b>
        <span className="sh-count">{list.length} {ar ? "صنف" : "items"}</span>
      </header>

      <div className="items">
        {list.map((i) => (
          <a className="item" href={`/${lang}/item/${i.slug}`} key={i.id}>
            <div className="ph"><img src={i.img} alt={ar ? i.ar : i.en} width="140" height="140" loading="lazy" /></div>
            <div className="body">
              <h3 className="nm">{ar ? i.ar : i.en}</h3>
              <div className="row">
                <div className="pr">{i.price} <span>{ar ? "ج.م" : "EGP"}</span></div>
                <span className="add">+</span>
              </div>
            </div>
          </a>
        ))}
      </div>

      <p className="ip-note">
        {ar
          ? "الأسعار من منيو كنتاكي شرم الشيخ على Twista. الطلب والتوصيل عبر تطبيق Twista."
          : "Prices from the KFC Sharm El Sheikh menu on Twista. Ordering and delivery happen in the Twista app."}
      </p>
    </main>
  );
}
