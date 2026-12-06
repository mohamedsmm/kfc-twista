import { notFound } from "next/navigation";
import { CartView, CheckoutView, OrdersView, OrderDetailView } from "../shop/client";

const titles = {
  cart: ["السلة", "Cart"],
  checkout: ["إتمام الطلب", "Checkout"],
  orders: ["طلباتي", "My orders"]
};

export async function generateMetadata({ params }) {
  const { lang, shop } = await params;
  const seg = Array.isArray(shop) ? shop : [shop];
  const pair = titles[seg[0]] || titles.orders;
  return {
    title: (lang === "en" ? pair[1] : pair[0]) + " | KFC Sharm El Sheikh",
    robots: { index: false, follow: false }
  };
}

export default async function Page({ params }) {
  const { shop } = await params;
  const seg = Array.isArray(shop) ? shop : [shop];
  if (seg[0] === "cart" && seg.length === 1) return <CartView />;
  if (seg[0] === "checkout" && seg.length === 1) return <CheckoutView />;
  if (seg[0] === "orders" && seg.length === 1) return <OrdersView />;
  if (seg[0] === "orders" && seg.length === 2) return <OrderDetailView />;
  notFound();
}
