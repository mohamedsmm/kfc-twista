"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "../../../../lib/api";
import { cartAddWithOptions, refreshCount } from "../../../../lib/shop";

const L = {
  ar: {
    add: "أضف للسلة",
    login: "سجل دخولك الأول",
    added: "اتضافت للسلة ✓",
    required: "مطلوب",
    pick: "اختار",
    total: "الإجمالي"
  },
  en: {
    add: "Add to cart",
    login: "Sign in first",
    added: "Added to cart ✓",
    required: "Required",
    pick: "Pick",
    total: "Total"
  }
};

export default function Buy({ item, lang }) {
  const l = lang === "en" ? "en" : "ar";
  const t = L[l];
  const router = useRouter();
  const vars = item.vars || [];
  const [sel, setSel] = useState({});
  const [state, setState] = useState("idle");
  const [msg, setMsg] = useState("");

  // Options are keyed by position, not by name: the store repeats the same group
  // name on combo items (e.g. Type four times on a share box).
  const pick = (gi, v, label) => {
    setMsg("");
    setSel((prev) => {
      const cur = prev[gi] || [];
      let next;
      if (v.multi) {
        next = cur.includes(label) ? cur.filter((x) => x !== label) : cur.concat(label);
      } else {
        next = cur[0] === label ? [] : [label];
      }
      return { ...prev, [gi]: next };
    });
  };

  const extra = vars.reduce((sum, v, gi) => {
    const chosen = sel[gi] || [];
    return sum + v.opts.filter((o) => chosen.includes(o.l)).reduce((s, o) => s + Number(o.p || 0), 0);
  }, 0);
  const total = Number(item.price) + extra;

  const add = async () => {
    if (!getToken()) {
      router.push(`/${l}/account`);
      return;
    }
    const missing = vars.filter((v, gi) => v.req && !(sel[gi] || []).length);
    if (missing.length) {
      setMsg(`${t.pick} ${missing.map((v) => v.n).join(" + ")}`);
      return;
    }
    if (state !== "idle") return;
    setState("busy");
    setMsg("");
    try {
      const variation = vars
        .map((v, gi) => ({ v, gi }))
        .filter(({ gi }) => (sel[gi] || []).length)
        .map(({ v, gi }) => ({ name: v.n, values: { label: (sel[gi] || []).join(", ") } }));
      await cartAddWithOptions({ item_id: item.id, price: total, qty: 1, variation }, l);
      await refreshCount(l);
      setState("ok");
      setMsg(t.added);
      window.setTimeout(() => setState("idle"), 1200);
    } catch (e) {
      setState("idle");
      setMsg(e.message || "Error");
    }
  };

  return (
    <div className="ip-buy">
      {vars.map((v, gi) => (
        <div className="ip-group" key={gi}>
          <div className="ip-glabel">
            <b>{v.n}</b>
            {v.req ? <span className="ip-req">{t.required}</span> : null}
          </div>
          <div className="ip-opts">
            {v.opts.map((o) => {
              const on = (sel[gi] || []).includes(o.l);
              return (
                <button
                  key={o.l}
                  type="button"
                  className={"ip-opt" + (on ? " on" : "")}
                  aria-pressed={on}
                  onClick={() => pick(gi, v, o.l)}
                >
                  {o.l}
                  {Number(o.p || 0) > 0 ? <span className="ip-extra">+{o.p}</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div className="ip-foot">
        <div className="ip-total">
          <span>{t.total}</span>
          <b>{total} <span>{l === "ar" ? "ج.م" : "EGP"}</span></b>
        </div>
        <button className={"ip-add " + state} type="button" onClick={add}>
          {state === "busy" ? "…" : state === "ok" ? t.added : t.add}
        </button>
      </div>
      {msg ? <p className="ip-msg">{msg}</p> : null}
    </div>
  );
}
