import menu from "../lib/menu-data.json";
import { categories } from "../lib/catalog";

export default function sitemap() {
  const base = "https://kfc.twista.eg";
  const lastModified = new Date();
  const url = (path, lang, priority, freq = "weekly") => ({
    url: `${base}/${lang}${path}`,
    lastModified,
    changeFrequency: freq,
    priority,
    alternates: {
      languages: { ar: `${base}/ar${path}`, en: `${base}/en${path}` }
    }
  });

  const out = [];
  for (const lang of ["ar", "en"]) {
    out.push(url("", lang, lang === "ar" ? 1 : 0.9));
    out.push(url("/menu", lang, 0.9));
    for (const c of categories) out.push(url(`/menu/${c.slug}`, lang, 0.8));
    for (const i of menu) out.push(url(`/item/${i.slug}`, lang, 0.7, "monthly"));
  }
  return out;
}
