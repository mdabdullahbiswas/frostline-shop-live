import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight, BadgeCheck, Banknote, Check, ChevronDown, ChevronLeft, Clock, MapPin,
  Minus, Package, Plus, RefreshCcw, Ruler, Search, ShieldCheck, ShoppingBag,
  Tag, TriangleAlert, Truck, X,
} from "lucide-react";
import { siFacebook, siInstagram, siWhatsapp, siYoutube, type SimpleIcon } from "simple-icons";
import { api, auth, type ApiResponse } from "./api";
import { STR, colorName, districtName, productName, productFabric, productDesc, storedProductName, personName, storedText, riskFlag, type Lang, type PageKey, type Strings } from "./i18n";

import heroImg from "./assets/hero.jpg";
import hoodieBlack from "./assets/hoodie-black.jpg";
import hoodieOlive from "./assets/hoodie-olive.jpg";
import hoodieNavyZip from "./assets/hoodie-navy-zip.jpg";
import jacketPuffer from "./assets/jacket-puffer-black.jpg";
import jacketParka from "./assets/jacket-parka-blue.jpg";
import jacketBomber from "./assets/jacket-bomber-olive.jpg";
import sweatMaroon from "./assets/sweatshirt-maroon.jpg";
import sweatCharcoal from "./assets/sweatshirt-charcoal.jpg";
import sweaterNavy from "./assets/sweater-navy.jpg";
import sweaterCream from "./assets/sweater-cream.jpg";
import sweaterTurtle from "./assets/sweater-turtleneck-grey.jpg";
import jacketDenim from "./assets/jacket-denim.jpg";
import bkashImg from "./assets/bkash.png";
import nagadImg from "./assets/nagad.png";
import rocketImg from "./assets/rocket.png";

const IMAGES: Record<string, string> = {
  "hoodie-black": hoodieBlack,
  "hoodie-olive": hoodieOlive,
  "hoodie-navy-zip": hoodieNavyZip,
  "jacket-puffer-black": jacketPuffer,
  "jacket-parka-blue": jacketParka,
  "jacket-bomber-olive": jacketBomber,
  "sweatshirt-maroon": sweatMaroon,
  "sweatshirt-charcoal": sweatCharcoal,
  "sweater-navy": sweaterNavy,
  "sweater-cream": sweaterCream,
  "sweater-turtleneck-grey": sweaterTurtle,
  "jacket-denim": jacketDenim,
};

const DISTRICTS = [
  "ঢাকা", "গাজীপুর", "নারায়ণগঞ্জ", "টাঙ্গাইল", "কিশোরগঞ্জ", "মানিকগঞ্জ", "মুন্সিগঞ্জ", "নরসিংদী",
  "ফরিদপুর", "গোপালগঞ্জ", "মাদারীপুর", "রাজবাড়ী", "শরীয়তপুর", "চট্টগ্রাম", "কক্সবাজার", "কুমিল্লা",
  "ব্রাহ্মণবাড়িয়া", "চাঁদপুর", "নোয়াখালী", "ফেনী", "লক্ষ্মীপুর", "খাগড়াছড়ি", "রাঙ্গামাটি", "বান্দরবান",
  "রাজশাহী", "বগুড়া", "পাবনা", "সিরাজগঞ্জ", "নাটোর", "নওগাঁ", "চাঁপাইনবাবগঞ্জ", "জয়পুরহাট",
  "খুলনা", "যশোর", "কুষ্টিয়া", "ঝিনাইদহ", "সাতক্ষীরা", "বাগেরহাট", "চুয়াডাঙ্গা", "মাগুরা",
  "মেহেরপুর", "নড়াইল", "বরিশাল", "পটুয়াখালী", "ভোলা", "পিরোজপুর", "বরগুনা", "ঝালকাঠি",
  "সিলেট", "মৌলভীবাজার", "হবিগঞ্জ", "সুনামগঞ্জ", "রংপুর", "দিনাজপুর", "কুড়িগ্রাম", "গাইবান্ধা",
  "নীলফামারী", "লালমনিরহাট", "ঠাকুরগাঁও", "পঞ্চগড়", "ময়মনসিংহ", "জামালপুর", "নেত্রকোণা", "শেরপুর",
];

const SIZES = ["M", "L", "XL", "XXL"];
const CATEGORIES = ["সব", "হুডি", "জ্যাকেট", "সোয়েটশার্ট", "সোয়েটার"];
const TRACK_STEPS = ["new", "confirmed", "shipped", "delivered"];

type Shop = ApiResponse<typeof api, "getShop">;
type Product = Shop["products"][number];
type Admin = ApiResponse<typeof api, "adminData">;
type Order = Admin["orders"][number];
type CartItem = { productId: number; size: string; color: string; qty: number };
type View = "home" | "checkout" | "success" | "track" | "admin" | "page";

const taka = (n: number) => `৳${n.toLocaleString("en-US")}`;

function AnimatedTaka({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current;
    prev.current = value;
    if (from === value) { setShown(value); return; }
    let start: number | null = null;
    let raf = 0;
    const tick = (t: number) => {
      if (start === null) start = t;
      const k = Math.max(0, Math.min(1, (t - start) / 450));
      setShown(Math.round(from + (value - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{taka(shown)}</>;
}
const phoneOk = (p: string) => /^01[3-9]\d{8}$/.test(p.trim());

/* Real brand marks (simple-icons glyphs) in each brand's own colour.
   Symbol only — no wordmark. Instagram uses its official gradient. */
function BrandIcon({ icon, size = 20 }: { icon: SimpleIcon; size?: number }) {
  if (icon.title === "Instagram") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id="ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#feda75" />
            <stop offset="35%" stopColor="#fa7e1e" />
            <stop offset="60%" stopColor="#d62976" />
            <stop offset="85%" stopColor="#962fbf" />
            <stop offset="100%" stopColor="#4f5bd5" />
          </linearGradient>
        </defs>
        <path fill="url(#ig-grad)" d={icon.path} />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path fill={`#${icon.hex}`} d={icon.path} />
    </svg>
  );
}

function WhatsAppIcon({ size = 20 }: { size?: number }) {
  return <BrandIcon icon={siWhatsapp} size={size} />;
}

/* Real bKash / Nagad / Rocket symbols (owned image bytes, symbol only). */
function PaymentMark({ kind, height = 24 }: { kind: "bkash" | "nagad" | "rocket"; height?: number }) {
  const src = kind === "bkash" ? bkashImg : kind === "nagad" ? nagadImg : rocketImg;
  const alt = kind === "bkash" ? "bKash" : kind === "nagad" ? "Nagad" : "Rocket";
  return <img src={src} alt={alt} style={{ height }} className="w-auto shrink-0 object-contain" />;
}

function PaymentRow({ t, compact = false }: { t: Strings; compact?: boolean }) {
  const tile = "flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-white px-3";
  return (
    <div className={`grid ${compact ? "grid-cols-4" : "grid-cols-2 min-[420px]:grid-cols-4"} gap-2`} aria-label={t.paymentMethods}>
      <span className={tile}><PaymentMark kind="bkash" height={22} />{!compact && <span className="text-sm font-bold text-[#e2136e]">bKash</span>}</span>
      <span className={tile}><PaymentMark kind="nagad" height={24} />{!compact && <span className="text-sm font-bold text-[#ed1c24]">{t.locale === "bn-BD" ? "নগদ" : "Nagad"}</span>}</span>
      <span className={tile}><PaymentMark kind="rocket" height={22} />{!compact && <span className="text-sm font-bold text-[#8c2b8f]">Rocket</span>}</span>
      <span className={tile}><Banknote size={22} strokeWidth={1.8} className="shrink-0 text-green-700" />{!compact && <span className="text-sm font-bold text-green-800">{t.codLabel}</span>}</span>
    </div>
  );
}

const inputCls =
  "h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-base text-[var(--text)] outline-none transition-colors focus:border-[var(--accent)]";
const textareaCls =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base text-[var(--text)] outline-none transition-colors focus:border-[var(--accent)]";
const labelCls = "mb-1.5 block text-sm font-semibold text-[var(--text)]";

export function App() {
  const queryClient = useQueryClient();
  const [lang, setLang] = useState<Lang>(() => {
    try { return localStorage.getItem("fl-lang") === "bn" ? "bn" : "en"; } catch { return "en"; }
  });
  const t = STR[lang];
  const changeLang = (next: Lang) => {
    setLang(next);
    try { localStorage.setItem("fl-lang", next); } catch { /* storage unavailable */ }
    setFormError(""); setTrackError(""); setCouponMsg(""); setContactMsg(""); setNewsletterMsg(""); setToast("");
  };
  useEffect(() => { document.documentElement.lang = lang === "bn" ? "bn" : "en"; }, [lang]);
  const [view, setView] = useState<View>("home");
  const [pageKey, setPageKey] = useState<PageKey>("returns");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [detail, setDetail] = useState<Product | null>(null);
  const [detailSize, setDetailSize] = useState("L");
  const [detailColor, setDetailColor] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("সব");
  const [sizeFilter, setSizeFilter] = useState("");
  const [colorFilter, setColorFilter] = useState("");
  const [maxPrice, setMaxPrice] = useState(2500);
  const [sort, setSort] = useState("featured");
  const [coupon, setCoupon] = useState("");
  const [couponMsg, setCouponMsg] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [form, setForm] = useState({ name: "", phone: "", district: "", area: "", address: "", trxid: "" });
  const [formError, setFormError] = useState("");
  const [lastOrder, setLastOrder] = useState<{ orderNo: string; total: number } | null>(null);
  const [trackForm, setTrackForm] = useState({ orderNo: "", phone: "" });
  const [trackError, setTrackError] = useState("");
  const [tracked, setTracked] = useState<Order | null>(null);
  const [contact, setContact] = useState({ name: "", phone: "", message: "" });
  const [contactMsg, setContactMsg] = useState("");
  const [newsletterPhone, setNewsletterPhone] = useState("");
  const [newsletterMsg, setNewsletterMsg] = useState("");
  const [toast, setToast] = useState("");
  const [toastOut, setToastOut] = useState(false);
  const [toastTop, setToastTop] = useState(76);
  const toastTimers = useRef<number[]>([]);
  const sessionKey = useRef(
    typeof localStorage !== "undefined"
      ? (localStorage.getItem("fl-session") ?? (() => { const k = `s-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; localStorage.setItem("fl-session", k); return k; })())
      : "s-session",
  );

  const openPage = (key: PageKey) => {
    setPageKey(key);
    setView("page");
    window.scrollTo({ top: 0 });
  };
  const goHome = () => { setView("home"); window.scrollTo({ top: 0 }); };
  const goShop = (cat?: string) => {
    if (cat) setCategory(cat);
    setView("home");
    window.setTimeout(() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }), 60);
  };

  const heroImgRef = useRef<HTMLImageElement>(null);
  const cartBtnRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const shop = useQuery({ queryKey: ["shop"], queryFn: () => api.getShop({}) });
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("revealed"); io.unobserve(e.target); } }),
      { threshold: 0.12 },
    );
    document.querySelectorAll("[data-reveal]:not(.revealed)").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [view, shop.data]);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const img = heroImgRef.current;
        if (!img) return;
        const y = Math.min(window.scrollY, 480);
        img.style.transform = `translateY(${y * 0.28}px) scale(1.12)`;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, [view]);

  const products = useMemo(() => (shop.data?.products ?? []).filter((p) => p.active), [shop.data]);
  const settings = shop.data?.settings ?? { deliveryInside: 70, deliveryOutside: 130, advanceOutside: true, freeDeliveryThreshold: 2000 };
  const productById = useMemo(() => new Map((shop.data?.products ?? []).map((p) => [p.id, p])), [shop.data]);

  const cartDetailed = cart
    .map((item) => ({ ...item, product: productById.get(item.productId) }))
    .filter((i): i is typeof i & { product: Product } => Boolean(i.product));
  const subtotal = cartDetailed.reduce((s, i) => s + i.product.price * i.qty, 0);
  const discount = appliedCoupon === "WINTER10" ? Math.round(subtotal * 0.1) : 0;
  const insideDhaka = form.district === "ঢাকা";
  let deliveryCharge = form.district ? (insideDhaka ? settings.deliveryInside : settings.deliveryOutside) : settings.deliveryInside;
  if (appliedCoupon === "SHIPFREE" || subtotal - discount >= settings.freeDeliveryThreshold) deliveryCharge = 0;
  const total = subtotal - discount + deliveryCharge;
  const advanceExpected = Boolean(form.district) && !insideDhaka && settings.advanceOutside && deliveryCharge > 0;
  const freeProgress = Math.min(100, Math.round(((subtotal - discount) / settings.freeDeliveryThreshold) * 100));

  const allColors = useMemo(() => [...new Set(products.flatMap((p) => p.colors))], [products]);
  const visible = useMemo(() => {
    let list = products.filter((p) => {
      if (category !== "সব" && p.category !== category) return false;
      if (search && !`${p.name} ${p.category} ${p.fabric} ${productName(p, "en")} ${STR.en.categories[p.category] ?? ""} ${productFabric(p, "en")} ${p.colors.map((c) => colorName(c, "en")).join(" ")}`.toLowerCase().includes(search.trim().toLowerCase())) return false;
      if (sizeFilter && (p.stock[sizeFilter] ?? 0) <= 0) return false;
      if (colorFilter && !p.colors.includes(colorFilter)) return false;
      if (p.price > maxPrice) return false;
      return true;
    });
    if (sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, category, search, sizeFilter, colorFilter, maxPrice, sort]);

  const showToast = (msg: string) => {
    // Sit just below the sticky header (measured live, so the announcement
    // bar and safe area are accounted for) — never over the cart drawer's
    // checkout button or prices at the bottom of the screen.
    const headerBottom = headerRef.current?.getBoundingClientRect().bottom;
    setToastTop(headerBottom ? Math.round(headerBottom) + 12 : 76);
    toastTimers.current.forEach((id) => window.clearTimeout(id));
    setToastOut(false);
    setToast(msg);
    toastTimers.current = [
      window.setTimeout(() => setToastOut(true), 2200),
      window.setTimeout(() => { setToast(""); setToastOut(false); }, 2550),
    ];
  };

  // Opening the cart or jumping to checkout dismisses the toast at once,
  // so it never sits over the drawer or the checkout screen's buttons.
  const clearToast = () => {
    toastTimers.current.forEach((id) => window.clearTimeout(id));
    setToast("");
    setToastOut(false);
  };

  const flyToCart = (fromEl: HTMLElement | null) => {
    const target = cartBtnRef.current;
    if (!fromEl || !target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = fromEl.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const dot = document.createElement("div");
    dot.style.cssText = `position:fixed;z-index:60;width:16px;height:16px;border-radius:9999px;background:var(--amber);box-shadow:0 4px 14px rgba(232,161,58,.6);left:${a.left + a.width / 2 - 8}px;top:${a.top + a.height / 2 - 8}px;pointer-events:none`;
    document.body.appendChild(dot);
    dot.animate(
      [
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        { transform: `translate(${(b.left + b.width / 2 - (a.left + a.width / 2)) * 0.6}px, ${b.top + b.height / 2 - (a.top + a.height / 2) - 70}px) scale(.8)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(.3)`, opacity: 0.6 },
      ],
      { duration: 650, easing: "cubic-bezier(.22,.9,.3,1)" },
    ).onfinish = () => dot.remove();
  };

  const addToCart = (product: Product, size: string, color: string, fromEl?: HTMLElement | null) => {
    if ((product.stock[size] ?? 0) <= 0) {
      showToast(t.sizeOutOfStock);
      return;
    }
    setCart((prev) => {
      const found = prev.find((i) => i.productId === product.id && i.size === size && i.color === color);
      if (found) return prev.map((i) => (i === found ? { ...i, qty: Math.min(10, i.qty + 1) } : i));
      return [...prev, { productId: product.id, size, color, qty: 1 }];
    });
    flyToCart(fromEl ?? null);
    showToast(t.addedToCart);
  };

  const saveIncomplete = useMutation({ mutationFn: (args: Parameters<typeof api.saveIncomplete>[0]) => api.saveIncomplete(args), onError: () => {} });
  useEffect(() => {
    if (view !== "checkout" || !phoneOk(form.phone) || cart.length === 0) return;
    const timer = window.setTimeout(() => {
      saveIncomplete.mutate({
        sessionKey: sessionKey.current,
        customerName: form.name,
        phone: form.phone.trim(),
        district: form.district,
        area: form.area,
        address: form.address,
        cartSummary: cartDetailed.map((i) => `${i.product.name} (${i.size}/${i.color}) ×${i.qty}`).join(", "),
        cartTotal: total,
      });
    }, 1200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, form, cart, total]);

  const placeOrder = useMutation({
    mutationFn: () =>
      api.placeOrder({
        customerName: form.name.trim(),
        phone: form.phone.trim(),
        district: form.district,
        area: form.area.trim(),
        address: form.address.trim(),
        items: cart,
        coupon: appliedCoupon || undefined,
        advanceTrxid: form.trxid.trim() || undefined,
        sessionKey: sessionKey.current,
      }),
    onSuccess: (res) => {
      if (!res.ok || !res.orderNo) {
        setFormError(t.errOrderFail);
        return;
      }
      setLastOrder({ orderNo: res.orderNo, total: res.total });
      setCart([]);
      setAppliedCoupon("");
      setCoupon("");
      setView("success");
      window.scrollTo({ top: 0 });
      queryClient.invalidateQueries({ queryKey: ["shop"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: () => setFormError(t.errOrderSend),
  });

  const submitCheckout = () => {
    if (form.name.trim().length < 2) return setFormError(t.errName);
    if (!phoneOk(form.phone)) return setFormError(t.errPhone);
    if (!form.district) return setFormError(t.errDistrict);
    if (form.area.trim().length < 2) return setFormError(t.errArea);
    if (form.address.trim().length < 8) return setFormError(t.errAddress);
    if (cart.length === 0) return setFormError(t.errCartEmpty);
    setFormError("");
    placeOrder.mutate();
  };

  const track = useMutation({
    mutationFn: () => api.trackOrder({ orderNo: trackForm.orderNo.trim(), phone: trackForm.phone.trim() }),
    onSuccess: (res) => {
      if (!res.found || !res.order) {
        setTracked(null);
        setTrackError(t.errTrackNotFound);
      } else {
        setTrackError("");
        setTracked(res.order);
      }
    },
    onError: () => setTrackError(t.errTrackFail),
  });

  const sendMessage = useMutation({
    mutationFn: (args: { name: string; phone: string; message: string }) => api.submitMessage(args),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
    onError: () => {},
  });

  const applyCoupon = () => {
    const code = coupon.trim().toUpperCase();
    if (code === "WINTER10") {
      setAppliedCoupon(code);
      setCouponMsg(t.couponWinter);
    } else if (code === "SHIPFREE") {
      setAppliedCoupon(code);
      setCouponMsg(t.couponShip);
    } else {
      setAppliedCoupon("");
      setCouponMsg(t.couponInvalid);
    }
  };

  const amounts: [string, string, string] = [taka(settings.deliveryInside), taka(settings.deliveryOutside), taka(settings.freeDeliveryThreshold)];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div aria-hidden="true" className="pt-safe" style={{ backgroundColor: "var(--ink)" }} />

      {/* Announcement bar */}
      <div className="bg-[var(--ink)] px-4 py-2 text-center text-[13px] font-semibold leading-snug text-white">
        {t.announcement(taka(settings.freeDeliveryThreshold))}
      </div>

      {/* Header */}
      <header ref={headerRef} className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 pt-safe backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-3">
          <button type="button" onClick={goHome} className="min-w-0 shrink text-left leading-none" aria-label={t.homeLabel}>
            <span className="block text-[16px] font-extrabold tracking-[0.12em] sm:text-xl sm:tracking-[0.18em]">FROSTLINE</span>
            <span className="mt-1 block whitespace-nowrap text-[10px] font-medium text-[var(--dim)] sm:text-[11px]">{t.logoSub}</span>
          </button>
          <nav className="mx-auto hidden items-center gap-1 lg:flex" aria-label="Primary">
            <button type="button" onClick={() => goShop()} className="rounded-full px-3.5 py-2 text-sm font-bold hover:bg-[var(--bg)]">{t.navShop}</button>
            <button type="button" onClick={() => openPage("about")} className="rounded-full px-3.5 py-2 text-sm font-bold hover:bg-[var(--bg)]">{t.navAbout}</button>
            <button type="button" onClick={() => openPage("faq")} className="rounded-full px-3.5 py-2 text-sm font-bold hover:bg-[var(--bg)]">{t.navFaq}</button>
            <button type="button" onClick={() => openPage("contact")} className="rounded-full px-3.5 py-2 text-sm font-bold hover:bg-[var(--bg)]">{t.navContact}</button>
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 lg:ml-0">
            <div className="flex shrink-0 items-center rounded-full border border-[var(--border)] bg-[var(--bg)] p-0.5" role="group" aria-label="Language / ভাষা">
              <button type="button" aria-pressed={lang === "en"} onClick={() => changeLang("en")} className={`rounded-full px-2 py-1 text-[11px] font-extrabold sm:text-xs ${lang === "en" ? "bg-[var(--ink)] text-white shadow" : "text-[var(--dim)]"}`}>EN</button>
              <button type="button" aria-pressed={lang === "bn"} onClick={() => changeLang("bn")} className={`rounded-full px-2 py-1 text-[11px] font-extrabold sm:text-xs ${lang === "bn" ? "bg-[var(--ink)] text-white shadow" : "text-[var(--dim)]"}`}>বাংলা</button>
            </div>
            <button type="button" onClick={() => { setView("track"); window.scrollTo({ top: 0 }); }} aria-label={t.tracking} className="icon-btn">
              <Package size={20} strokeWidth={1.8} />
            </button>
            <button
              ref={cartBtnRef}
              type="button"
              onClick={() => { clearToast(); setCartOpen(true); }}
              aria-label={t.cartOpen(cart.reduce((s, i) => s + i.qty, 0))}
              className="icon-btn relative !bg-[var(--ink)] text-white"
            >
              <ShoppingBag size={20} strokeWidth={1.8} />
              {cart.length > 0 && (
                <span key={cart.reduce((s, i) => s + i.qty, 0)} className="anim-pop absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--amber)] px-1 text-[11px] font-bold text-black">
                  {cart.reduce((s, i) => s + i.qty, 0)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {view === "admin" ? (
        <AdminPanel onBack={goHome} lang={lang} t={t} />
      ) : view === "page" ? (
        <InfoPage
          pageKey={pageKey}
          t={t}
          amounts={amounts}
          onBack={goHome}
          onPage={openPage}
          contact={contact}
          setContact={setContact}
          contactMsg={contactMsg}
          setContactMsg={setContactMsg}
          sendMessage={sendMessage}
        />
      ) : view === "checkout" ? (
        <main className="mx-auto max-w-3xl px-4 pb-16 pt-6">
          <button type="button" onClick={goHome} className="btn btn-ghost -ml-3 mb-2">
            <ChevronLeft size={17} strokeWidth={2} /> {t.backToShopping}
          </button>
          <h1 className="font-display text-2xl sm:text-3xl">{t.checkoutTitle}</h1>
          <p className="mt-1.5 text-sm text-[var(--dim)]">{t.checkoutSub}</p>

          <section className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5" aria-label={t.cartProducts}>
            {cartDetailed.length === 0 ? (
              <p className="text-sm text-[var(--dim)]">{t.cartEmptyShort}</p>
            ) : (
              cartDetailed.map((i) => (
                <div key={`${i.productId}-${i.size}-${i.color}`} className="flex items-center gap-3 border-b border-[var(--border)] py-3 last:border-0">
                  <img src={IMAGES[i.product.imageKey]} alt={productName(i.product, lang)} className="h-14 w-12 shrink-0 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{productName(i.product, lang)}</p>
                    <p className="mt-0.5 text-xs text-[var(--dim)]">{t.size} {i.size} · {colorName(i.color, lang)} · ×{i.qty}</p>
                  </div>
                  <p className="shrink-0 text-sm font-extrabold">{taka(i.product.price * i.qty)}</p>
                </div>
              ))
            )}
            <div className="mt-4">
              <div className="flex items-center justify-between gap-3 text-xs font-semibold">
                <span>{subtotal - discount >= settings.freeDeliveryThreshold ? t.freeDeliveryGot : t.freeDeliveryMore(taka(settings.freeDeliveryThreshold - (subtotal - discount)))}</span>
                <span>{freeProgress}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--border)]">
                <div className="progress-anim h-full rounded-full bg-[var(--accent)]" style={{ width: `${freeProgress}%` }} />
              </div>
            </div>
            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-[var(--dim)]">{t.subtotal}</dt><dd className="font-semibold">{taka(subtotal)}</dd></div>
              {discount > 0 && <div className="flex justify-between text-green-600"><dt>{t.couponDiscount}</dt><dd className="font-semibold">−{taka(discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-[var(--dim)]">{t.deliveryCharge} {form.district ? (insideDhaka ? t.insideDhaka : t.outsideDhaka) : ""}</dt><dd className="font-semibold">{deliveryCharge === 0 ? t.free : taka(deliveryCharge)}</dd></div>
              <div className="flex justify-between border-t border-[var(--border)] pt-2.5 text-base font-extrabold"><dt>{t.total}</dt><dd><AnimatedTaka value={total} /></dd></div>
            </dl>
          </section>

          <section className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5" aria-label={t.deliveryInfo}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="co-name" className={labelCls}>{t.yourName}</label>
                <input name="customerName" id="co-name" className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t.namePlaceholder} autoComplete="name" />
              </div>
              <div>
                <label htmlFor="co-phone" className={labelCls}>{t.mobile}</label>
                <input id="co-phone" className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/[^\d]/g, "").slice(0, 11) })} placeholder="01XXXXXXXXX" inputMode="tel" autoComplete="tel" />
                {form.phone && !phoneOk(form.phone) && <p className="mt-1.5 text-xs font-medium text-red-600">{t.mobileInvalid}</p>}
              </div>
              <div>
                <label htmlFor="co-district" className={labelCls}>{t.district}</label>
                <select id="co-district" className={inputCls} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                  <option value="">{t.selectDistrict}</option>
                  {DISTRICTS.map((d) => <option key={d} value={d}>{districtName(d, lang)}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="co-area" className={labelCls}>{t.area}</label>
                <input name="area" id="co-area" className={inputCls} value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder={t.areaPlaceholder} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-address" className={labelCls}>{t.fullAddress}</label>
                <textarea name="address" id="co-address" className={textareaCls} rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder={t.addressPlaceholder} />
              </div>
            </div>

            {advanceExpected && (
              <div className="mt-5 rounded-xl border border-pink-200 bg-pink-50 p-4 text-sm text-pink-950">
                <p className="flex items-center gap-2.5 font-extrabold"><PaymentMark kind="bkash" height={26} /> {t.bkashAdvanceTitle}</p>
                <p className="mt-2 leading-relaxed">{t.bkashAdvanceBody(taka(deliveryCharge))}</p>
                <label htmlFor="co-trxid" className="mb-1.5 mt-4 block font-semibold">{t.bkashTrxid}</label>
                <input name="advanceTrxid" id="co-trxid" className={inputCls} value={form.trxid} onChange={(e) => setForm({ ...form, trxid: e.target.value })} placeholder={t.trxidPlaceholder} />
              </div>
            )}

            {formError && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{formError}</p>}
            <button
              type="button"
              onClick={submitCheckout}
              disabled={placeOrder.isPending || cart.length === 0}
              className="btn btn-primary btn-block mt-5"
            >
              {placeOrder.isPending ? t.placingOrder : t.confirmOrder(taka(total))}
            </button>
            <p className="mt-3 text-center text-xs leading-relaxed text-[var(--dim)]">{t.checkoutNote}</p>
            <div className="mt-5 border-t border-[var(--border)] pt-4">
              <p className="mb-2.5 text-center text-xs font-bold uppercase tracking-wide text-[var(--dim)]">{t.paymentMethods}</p>
              <PaymentRow t={t} />
            </div>
          </section>
        </main>
      ) : view === "success" && lastOrder ? (
        <main className="mx-auto max-w-xl px-4 pb-16 pt-12 text-center">
          <div className="anim-ring mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-700">
            <svg className="success-check" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12.5 9.5 18 20 6.5" /></svg>
          </div>
          <h1 className="font-display mt-5 text-2xl sm:text-3xl">{t.orderSuccess}</h1>
          <p className="mt-3 text-sm text-[var(--dim)]">{t.yourOrderNo}</p>
          <p className="anim-fade-up mt-1 text-3xl font-extrabold tracking-wide" style={{ animationDelay: "200ms" }}>{lastOrder.orderNo}</p>
          <p className="mt-2.5 text-sm">{t.totalCod} <strong>{taka(lastOrder.total)}</strong></p>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[var(--dim)]">{t.successNote}</p>
          <div className="mx-auto mt-7 flex max-w-sm flex-col gap-2.5">
            <button type="button" onClick={() => { setTrackForm({ orderNo: lastOrder.orderNo, phone: form.phone }); setView("track"); window.scrollTo({ top: 0 }); }} className="btn btn-primary btn-block">
              {t.trackOrder}
            </button>
            <button type="button" onClick={() => openPage("contact")} className="btn btn-outline btn-block">
              {t.needHelp}
            </button>
            <button type="button" onClick={goHome} className="btn btn-ghost">
              {t.shopMore}
            </button>
          </div>
        </main>
      ) : view === "track" ? (
        <main className="mx-auto max-w-xl px-4 pb-16 pt-6">
          <button type="button" onClick={goHome} className="btn btn-ghost -ml-3 mb-2">
            <ChevronLeft size={17} strokeWidth={2} /> {t.backToShop}
          </button>
          <h1 className="font-display text-2xl sm:text-3xl">{t.trackingTitle}</h1>
          <p className="mt-1.5 text-sm text-[var(--dim)]">{t.trackingSub}</p>
          <div className="mt-6 space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
            <div>
              <label htmlFor="tr-order" className={labelCls}>{t.orderNo}</label>
              <input name="orderNo" id="tr-order" className={inputCls} value={trackForm.orderNo} onChange={(e) => setTrackForm({ ...trackForm, orderNo: e.target.value })} placeholder={t.orderNoPlaceholder} />
            </div>
            <div>
              <label htmlFor="tr-phone" className={labelCls}>{t.mobile.replace(" *", "")}</label>
              <input id="tr-phone" className={inputCls} value={trackForm.phone} onChange={(e) => setTrackForm({ ...trackForm, phone: e.target.value.replace(/[^\d]/g, "").slice(0, 11) })} placeholder="01XXXXXXXXX" inputMode="tel" />
            </div>
            {trackError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{trackError}</p>}
            <button type="button" disabled={track.isPending} onClick={() => track.mutate()} className="btn btn-primary btn-block">
              {track.isPending ? t.searching : t.trackingBtn}
            </button>
          </div>

          {tracked && (
            <section className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5" aria-label={t.orderStatus}>
              <div className="flex items-center justify-between gap-3">
                <p className="font-extrabold">{tracked.orderNo}</p>
                <span className="rounded-full bg-[var(--bg)] px-3 py-1 text-xs font-bold">{t.status[tracked.status]}</span>
              </div>
              {tracked.status === "returned" || tracked.status === "cancelled" ? (
                <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{t.orderReturnedNote(t.status[tracked.status] ?? tracked.status)}</p>
              ) : (
                <ol className="mt-5">
                  {TRACK_STEPS.map((step, idx) => {
                    const current = TRACK_STEPS.indexOf(tracked.status);
                    const done = idx <= current;
                    return (
                      <li key={step} className="anim-fade-up relative flex items-center gap-3 pb-6 last:pb-0" style={{ animationDelay: `${idx * 140}ms` }}>
                        {idx < TRACK_STEPS.length - 1 && <span className={`absolute left-[11px] top-7 h-[calc(100%-24px)] w-0.5 ${idx < current ? "bg-[var(--accent)]" : "bg-[var(--border)]"}`} />}
                        <span className={`z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ${done ? "anim-pop bg-[var(--accent)]" : "bg-[var(--border)]"}`} style={{ animationDelay: `${idx * 140 + 80}ms` }}>
                          {done && <Check size={13} strokeWidth={2.6} />}
                        </span>
                        <span className={`text-sm leading-none ${done ? "font-bold" : "text-[var(--dim)]"}`}>{t.status[step]}</span>
                      </li>
                    );
                  })}
                </ol>
              )}
              <div className="mt-4 border-t border-[var(--border)] pt-3.5 text-sm">
                {tracked.items.map((i, idx) => (
                  <p key={idx} className="flex justify-between gap-3 py-1"><span>{storedProductName(i.name, lang)} ({i.size}/{colorName(i.color, lang)}) ×{i.qty}</span><span className="font-semibold">{taka(i.price * i.qty)}</span></p>
                ))}
                <p className="flex justify-between py-1 text-[var(--dim)]"><span>{t.deliveryCharge}</span><span>{tracked.deliveryCharge === 0 ? t.free : taka(tracked.deliveryCharge)}</span></p>
                <p className="flex justify-between border-t border-[var(--border)] pt-2.5 font-extrabold"><span>{t.total}</span><span>{taka(tracked.total)}</span></p>
                <p className="mt-2.5 text-xs text-[var(--dim)]">{t.deliveryTo} {storedText(tracked.area, lang)}, {districtName(tracked.district, lang)}</p>
              </div>
            </section>
          )}
        </main>
      ) : (
        <main>
          {/* Hero */}
          <section className="relative">
            <div className="overflow-hidden"><img ref={heroImgRef} src={heroImg} alt={t.heroAlt} className="h-[340px] w-full object-cover object-[center_30%] will-change-transform sm:h-[440px]" style={{ transform: "scale(1.12)" }} /></div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-4 pb-7 text-white">
              <p className="anim-fade-up inline-block rounded-full bg-black/45 px-3 py-1 text-sm font-bold tracking-wide text-[var(--amber)] backdrop-blur-sm">{t.heroBadge}</p>
              <h1 className="anim-fade-up font-display mt-2 max-w-md text-[28px] leading-snug sm:text-4xl sm:leading-tight" style={{ animationDelay: "90ms" }}><span className="block">{t.heroTitle1}</span><span className="block">{t.heroTitle2}</span></h1>
              <p className="anim-fade-up mt-2.5 max-w-md text-sm leading-relaxed text-white/85" style={{ animationDelay: "180ms" }}>{t.heroSub(taka(settings.freeDeliveryThreshold))}</p>
              <a href="#products" className="btn btn-accent anim-fade-up mt-5" style={{ animationDelay: "270ms" }}>
                {t.viewCollection} <ArrowRight size={17} strokeWidth={2.2} />
              </a>
            </div>
          </section>

          {/* Trust strip */}
          <section data-reveal className="mx-auto grid max-w-6xl grid-cols-3 gap-2 px-4 py-5 sm:gap-3" aria-label={t.trustLabel}>
            {t.trust.map((item, i) => {
              const TrustIcon = [Truck, RefreshCcw, ShieldCheck][i] ?? Truck;
              return (
                <div key={item.title} className="flex h-full flex-col items-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-2 py-4 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg)] text-[var(--accent)]"><TrustIcon size={19} strokeWidth={1.8} /></span>
                  <p className="mt-2 text-[13px] font-bold leading-tight">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-tight text-[var(--dim)]">{item.sub}</p>
                </div>
              );
            })}
          </section>

          {/* Search + filters + products */}
          <section id="products" className="mx-auto max-w-6xl scroll-mt-24 px-4">
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--dim)]"><Search size={18} strokeWidth={1.8} /></span>
              <input
                aria-label={t.searchLabel}
                className={`${inputCls} pl-10`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
              />
            </div>
            <div className="mt-3 flex w-full gap-1.5 sm:gap-2" role="tablist" aria-label={t.categoryLabel}>
              {CATEGORIES.map((c) => {
                const label = t.categories[c] ?? c;
                return (
                  <button
                    key={c}
                    type="button"
                    role="tab"
                    aria-selected={category === c}
                    onClick={() => setCategory(c)}
                    style={{ "--chip-grow": label.length + 2 } as CSSProperties}
                    className={`category-chip chip-anim flex h-10 min-w-0 items-center justify-center whitespace-nowrap rounded-full px-0.5 text-center text-[11px] font-bold leading-tight min-[400px]:text-[12.5px] sm:px-4 sm:text-sm ${category === c ? "bg-[var(--ink)] text-white" : "border border-[var(--border)] bg-[var(--surface)]"}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <select aria-label={t.sizeFilter} className={inputCls} value={sizeFilter} onChange={(e) => setSizeFilter(e.target.value)}>
                <option value="">{t.allSizes}</option>
                {SIZES.map((s) => <option key={s} value={s}>{t.size} {s}</option>)}
              </select>
              <select aria-label={t.colorFilter} className={inputCls} value={colorFilter} onChange={(e) => setColorFilter(e.target.value)}>
                <option value="">{t.allColors}</option>
                {allColors.map((c) => <option key={c} value={c}>{colorName(c, lang)}</option>)}
              </select>
              <select aria-label={t.sortLabel} className={inputCls} value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="featured">{t.sortPopular}</option>
                <option value="price-asc">{t.sortPriceAsc}</option>
                <option value="price-desc">{t.sortPriceDesc}</option>
              </select>
              <label className="flex h-12 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-semibold">
                <span className="shrink-0">{t.maxPrice(taka(maxPrice))}</span>
                <input aria-label={t.maxPriceLabel} type="range" min={850} max={2500} step={50} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
              </label>
            </div>

            {shop.isPending ? (
              <p className="py-16 text-center text-sm text-[var(--dim)]">{t.loadingProducts}</p>
            ) : shop.isError ? (
              <div className="py-16 text-center">
                <p className="text-sm font-medium">{t.productsLoadFail}</p>
                <button type="button" onClick={() => shop.refetch()} className="btn btn-primary btn-sm mt-4">{t.retry}</button>
              </div>
            ) : visible.length === 0 ? (
              <p className="py-16 text-center text-sm text-[var(--dim)]">{t.noProductsFilter}</p>
            ) : (
              <div className="mt-5 grid grid-cols-2 items-stretch gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {visible.map((p, idx) => {
                  const lowSizes = SIZES.filter((s) => (p.stock[s] ?? 0) > 0 && (p.stock[s] ?? 0) <= 3);
                  const off = p.comparePrice ? Math.round((1 - p.price / p.comparePrice) * 100) : 0;
                  return (
                    <article key={p.id} className="anim-card card-lift flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]" style={{ animationDelay: `${Math.min(idx, 11) * 55}ms` }}>
                      <button type="button" onClick={() => { setDetail(p); setDetailSize(SIZES.find((s) => (p.stock[s] ?? 0) > 0) ?? "L"); setDetailColor(p.colors[0] ?? ""); }} className="relative block w-full shrink-0" aria-label={t.detailLabel(productName(p, lang))}>
                        <img src={IMAGES[p.imageKey]} alt={productName(p, lang)} className="aspect-[4/5] w-full object-cover object-top" loading="lazy" />
                        {off > 0 && <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-extrabold text-white">-{off}%</span>}
                      </button>
                      <div className="flex flex-1 flex-col p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--accent)]">{t.categories[p.category] ?? p.category}</p>
                        <h2 className="mt-1 line-clamp-2 min-h-[2.6em] text-sm font-bold leading-snug">{productName(p, lang)}</h2>
                        <p className="mt-1 truncate text-[11px] text-[var(--dim)]">{p.colors.map((c) => colorName(c, lang)).join(" · ")}</p>
                        <div className="mt-auto pt-2.5">
                          {lowSizes.length > 0 && <p className="mb-1 text-[11px] font-bold text-red-600">{t.lowStockSizes(lowSizes.join(", "))}</p>}
                          <p className="flex flex-wrap items-baseline gap-x-2">
                            <span className="text-base font-extrabold">{taka(p.price)}</span>
                            {p.comparePrice && <span className="text-xs text-[var(--dim)] line-through">{taka(p.comparePrice)}</span>}
                          </p>
                          <button
                            type="button"
                            onClick={(e) => addToCart(p, SIZES.find((s) => (p.stock[s] ?? 0) > 0) ?? "L", p.colors[0] ?? "", e.currentTarget)}
                            className="btn btn-dark btn-sm btn-block mt-2.5"
                          >
                            {t.addToCart}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Why FROSTLINE */}
          <section data-reveal className="mx-auto mt-12 max-w-6xl px-4">
            <h2 className="font-display text-xl sm:text-2xl">{t.whyTitle}</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">{t.whySub}</p>
            <div className="mt-4 grid grid-cols-2 items-stretch gap-3 lg:grid-cols-4">
              {t.why.map((f, i) => {
                const WhyIcon = [BadgeCheck, ShieldCheck, RefreshCcw, Banknote][i] ?? BadgeCheck;
                return (
                  <div key={f.title} className="flex h-full flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg)] text-[var(--accent)]"><WhyIcon size={19} strokeWidth={1.8} /></span>
                    <p className="mt-2.5 text-sm font-bold leading-snug">{f.title}</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)]">{f.sub}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* About + customer promise */}
          <section data-reveal className="mx-auto mt-12 max-w-6xl px-4">
            <div className="grid gap-3 lg:grid-cols-5">
              <div className="rounded-3xl bg-[var(--ink)] p-5 text-white sm:p-7 lg:col-span-2">
                <h2 className="font-display text-xl sm:text-2xl">{t.aboutTitle}</h2>
                <p className="mt-2.5 text-sm leading-relaxed text-white/85">{t.aboutText}</p>
                <button type="button" onClick={() => openPage("about")} className="btn btn-accent btn-sm mt-5">
                  {t.readMore} <ArrowRight size={15} strokeWidth={2.2} />
                </button>
              </div>
              <div className="lg:col-span-3">
                <h2 className="font-display text-xl sm:text-2xl">{t.promiseTitle}</h2>
                <p className="mt-1 text-sm text-[var(--dim)]">{t.promiseSub}</p>
                <div className="mt-4 grid items-stretch gap-3 sm:grid-cols-3">
                  {t.promises.map((r, i) => {
                    const PromiseIcon = [BadgeCheck, ShieldCheck, RefreshCcw][i] ?? BadgeCheck;
                    return (
                      <div key={r.title} className="flex h-full flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg)] text-[var(--accent)]"><PromiseIcon size={19} strokeWidth={1.8} /></span>
                        <p className="mt-2.5 text-sm font-bold leading-snug">{r.title}</p>
                        <p className="mt-1 flex-1 text-[13px] leading-relaxed text-[var(--dim)]">{r.text}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Size guide + policy summary */}
          <section data-reveal className="mx-auto mt-12 grid max-w-6xl items-stretch gap-3 px-4 sm:grid-cols-2">
            <div className="flex h-full flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
              <h2 className="font-display flex items-center gap-2 text-lg"><Ruler size={19} strokeWidth={1.8} className="text-[var(--accent)]" /> {t.sizeGuide}</h2>
              <table className="mt-3 w-full text-sm">
                <thead><tr className="border-b border-[var(--border)] text-left text-[var(--dim)]"><th className="py-2 pr-2 font-semibold">{t.sizeGuideHead[0]}</th><th className="py-2 pr-2 font-semibold">{t.sizeGuideHead[1]}</th><th className="py-2 font-semibold">{t.sizeGuideHead[2]}</th></tr></thead>
                <tbody>
                  {[["M", 38, 27], ["L", 40, 28], ["XL", 42, 29], ["XXL", 44, 30]].map(([s, chest, len]) => (
                    <tr key={s} className="border-b border-[var(--border)] last:border-0"><td className="py-2 pr-2 font-bold">{s}</td><td className="py-2 pr-2">{chest}</td><td className="py-2">{len}</td></tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--dim)]">{t.sizeGuideNote}</p>
              <button type="button" onClick={() => openPage("sizeGuide")} className="btn btn-ghost mt-auto self-start px-0">
                {t.fullSizeGuide} <ArrowRight size={15} strokeWidth={2.2} />
              </button>
            </div>
            <div className="flex h-full flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
              <h2 className="font-display flex items-center gap-2 text-lg"><Truck size={19} strokeWidth={1.8} className="text-[var(--accent)]" /> {t.policyTitle}</h2>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed">
                {t.policy(...amounts).map((line) => (
                  <li key={line} className="flex gap-2"><Check size={16} strokeWidth={2.2} className="mt-0.5 shrink-0 text-[var(--accent)]" />{line}</li>
                ))}
              </ul>
              <button type="button" onClick={() => openPage("returns")} className="btn btn-ghost mt-auto self-start px-0">
                {t.viewPolicies} <ArrowRight size={15} strokeWidth={2.2} />
              </button>
            </div>
          </section>

          {/* Newsletter */}
          <section data-reveal className="mx-auto mt-12 max-w-6xl px-4 pb-14">
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7">
              <div className="grid items-center gap-4 lg:grid-cols-2">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl">{t.newsletterTitle}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{t.newsletterSub}</p>
                </div>
                <div>
                  <div className="flex flex-col gap-2.5 min-[420px]:flex-row">
                    <input
                      aria-label={t.mobile.replace(" *", "")}
                      className={inputCls}
                      value={newsletterPhone}
                      onChange={(e) => setNewsletterPhone(e.target.value.replace(/[^\d]/g, "").slice(0, 11))}
                      placeholder="01XXXXXXXXX"
                      inputMode="tel"
                    />
                    <button
                      type="button"
                      disabled={sendMessage.isPending}
                      onClick={() => {
                        if (!phoneOk(newsletterPhone)) { setNewsletterMsg(t.newsletterInvalid); return; }
                        sendMessage.mutate(
                          { name: "Newsletter", phone: newsletterPhone.trim(), message: "Offer updates subscription" },
                          { onSuccess: () => { setNewsletterMsg(t.newsletterSuccess); setNewsletterPhone(""); }, onError: () => setNewsletterMsg(t.newsletterInvalid) },
                        );
                      }}
                      className="btn btn-primary shrink-0"
                    >
                      {t.newsletterBtn}
                    </button>
                  </div>
                  {newsletterMsg && <p role="status" className="mt-2.5 text-sm font-medium">{newsletterMsg}</p>}
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {view !== "admin" && (
        <Footer t={t} onPage={openPage} onCategory={(c) => goShop(c)} onTrack={() => { setView("track"); window.scrollTo({ top: 0 }); }} onAdmin={() => { setView("admin"); window.scrollTo({ top: 0 }); }} onHome={goHome} />
      )}

      {/* Product detail sheet */}
      {detail && (
        <div className="anim-fade fixed inset-0 z-40 flex items-end bg-black/55 sm:items-center sm:justify-center" role="dialog" aria-modal="true" aria-label={productName(detail, lang)}>
          <div className="anim-sheet max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-[var(--surface)] pb-safe sm:max-w-lg sm:rounded-3xl">
            <div className="relative">
              <img key={detailColor} src={IMAGES[detail.imageKey]} alt={productName(detail, lang)} className="anim-img-swap max-h-[46vh] w-full object-cover object-top" />
              <button type="button" aria-label={t.close} onClick={() => setDetail(null)} className="icon-btn absolute right-3 top-3 !bg-black/55 text-white">
                <X size={18} strokeWidth={2} />
              </button>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--accent)]">{t.categories[detail.category] ?? detail.category} · {productFabric(detail, lang)}</p>
              <h2 className="font-display mt-1.5 text-xl">{productName(detail, lang)}</h2>
              <p className="mt-1.5 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold">{taka(detail.price)}</span>
                {detail.comparePrice && <span className="text-sm text-[var(--dim)] line-through">{taka(detail.comparePrice)}</span>}
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--dim)]">{productDesc(detail, lang)}</p>

              <p className="mt-5 text-sm font-bold">{t.colorLabel(colorName(detailColor, lang))}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {detail.colors.map((c) => (
                  <button key={c} type="button" onClick={() => setDetailColor(c)} aria-pressed={detailColor === c} className={`chip-anim flex h-10 items-center rounded-full px-4 text-sm font-semibold ${detailColor === c ? "scale-105 bg-[var(--ink)] text-white shadow-md" : "border border-[var(--border)]"}`}>
                    {colorName(c, lang)}
                  </button>
                ))}
              </div>

              <p className="mt-5 text-sm font-bold">{t.chooseSize}</p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {SIZES.map((s) => {
                  const left = detail.stock[s] ?? 0;
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={left <= 0}
                      onClick={() => setDetailSize(s)}
                      aria-pressed={detailSize === s}
                      className={`chip-anim rounded-xl border px-1 py-2.5 text-sm font-bold ${detailSize === s ? "scale-[1.04] border-[var(--accent)] bg-[var(--accent)] text-white shadow-lg" : "border-[var(--border)]"} ${left <= 0 ? "opacity-40 line-through" : ""}`}
                    >
                      {s}
                      <span className="mt-0.5 block text-[10px] font-medium leading-none">{left <= 0 ? t.stockOut : left <= 3 ? t.onlyLeft(left) : t.inStock}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 grid grid-cols-2 gap-2.5">
                <button type="button" onClick={(e) => { addToCart(detail, detailSize, detailColor, e.currentTarget); setDetail(null); }} className="btn btn-outline-ink">
                  {t.addToCart}
                </button>
                <button
                  type="button"
                  onClick={() => { addToCart(detail, detailSize, detailColor); clearToast(); setDetail(null); setView("checkout"); window.scrollTo({ top: 0 }); }}
                  className="btn btn-primary"
                >
                  {t.orderNow}
                </button>
              </div>
              <p className="mt-4 flex items-center justify-center gap-5 text-xs font-medium text-[var(--dim)]">
                <span className="flex items-center gap-1.5"><Truck size={15} strokeWidth={1.8} /> {t.codShort}</span>
                <span className="flex items-center gap-1.5"><RefreshCcw size={15} strokeWidth={1.8} /> {t.exchangeShort}</span>
                <span className="flex items-center gap-1.5"><PaymentMark kind="bkash" height={16} /> bKash</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Cart drawer */}
      {cartOpen && (
        <div className="anim-fade fixed inset-0 z-40 bg-black/55" role="dialog" aria-modal="true" aria-label={t.cart}>
          <div className="anim-drawer absolute bottom-0 right-0 top-0 flex w-full max-w-md flex-col bg-[var(--surface)] pb-safe">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3 pt-safe">
              <h2 className="font-display text-lg">{t.yourCart(cart.reduce((s, i) => s + i.qty, 0))}</h2>
              <button type="button" aria-label={t.closeCart} onClick={() => setCartOpen(false)} className="icon-btn">
                <X size={20} strokeWidth={2} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4">
              {cartDetailed.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag size={36} strokeWidth={1.5} className="mx-auto text-[var(--dim)]" />
                  <p className="mt-3 text-sm text-[var(--dim)]">{t.cartEmpty}</p>
                  <button type="button" onClick={() => setCartOpen(false)} className="btn btn-dark btn-sm mt-4">{t.shopNow}</button>
                </div>
              ) : (
                <>
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs font-semibold">
                      <span>{subtotal - discount >= settings.freeDeliveryThreshold ? t.freeDeliveryGot : t.freeDeliveryMore(taka(settings.freeDeliveryThreshold - (subtotal - discount)))}</span>
                      <span>{freeProgress}%</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--border)]">
                      <div className="progress-anim h-full rounded-full bg-[var(--accent)]" style={{ width: `${freeProgress}%` }} />
                    </div>
                  </div>
                  <div className="mt-2">
                    {cartDetailed.map((i) => (
                      <div key={`${i.productId}-${i.size}-${i.color}`} className="flex gap-3 border-b border-[var(--border)] py-3.5 last:border-0">
                        <img src={IMAGES[i.product.imageKey]} alt={productName(i.product, lang)} className="h-16 w-14 shrink-0 rounded-lg object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold">{productName(i.product, lang)}</p>
                          <p className="mt-0.5 text-xs text-[var(--dim)]">{t.size} {i.size} · {colorName(i.color, lang)}</p>
                          <div className="mt-2 flex items-center gap-2">
                            <button type="button" aria-label={t.decreaseQty} onClick={() => setCart((prev) => prev.map((x) => (x.productId === i.productId && x.size === i.size && x.color === i.color ? { ...x, qty: x.qty - 1 } : x)).filter((x) => x.qty > 0))} className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)]">
                              <Minus size={14} strokeWidth={2} />
                            </button>
                            <span className="min-w-5 text-center text-sm font-bold">{i.qty}</span>
                            <button type="button" aria-label={t.increaseQty} onClick={() => setCart((prev) => prev.map((x) => (x.productId === i.productId && x.size === i.size && x.color === i.color ? { ...x, qty: Math.min(10, x.qty + 1) } : x)))} className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)]">
                              <Plus size={14} strokeWidth={2} />
                            </button>
                            <button type="button" onClick={() => setCart((prev) => prev.filter((x) => !(x.productId === i.productId && x.size === i.size && x.color === i.color)))} className="ml-1 flex h-8 items-center px-1 text-xs font-bold text-red-600">
                              {t.remove}
                            </button>
                          </div>
                        </div>
                        <p className="shrink-0 text-sm font-extrabold">{taka(i.product.price * i.qty)}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 rounded-2xl bg-[var(--bg)] p-4">
                    <p className="flex items-center gap-1.5 text-sm font-bold"><Tag size={16} strokeWidth={1.8} /> {t.couponCode}</p>
                    <p className="mt-1 text-xs text-[var(--dim)]">{t.couponHintPre}<strong>WINTER10</strong>{t.couponHintMid}<strong>SHIPFREE</strong>{t.couponHintPost}</p>
                    <div className="mt-2.5 flex gap-2">
                      <input name="coupon" aria-label={t.couponCode} className={inputCls} value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder={t.couponPlaceholder} />
                      <button type="button" onClick={applyCoupon} className="btn btn-dark shrink-0">{t.apply}</button>
                    </div>
                    {couponMsg && <p role="status" className="mt-2.5 text-xs font-semibold">{couponMsg}</p>}
                  </div>
                  <dl className="mt-4 space-y-1.5 text-sm">
                    <div className="flex justify-between"><dt className="text-[var(--dim)]">{t.subtotal}</dt><dd className="font-semibold">{taka(subtotal)}</dd></div>
                    {discount > 0 && <div className="flex justify-between text-green-600"><dt>{t.couponDiscountShort}</dt><dd className="font-semibold">−{taka(discount)}</dd></div>}
                    <div className="flex justify-between"><dt className="text-[var(--dim)]">{t.deliveryByDistrict}</dt><dd className="font-semibold">{deliveryCharge === 0 ? t.free : taka(deliveryCharge)}</dd></div>
                    <div className="flex justify-between border-t border-[var(--border)] pt-2.5 text-base font-extrabold"><dt>{t.total}</dt><dd><AnimatedTaka value={total} /></dd></div>
                  </dl>
                </>
              )}
            </div>
            {cartDetailed.length > 0 && (
              <div className="border-t border-[var(--border)] px-4 py-3.5">
                <button type="button" onClick={() => { setCartOpen(false); setView("checkout"); window.scrollTo({ top: 0 }); }} className="btn btn-primary btn-block">
                  {t.orderBtn(taka(total))}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          style={{ top: toastTop }}
          className={`${toastOut ? "anim-toast-out" : "anim-toast"} pointer-events-none fixed left-1/2 z-[35] flex max-w-[calc(100vw-2rem)] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[var(--ink)] px-4 py-2.5 text-center text-sm font-bold text-white shadow-lg`}
        >
          <Check size={16} strokeWidth={2.4} className="shrink-0 text-[var(--amber)]" /> {toast}
        </div>
      )}
    </div>
  );
}

function Footer({ t, onPage, onCategory, onTrack, onAdmin, onHome }: {
  t: Strings;
  onPage: (key: PageKey) => void;
  onCategory: (cat: string) => void;
  onTrack: () => void;
  onAdmin: () => void;
  onHome: () => void;
}) {
  const heading = "text-sm font-extrabold uppercase tracking-wide";
  const link = "footer-link text-sm text-[var(--dim)]";
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-8 px-4 py-10 lg:grid-cols-5">
        <div className="col-span-2 lg:col-span-2">
          <button type="button" onClick={onHome} className="text-left leading-none" aria-label={t.homeLabel}>
            <span className="block text-xl font-extrabold tracking-[0.18em]">FROSTLINE</span>
            <span className="mt-1 block text-[11px] font-medium text-[var(--dim)]">{t.logoSub}</span>
          </button>
          <p className="mt-3.5 max-w-sm text-sm leading-relaxed text-[var(--dim)]">{t.footerAbout}</p>
          <div className="mt-4 flex items-center gap-2.5">
            <button type="button" onClick={() => onPage("contact")} aria-label={`WhatsApp — ${t.navContact}`} className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-white">
              <BrandIcon icon={siWhatsapp} size={20} />
            </button>
            <button type="button" onClick={() => onPage("contact")} aria-label={`Facebook — ${t.navContact}`} className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-white">
              <BrandIcon icon={siFacebook} size={20} />
            </button>
            <button type="button" onClick={() => onPage("contact")} aria-label={`Instagram — ${t.navContact}`} className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-white">
              <BrandIcon icon={siInstagram} size={20} />
            </button>
            <button type="button" onClick={() => onPage("contact")} aria-label={`YouTube — ${t.navContact}`} className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-white">
              <BrandIcon icon={siYoutube} size={20} />
            </button>
          </div>
        </div>
        <nav aria-label={t.footerShop}>
          <h3 className={heading}>{t.footerShop}</h3>
          <ul className="mt-3 space-y-1">
            {CATEGORIES.slice(1).map((c) => (
              <li key={c}><button type="button" onClick={() => onCategory(c)} className={link}>{t.categories[c] ?? c}</button></li>
            ))}
            <li><button type="button" onClick={() => onPage("sizeGuide")} className={link}>{t.sizeGuide}</button></li>
          </ul>
        </nav>
        <nav aria-label={t.footerCare}>
          <h3 className={heading}>{t.footerCare}</h3>
          <ul className="mt-3 space-y-1">
            <li><button type="button" onClick={onTrack} className={link}>{t.tracking}</button></li>
            <li><button type="button" onClick={() => onPage("returns")} className={link}>{t.pages("", "", "").returns.title}</button></li>
            <li><button type="button" onClick={() => onPage("delivery")} className={link}>{t.pages("", "", "").delivery.title}</button></li>
            <li><button type="button" onClick={() => onPage("faq")} className={link}>{t.navFaq}</button></li>
            <li><button type="button" onClick={() => onPage("contact")} className={link}>{t.navContact}</button></li>
          </ul>
        </nav>
        <nav aria-label={t.footerPolicies} className="col-span-2 lg:col-span-1">
          <h3 className={heading}>{t.footerPolicies}</h3>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 lg:block lg:space-y-1">
            <li><button type="button" onClick={() => onPage("refund")} className={link}>{t.pages("", "", "").refund.title}</button></li>
            <li><button type="button" onClick={() => onPage("privacy")} className={link}>{t.pages("", "", "").privacy.title}</button></li>
            <li><button type="button" onClick={() => onPage("terms")} className={link}>{t.pages("", "", "").terms.title}</button></li>
            <li><button type="button" onClick={() => onPage("about")} className={link}>{t.navAbout}</button></li>
          </ul>
          <p className="mt-4 flex items-center gap-1.5 text-sm text-[var(--dim)]"><MapPin size={15} strokeWidth={1.8} className="shrink-0" /> {t.addressLine}</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[var(--dim)]"><Clock size={15} strokeWidth={1.8} className="shrink-0" /> {t.supportHours}</p>
        </nav>
      </div>
      <div className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 pb-safe sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wide text-[var(--dim)]">{t.paymentMethods}</span>
            <span className="flex items-center gap-2">
              <span className="flex h-9 w-12 items-center justify-center rounded-lg border border-[var(--border)] bg-white"><PaymentMark kind="bkash" height={18} /></span>
              <span className="flex h-9 w-12 items-center justify-center rounded-lg border border-[var(--border)] bg-white"><PaymentMark kind="nagad" height={20} /></span>
              <span className="flex h-9 w-12 items-center justify-center rounded-lg border border-[var(--border)] bg-white"><PaymentMark kind="rocket" height={18} /></span>
              <span className="flex h-9 w-12 items-center justify-center rounded-lg border border-[var(--border)] bg-white" title={t.codLabel}><Banknote size={20} strokeWidth={1.8} className="text-green-700" /></span>
            </span>
          </div>
          <p className="flex items-center gap-4 text-xs text-[var(--dim)]">
            <span>{t.copyright}</span>
            <button type="button" onClick={onAdmin} className="font-semibold underline-offset-2 hover:underline">{t.admin}</button>
          </p>
        </div>
      </div>
    </footer>
  );
}

function InfoPage({ pageKey, t, amounts, onBack, onPage, contact, setContact, contactMsg, setContactMsg, sendMessage }: {
  pageKey: PageKey;
  t: Strings;
  amounts: [string, string, string];
  onBack: () => void;
  onPage: (key: PageKey) => void;
  contact: { name: string; phone: string; message: string };
  setContact: (c: { name: string; phone: string; message: string }) => void;
  contactMsg: string;
  setContactMsg: (m: string) => void;
  sendMessage: { mutate: (args: { name: string; phone: string; message: string }, opts?: { onSuccess?: () => void; onError?: () => void }) => void; isPending: boolean };
}) {
  const pages = t.pages(...amounts);
  const faq = t.faq(...amounts);
  const isFaq = pageKey === "faq";
  const isContact = pageKey === "contact";
  const page = !isFaq && !isContact ? pages[pageKey as keyof typeof pages] : null;
  const title = isFaq ? faq.title : isContact ? t.contact.title : page?.title ?? "";
  const intro = isFaq ? faq.intro : isContact ? t.contact.intro : page?.intro ?? "";

  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-6">
      <button type="button" onClick={onBack} className="btn btn-ghost -ml-3 mb-2">
        <ChevronLeft size={17} strokeWidth={2} /> {t.backToShop}
      </button>
      <h1 className="font-display text-2xl sm:text-3xl">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{intro}</p>

      {pageKey === "sizeGuide" && (
        <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-[var(--border)] text-left text-[var(--dim)]"><th className="py-2 pr-2 font-semibold">{t.sizeGuideHead[0]}</th><th className="py-2 pr-2 font-semibold">{t.sizeGuideHead[1]}</th><th className="py-2 font-semibold">{t.sizeGuideHead[2]}</th></tr></thead>
            <tbody>
              {[["M", 38, 27], ["L", 40, 28], ["XL", 42, 29], ["XXL", 44, 30]].map(([s, chest, len]) => (
                <tr key={s} className="border-b border-[var(--border)] last:border-0"><td className="py-2.5 pr-2 font-bold">{s}</td><td className="py-2.5 pr-2">{chest}</td><td className="py-2.5">{len}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {page && (
        <div className="mt-6 space-y-4">
          {page.sections.map((sec) => (
            <section key={sec.h} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
              <h2 className="font-display text-base sm:text-lg">{sec.h}</h2>
              <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[var(--dim)]">
                {sec.lines.map((line) => (
                  <li key={line} className="flex gap-2"><Check size={16} strokeWidth={2.2} className="mt-0.5 shrink-0 text-[var(--accent)]" /><span>{line}</span></li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {isFaq && (
        <div className="mt-6 space-y-2.5">
          {faq.items.map((item) => (
            <details key={item.q} className="faq rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
              <summary className="flex items-center justify-between gap-3 px-4 py-3.5 text-sm font-bold sm:px-5">
                {item.q}
                <ChevronDown size={18} strokeWidth={2} className="faq-chevron shrink-0 text-[var(--dim)]" />
              </summary>
              <p className="px-4 pb-4 text-sm leading-relaxed text-[var(--dim)] sm:px-5">{item.a}</p>
            </details>
          ))}
        </div>
      )}

      {isContact && (
        <div className="mt-6 grid gap-4 sm:grid-cols-5">
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:col-span-3 sm:p-5" aria-label={t.contact.title}>
            <div className="space-y-4">
              <div>
                <label htmlFor="ct-name" className={labelCls}>{t.contact.name}</label>
                <input name="name" id="ct-name" className={inputCls} value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} placeholder={t.contact.namePlaceholder} autoComplete="name" />
              </div>
              <div>
                <label htmlFor="ct-phone" className={labelCls}>{t.mobile.replace(" *", "")}</label>
                <input id="ct-phone" className={inputCls} value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value.replace(/[^\d]/g, "").slice(0, 11) })} placeholder="01XXXXXXXXX" inputMode="tel" autoComplete="tel" />
              </div>
              <div>
                <label htmlFor="ct-message" className={labelCls}>{t.contact.message}</label>
                <textarea name="message" id="ct-message" className={textareaCls} rows={4} value={contact.message} onChange={(e) => setContact({ ...contact, message: e.target.value })} placeholder={t.contact.messagePlaceholder} />
              </div>
              {contactMsg && <p role="status" className="rounded-xl bg-[var(--bg)] px-4 py-3 text-sm font-medium">{contactMsg}</p>}
              <button
                type="button"
                disabled={sendMessage.isPending}
                onClick={() => {
                  if (contact.name.trim().length < 2 || !phoneOk(contact.phone) || contact.message.trim().length < 2) {
                    setContactMsg(t.contact.invalid);
                    return;
                  }
                  sendMessage.mutate(
                    { name: contact.name.trim(), phone: contact.phone.trim(), message: contact.message.trim() },
                    { onSuccess: () => { setContactMsg(t.contact.success); setContact({ name: "", phone: "", message: "" }); }, onError: () => setContactMsg(t.contact.fail) },
                  );
                }}
                className="btn btn-primary btn-block"
              >
                {sendMessage.isPending ? t.contact.sending : t.contact.send}
              </button>
            </div>
          </section>
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:col-span-2 sm:p-5" aria-label={t.contact.infoTitle}>
            <h2 className="font-display text-base">{t.contact.infoTitle}</h2>
            <p className="mt-3 flex items-center gap-2 text-sm"><MapPin size={16} strokeWidth={1.8} className="shrink-0 text-[var(--accent)]" /> {t.addressLine}</p>
            <p className="mt-2 flex items-center gap-2 text-sm"><Clock size={16} strokeWidth={1.8} className="shrink-0 text-[var(--accent)]" /> {t.supportHours}</p>
            <p className="mt-4 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">{t.paymentMethods}</p>
            <div className="mt-2"><PaymentRow t={t} compact /></div>
            <div className="mt-4 flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-white"><BrandIcon icon={siWhatsapp} size={20} /></span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-white"><BrandIcon icon={siFacebook} size={20} /></span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-white"><BrandIcon icon={siInstagram} size={20} /></span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-white"><BrandIcon icon={siYoutube} size={20} /></span>
            </div>
          </section>
        </div>
      )}

      {!isContact && (
        <div className="mt-8 flex flex-wrap gap-2.5">
          <button type="button" onClick={() => onPage("faq")} className="btn btn-outline btn-sm">{t.navFaq}</button>
          <button type="button" onClick={() => onPage("contact")} className="btn btn-outline btn-sm">{t.navContact}</button>
          <button type="button" onClick={onBack} className="btn btn-dark btn-sm">{t.shopNow}</button>
        </div>
      )}
    </main>
  );
}

function AdminPanel({ onBack, lang, t }: { onBack: () => void; lang: Lang; t: Strings }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"dashboard" | "orders" | "incomplete" | "products" | "messages" | "settings">("dashboard");
  const [statusFilter, setStatusFilter] = useState("");
  const [invoice, setInvoice] = useState<Order | null>(null);
  const [notice, setNotice] = useState("");
  const [authForm, setAuthForm] = useState({ email: "", password: "", name: "" });
  const [authMode, setAuthMode] = useState<"signIn" | "signUp">("signIn");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const admin = useQuery({ queryKey: ["admin"], queryFn: () => api.adminData({}) });
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin"] });
    queryClient.invalidateQueries({ queryKey: ["shop"] });
  };

  const setStatus = useMutation({
    mutationFn: (args: { orderId: number; status: Order["status"] }) => api.updateOrderStatus(args),
    onSuccess: (res) => { invalidate(); setNotice(res.ok ? t.statusUpdated : t.statusOwnerOnly); },
    onError: () => setNotice(t.statusFail),
  });

  const adminInputCls =
    "h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] outline-none transition-colors focus:border-[var(--accent)]";

  const data = admin.data;
  const orders = (data?.orders ?? []).filter((o) => !statusFilter || o.status === statusFilter);

  const waLink = (o: Order) => {
    const msg = t.waConfirmMsg(personName(o.customerName, lang), o.orderNo, o.items.map((i) => `${storedProductName(i.name, lang)} ${i.size}`).join(", "), taka(o.total));
    return `https://wa.me/88${o.phone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-6">
      <button type="button" onClick={onBack} className="btn btn-ghost -ml-3 mb-2">
        <ChevronLeft size={17} strokeWidth={2} /> {t.backToShop}
      </button>
      <h1 className="font-display text-2xl sm:text-3xl">{t.adminTitle}</h1>
      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">{t.adminSub}</p>

      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label={t.adminTabsLabel}>
        {([
          ["dashboard", t.tabDashboard],
          ["orders", t.tabOrders(data?.orders.length ?? 0)],
          ["incomplete", t.tabIncomplete(data?.incomplete.length ?? 0)],
          ["products", t.tabProducts],
          ["messages", t.tabMessages(data?.messages.length ?? 0)],
          ["settings", t.tabSettings],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`flex h-10 shrink-0 items-center rounded-full px-4 text-sm font-bold ${tab === key ? "bg-[var(--ink)] text-white" : "border border-[var(--border)] bg-[var(--surface)]"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {data?.readOnly && (
        <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
          <p className="flex items-start gap-2 text-sm font-medium text-amber-900">
            <ShieldCheck size={17} strokeWidth={1.8} className="mt-0.5 shrink-0" /> {t.restrictedNote}
          </p>
          {data.signedInEmail ? (
            <div className="mt-4">
              <p className="text-sm text-[var(--dim)]">
                {lang === "bn" ? "সাইন ইন করা আছে: " : "Signed in as "}
                <span className="font-bold text-[var(--text)]">{data.signedInEmail}</span>
              </p>
              {data.canClaim ? (
                <button
                  type="button"
                  disabled={authBusy}
                  className="btn btn-primary mt-3"
                  onClick={async () => {
                    setAuthBusy(true); setAuthError("");
                    try {
                      const res = await auth.claimAdmin();
                      if (!res.ok) setAuthError(lang === "bn" ? "অ্যাডমিন দাবি করা যায়নি।" : "Could not claim admin access.");
                      invalidate();
                    } catch { setAuthError(lang === "bn" ? "কিছু ভুল হয়েছে, আবার চেষ্টা করুন।" : "Something went wrong, please retry."); }
                    setAuthBusy(false);
                  }}
                >
                  {lang === "bn" ? "আমিই মালিক — অ্যাডমিন অ্যাক্সেস নিন" : "I am the owner — claim admin access"}
                </button>
              ) : (
                <p className="mt-2 text-sm text-[var(--dim)]">
                  {lang === "bn" ? "এই অ্যাকাউন্টের অ্যাডমিন অনুমতি নেই।" : "This account does not have admin access."}
                </p>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-sm mt-3"
                onClick={async () => { await auth.signOut(); invalidate(); }}
              >
                {lang === "bn" ? "সাইন আউট" : "Sign out"}
              </button>
            </div>
          ) : (
            <form
              className="mt-4 grid gap-3 sm:max-w-md"
              onSubmit={async (e) => {
                e.preventDefault();
                setAuthBusy(true); setAuthError("");
                try {
                  if (authMode === "signUp") {
                    await auth.signUp(authForm.email.trim(), authForm.password, authForm.name.trim() || "Owner");
                  } else {
                    await auth.signIn(authForm.email.trim(), authForm.password);
                  }
                  invalidate();
                } catch (err) {
                  setAuthError(err instanceof Error ? err.message : (lang === "bn" ? "সাইন ইন হয়নি। ইমেইল/পাসওয়ার্ড মিলিয়ে দেখুন।" : "Sign-in failed. Check email and password."));
                }
                setAuthBusy(false);
              }}
            >
              {authMode === "signUp" && (
                <input className={adminInputCls} value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} placeholder={lang === "bn" ? "আপনার নাম" : "Your name"} autoComplete="name" />
              )}
              <input className={adminInputCls} type="email" required value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} placeholder="Email" autoComplete="email" />
              <input className={adminInputCls} type="password" required minLength={8} value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} placeholder={lang === "bn" ? "পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)" : "Password (at least 8 characters)"} autoComplete={authMode === "signUp" ? "new-password" : "current-password"} />
              {authError && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{authError}</p>}
              <button type="submit" disabled={authBusy} className="btn btn-primary">
                {authMode === "signUp"
                  ? (lang === "bn" ? "মালিকের অ্যাকাউন্ট খুলুন" : "Create owner account")
                  : (lang === "bn" ? "সাইন ইন করুন" : "Sign in")}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setAuthMode(authMode === "signIn" ? "signUp" : "signIn"); setAuthError(""); }}>
                {authMode === "signIn"
                  ? (lang === "bn" ? "প্রথমবার? মালিকের অ্যাকাউন্ট খুলুন" : "First time? Create the owner account")
                  : (lang === "bn" ? "অ্যাকাউন্ট আছে? সাইন ইন করুন" : "Already have an account? Sign in")}
              </button>
            </form>
          )}
        </div>
      )}
      {data && !data.readOnly && data.signedInEmail && (
        <p className="mt-3 text-sm text-[var(--dim)]">
          {lang === "bn" ? "সাইন ইন: " : "Signed in: "}
          <span className="font-bold text-[var(--text)]">{data.signedInEmail}</span>{" "}
          <button type="button" className="btn btn-ghost btn-sm" onClick={async () => { await auth.signOut(); invalidate(); }}>
            {lang === "bn" ? "সাইন আউট" : "Sign out"}
          </button>
        </p>
      )}
      {notice && <p role="status" className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800">{notice}</p>}

      {admin.isPending ? (
        <p className="py-16 text-center text-sm text-[var(--dim)]">{t.adminLoading}</p>
      ) : admin.isError || !data ? (
        <div className="py-16 text-center">
          <p className="text-sm font-medium">{t.dataLoadFail}</p>
          <button type="button" onClick={() => admin.refetch()} className="btn btn-primary btn-sm mt-4">{t.retry}</button>
        </div>
      ) : tab === "dashboard" ? (
        <div className="mt-5">
          <div className="grid grid-cols-2 items-stretch gap-3 lg:grid-cols-4">
            {[
              { label: t.todayOrders, value: String(data.stats.todayOrders) },
              { label: t.todaySales, value: taka(data.stats.todaySales) },
              { label: t.totalOrders, value: String(data.stats.totalOrders) },
              { label: t.returns, value: String(data.stats.returns) },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <p className="text-xs font-semibold text-[var(--dim)]">{s.label}</p>
                <p className="mt-1.5 text-2xl font-extrabold">{s.value}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 grid items-stretch gap-3 lg:grid-cols-2">
            <section className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5" aria-label={t.recentOrders}>
              <h2 className="font-display text-base">{t.recentOrders}</h2>
              {data.orders.length === 0 && <p className="mt-3 text-sm text-[var(--dim)]">{t.noOrdersYet}</p>}
              {data.orders.slice(0, 5).map((o) => (
                <div key={o.id} className="flex items-center justify-between gap-3 border-b border-[var(--border)] py-2.5 text-sm last:border-0">
                  <div className="min-w-0">
                    <p className="truncate font-bold">{personName(o.customerName, lang)}</p>
                    <p className="text-xs text-[var(--dim)]">{o.orderNo} · {districtName(o.district, lang)}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-extrabold">{taka(o.total)}</p>
                    <p className="text-xs text-[var(--dim)]">{t.status[o.status]}</p>
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => setTab("orders")} className="btn btn-ghost mt-auto self-start px-0">{t.viewAllOrders}</button>
            </section>
            <section className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5" aria-label={t.lowStockTitle}>
              <h2 className="font-display flex items-center gap-1.5 text-base"><TriangleAlert size={17} strokeWidth={1.8} className="text-red-600" /> {t.lowStockTitle}</h2>
              {data.stats.lowStock.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--dim)]">{t.noLowStock}</p>
              ) : (
                data.stats.lowStock.map((l, idx) => (
                  <p key={idx} className="flex items-center justify-between gap-3 border-b border-[var(--border)] py-2 text-sm last:border-0">
                    <span>{storedProductName(l.name, lang)} · {t.size} {l.size}</span>
                    <strong className={l.left === 0 ? "text-red-600" : "text-amber-600"}>{l.left === 0 ? t.stockOut : t.stockLeft(l.left)}</strong>
                  </p>
                ))
              )}
              <button type="button" onClick={() => setTab("products")} className="btn btn-ghost mt-auto self-start px-0">{t.updateStock}</button>
            </section>
          </div>
        </div>
      ) : tab === "orders" ? (
        <div className="mt-5">
          <select aria-label={t.statusFilter} className={`${adminInputCls} max-w-xs`} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">{t.allStatuses}</option>
            {Object.entries(t.status).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <div className="mt-4 space-y-3">
            {orders.length === 0 && <p className="py-12 text-center text-sm text-[var(--dim)]">{t.noOrdersStatus}</p>}
            {orders.map((o) => (
              <article key={o.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-extrabold">{o.orderNo}</p>
                  <span className="ml-auto text-sm font-extrabold">{taka(o.total)}</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold">{personName(o.customerName, lang)} · {o.phone}</p>
                <p className="text-sm text-[var(--dim)]">{storedText(o.address, lang)} ({storedText(o.area, lang)}, {districtName(o.district, lang)})</p>
                <p className="mt-1.5 text-sm">{o.items.map((i) => `${storedProductName(i.name, lang)} (${i.size}/${colorName(i.color, lang)}) ×${i.qty}`).join(" · ")}</p>
                <p className="mt-1.5 text-xs text-[var(--dim)]">
                  {new Date(o.createdAt).toLocaleString(t.locale, { timeZone: "Asia/Dhaka" })} · {t.deliveryWord} {o.deliveryCharge === 0 ? t.free : taka(o.deliveryCharge)}
                  {o.advanceAmount > 0 && ` · ${t.bkashAdvanceWord} ${taka(o.advanceAmount)}${o.advanceTrxid ? ` (TrxID: ${o.advanceTrxid})` : ` ${t.noTrxid}`}`}
                  {o.coupon && ` · ${t.couponWord} ${o.coupon}`}
                </p>
                {o.riskFlags.length > 0 && (
                  <div className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    <p className="flex items-center gap-1.5 font-bold"><TriangleAlert size={14} strokeWidth={1.8} /> {t.riskTitle}</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">{o.riskFlags.map((f) => <li key={f}>{riskFlag(f, lang)}</li>)}</ul>
                  </div>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <label className="text-xs font-bold" htmlFor={`status-${o.id}`}>{t.statusLabel}</label>
                  <select
                    id={`status-${o.id}`}
                    className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm font-semibold"
                    value={o.status}
                    disabled={data.readOnly}
                    onChange={(e) => setStatus.mutate({ orderId: o.id, status: e.target.value as Order["status"] })}
                  >
                    {Object.entries(t.status).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <a href={waLink(o)} target="_blank" rel="noreferrer" className="btn btn-sm !bg-[#25d366]/15 font-bold text-green-800">
                    <WhatsAppIcon size={17} /> {t.whatsappConfirm}
                  </a>
                  <button type="button" onClick={() => setInvoice(o)} className="btn btn-outline btn-sm">
                    {t.invoice}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : tab === "incomplete" ? (
        <div className="mt-5 space-y-3">
          <p className="text-sm leading-relaxed text-[var(--dim)]">{t.incompleteNote}</p>
          {data.incomplete.length === 0 && <p className="py-12 text-center text-sm text-[var(--dim)]">{t.noIncomplete}</p>}
          {data.incomplete.map((r) => (
            <article key={r.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold">{r.customerName ? personName(r.customerName, lang) : t.noName}</p>
                <p className="text-sm text-[var(--dim)]">{r.phone}</p>
                <span className="ml-auto text-sm font-extrabold">{taka(r.cartTotal)}</span>
              </div>
              <p className="mt-1.5 text-sm">{r.cartSummary ? storedText(r.cartSummary, lang) : t.noCartInfo}</p>
              <p className="mt-0.5 text-xs text-[var(--dim)]">
                {[storedText(r.area, lang), districtName(r.district, lang)].filter(Boolean).join(", ") || t.noDistrict} · {new Date(r.updatedAt).toLocaleString(t.locale, { timeZone: "Asia/Dhaka" })}
              </p>
              <a
                href={`https://wa.me/88${r.phone}?text=${encodeURIComponent(t.waFollowupMsg)}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-sm mt-3 !bg-[#25d366]/15 font-bold text-green-800"
              >
                <WhatsAppIcon size={17} /> {t.whatsappFollowup}
              </a>
            </article>
          ))}
        </div>
      ) : tab === "products" ? (
        <div className="mt-5 space-y-3">
          {data.products.map((p) => (
            <ProductAdminRow key={p.id} product={p} lang={lang} t={t} readOnly={data.readOnly} onSaved={() => { invalidate(); setNotice(t.productUpdated(productName(p, lang))); }} />
          ))}
        </div>
      ) : tab === "messages" ? (
        <div className="mt-5 space-y-3">
          <p className="text-sm leading-relaxed text-[var(--dim)]">{t.messagesNote}</p>
          {data.messages.length === 0 && <p className="py-12 text-center text-sm text-[var(--dim)]">{t.noMessages}</p>}
          {data.messages.map((m) => (
            <article key={m.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold">{m.name}</p>
                <p className="text-sm text-[var(--dim)]">{m.phone} · {new Date(m.createdAt).toLocaleString(t.locale, { timeZone: "Asia/Dhaka" })}</p>
                <a href={`https://wa.me/88${m.phone}`} target="_blank" rel="noreferrer" className="btn btn-sm ml-auto !bg-[#25d366]/15 font-bold text-green-800">
                  <WhatsAppIcon size={17} /> WhatsApp
                </a>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{m.message}</p>
            </article>
          ))}
        </div>
      ) : (
        <SettingsForm
          initial={data.settings}
          t={t}
          readOnly={data.readOnly}
          onSaved={() => { invalidate(); setNotice(t.settingsSaved); }}
        />
      )}

      {invoice && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/55 sm:items-center sm:justify-center" role="dialog" aria-modal="true" aria-label={t.invoiceTitle}>
          <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-safe text-black sm:max-w-md sm:rounded-3xl">
            <div id="invoice-print">
              <p className="text-center text-lg font-extrabold tracking-[0.18em]">FROSTLINE</p>
              <p className="text-center text-xs text-neutral-500">{t.invoiceSub}</p>
              <div className="mt-4 space-y-1 text-sm">
                <p className="flex justify-between"><span>{t.orderNo}</span><strong>{invoice.orderNo}</strong></p>
                <p className="flex justify-between"><span>{t.invoiceDate}</span><span>{new Date(invoice.createdAt).toLocaleDateString(t.locale, { timeZone: "Asia/Dhaka" })}</span></p>
                <p className="flex justify-between"><span>{t.customer}</span><span>{personName(invoice.customerName, lang)}</span></p>
                <p className="flex justify-between"><span>{t.mobile.replace(" *", "")}</span><span>{invoice.phone}</span></p>
                <p>{t.addressWord}: {storedText(invoice.address, lang)} ({storedText(invoice.area, lang)}, {districtName(invoice.district, lang)})</p>
              </div>
              <table className="mt-4 w-full text-sm">
                <thead><tr className="border-y border-neutral-300 text-left"><th className="py-1.5">{t.productWord}</th><th>{t.qtyWord}</th><th className="text-right">{t.priceWord}</th></tr></thead>
                <tbody>
                  {invoice.items.map((i, idx) => (
                    <tr key={idx} className="border-b border-neutral-200">
                      <td className="py-1.5">{storedProductName(i.name, lang)} ({i.size}/{colorName(i.color, lang)})</td>
                      <td>×{i.qty}</td>
                      <td className="text-right">{taka(i.price * i.qty)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-3 space-y-1 text-sm">
                <p className="flex justify-between"><span>{t.subtotal}</span><span>{taka(invoice.subtotal)}</span></p>
                {invoice.discount > 0 && <p className="flex justify-between"><span>{t.discountWord}</span><span>−{taka(invoice.discount)}</span></p>}
                <p className="flex justify-between"><span>{t.deliveryCharge}</span><span>{invoice.deliveryCharge === 0 ? t.free : taka(invoice.deliveryCharge)}</span></p>
                {invoice.advanceAmount > 0 && <p className="flex justify-between"><span>{t.advancePaid}</span><span>−{taka(invoice.advanceAmount)}</span></p>}
                <p className="flex justify-between border-t border-neutral-300 pt-2 text-base font-extrabold"><span>{t.payOnDelivery}</span><span>{taka(invoice.total - invoice.advanceAmount)}</span></p>
              </div>
              <p className="mt-4 text-center text-xs text-neutral-500">{t.invoiceThanks}</p>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => window.print()} className="btn btn-dark">{t.printBtn}</button>
              <button type="button" onClick={() => setInvoice(null)} className="btn btn-outline">{t.close}</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function ProductAdminRow({ product, onSaved, lang, t, readOnly }: { product: Product; onSaved: () => void; lang: Lang; t: Strings; readOnly: boolean }) {
  const [price, setPrice] = useState(String(product.price));
  const [stock, setStock] = useState<Record<string, string>>(
    Object.fromEntries(SIZES.map((s) => [s, String(product.stock[s] ?? 0)])),
  );
  const [active, setActive] = useState(product.active);
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: () =>
      api.updateProduct({
        productId: product.id,
        price: Number(price),
        stock: Object.fromEntries(SIZES.map((s) => [s, Math.max(0, Number(stock[s] ?? 0) || 0)])),
        active,
      }),
    onSuccess: (res) => { if (res.ok) onSaved(); else setError(t.statusOwnerOnly); },
    onError: () => setError(t.productSaveFail),
  });

  const rowInputCls =
    "h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] outline-none transition-colors focus:border-[var(--accent)]";

  return (
    <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <img src={IMAGES[product.imageKey]} alt={productName(product, lang)} className="h-14 w-12 shrink-0 rounded-lg object-cover" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{productName(product, lang)}</p>
          <p className="mt-0.5 truncate text-xs text-[var(--dim)]">{t.categories[product.category] ?? product.category} · {product.colors.map((c) => colorName(c, lang)).join(" · ")}</p>
        </div>
        <label className="flex shrink-0 items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={active} disabled={readOnly} onChange={(e) => setActive(e.target.checked)} className="h-5 w-5 accent-[var(--accent)]" />
          {t.activeLabel}
        </label>
      </div>
      <div className="mt-3.5 grid grid-cols-5 gap-2">
        <label className="text-xs font-semibold">
          {t.priceTaka}
          <input name="price" aria-label={t.priceLabel(productName(product, lang))} className={`${rowInputCls} mt-1`} value={price} disabled={readOnly} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" />
        </label>
        {SIZES.map((s) => (
          <label key={s} className="text-xs font-semibold">
            {t.stockSize(s)}
            <input
              aria-label={t.stockLabel(productName(product, lang), s)}
              className={`${rowInputCls} mt-1`}
              value={stock[s] ?? "0"}
              disabled={readOnly}
              onChange={(e) => setStock({ ...stock, [s]: e.target.value.replace(/[^\d]/g, "") })}
              inputMode="numeric"
            />
          </label>
        ))}
      </div>
      {error && <p role="alert" className="mt-2.5 text-xs font-medium text-red-600">{error}</p>}
      <button type="button" disabled={save.isPending || readOnly} onClick={() => save.mutate()} className="btn btn-dark btn-sm mt-3.5">
        {save.isPending ? t.saving : t.save}
      </button>
    </article>
  );
}

function SettingsForm({
  initial,
  onSaved,
  t,
  readOnly,
}: {
  initial: { deliveryInside: number; deliveryOutside: number; advanceOutside: boolean; freeDeliveryThreshold: number };
  onSaved: () => void;
  t: Strings;
  readOnly: boolean;
}) {
  const [inside, setInside] = useState(String(initial.deliveryInside));
  const [outside, setOutside] = useState(String(initial.deliveryOutside));
  const [threshold, setThreshold] = useState(String(initial.freeDeliveryThreshold));
  const [advance, setAdvance] = useState(initial.advanceOutside);
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: () =>
      api.updateSettings({
        deliveryInside: Number(inside) || 0,
        deliveryOutside: Number(outside) || 0,
        freeDeliveryThreshold: Number(threshold) || 0,
        advanceOutside: advance,
      }),
    onSuccess: (res) => { if (res.ok) onSaved(); else setError(t.statusOwnerOnly); },
    onError: () => setError(t.settingsFail),
  });

  return (
    <div className="mt-5 max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
      <h2 className="font-display text-lg">{t.deliverySettings}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="set-inside" className={labelCls}>{t.insideCharge}</label>
          <input name="deliveryInside" id="set-inside" className={inputCls} value={inside} disabled={readOnly} onChange={(e) => setInside(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" />
        </div>
        <div>
          <label htmlFor="set-outside" className={labelCls}>{t.outsideCharge}</label>
          <input name="deliveryOutside" id="set-outside" className={inputCls} value={outside} disabled={readOnly} onChange={(e) => setOutside(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" />
        </div>
        <div>
          <label htmlFor="set-threshold" className={labelCls}>{t.freeThreshold}</label>
          <input name="freeDeliveryThreshold" id="set-threshold" className={inputCls} value={threshold} disabled={readOnly} onChange={(e) => setThreshold(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" />
        </div>
        <label className="flex items-center gap-2.5 self-end pb-3 text-sm font-semibold">
          <input type="checkbox" checked={advance} disabled={readOnly} onChange={(e) => setAdvance(e.target.checked)} className="h-5 w-5 accent-[var(--accent)]" />
          {t.advanceToggle}
        </label>
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-red-600">{error}</p>}
      <button type="button" disabled={save.isPending || readOnly} onClick={() => save.mutate()} className="btn btn-primary mt-5">
        {save.isPending ? t.saving : t.saveSettings}
      </button>
      <p className="mt-3.5 text-xs leading-relaxed text-[var(--dim)]">{t.settingsNote}</p>
    </div>
  );
}
