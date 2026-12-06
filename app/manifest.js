export default function manifest() {
  return {
    name: "كنتاكي شرم الشيخ | Twista",
    short_name: "كنتاكي",
    description:
      "منيو كنتاكي شرم الشيخ كامل بالأسعار، والتوصيل لحد بابك عبر Twista.",
    lang: "ar",
    dir: "rtl",
    id: "/ar",
    start_url: "/ar",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFF6EC",
    theme_color: "#FF5500",
    categories: ["food", "shopping"],
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
    ],
    shortcuts: [
      { name: "السلة", short_name: "السلة", url: "/ar/cart" },
      { name: "طلباتي", short_name: "طلباتي", url: "/ar/orders" }
    ]
  };
}
