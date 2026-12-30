import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Search, X, MessageCircle, Heart } from "lucide-react";
import { getPublicSaleInventory } from "../lib/firebase/inventory-operations";
import {
  getExchangeRates,
  detectCurrency,
  convertFromLkr,
  formatCurrency,
  setPreferredCurrency,
} from "../lib/services/exchangeRates";
import { useWishlist } from "../hooks/useWishlist";
import { getActiveCampaign, applyDiscount } from "../lib/services/holidayCampaign";
import { WHATSAPP_NUMBER } from "../config/appConfig";
import { cdn } from "../lib/cdnImage";

const PRICE_THRESHOLD = 15000;
const NEW_DAYS = 7;

function getJsDate(value) {
  if (!value) return null;

  if (value instanceof Date) return value;

  if (typeof value?.toDate === "function") {
    const date = value.toDate();
    return date instanceof Date && !Number.isNaN(date.getTime()) ? date : null;
  }

  if (typeof value?.seconds === "number") {
    const date = new Date(value.seconds * 1000);
    return !Number.isNaN(date.getTime()) ? date : null;
  }

  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    return !Number.isNaN(date.getTime()) ? date : null;
  }

  return null;
}

function isNewArrival(item) {
  const createdAt = getJsDate(item?.createdAt || item?.updatedAt);
  if (!createdAt) return false;

  const now = new Date();
  const diffMs = now.getTime() - createdAt.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  return diffDays >= 0 && diffDays <= NEW_DAYS;
}

function isPreciousStone(stoneType = "") {
  const value = String(stoneType).toLowerCase().trim();

  return (
    value.includes("sapphire") ||
    value.includes("ruby") ||
    value.includes("emerald") ||
    value.includes("diamond")
  );
}

function isNoHeat(item) {
  const t = String(item?.treatment || "").toLowerCase().trim();
  return (
    t === "no heat" ||
    t === "unheated" ||
    t === "untreated" ||
    t.includes("no heat") ||
    t.includes("unheated")
  );
}

function getPrimaryBadge(item) {
  if (item?.isFeatured) {
    return {
      label: "Featured",
      className: "border-amber-300/18 bg-amber-300/10 text-amber-200",
    };
  }

  if (item?.isCollectorPiece) {
    return {
      label: "Collector",
      className: "border-fuchsia-300/16 bg-fuchsia-300/8 text-fuchsia-200",
    };
  }

  if (isNewArrival(item)) {
    return {
      label: "New",
      className: "border-amber-300/20 bg-amber-300/10 text-amber-200",
    };
  }

  const isSold = item?.isSold === true;
  const salePrice = Number(item?.salePrice ?? item?.pricePaid);
  if (!Number.isNaN(salePrice) && salePrice > 0 && salePrice <= PRICE_THRESHOLD) {
    return {
      label: "Value",
      className: "border-emerald-300/16 bg-emerald-300/8 text-emerald-200",
    };
  }

  return null;
}

function MarketplaceMedia({ item, priority }) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const containerRef = useRef(null);
  const videoRef = useRef(null);

  const imageSrc = cdn(item.thumbnailUrl || item.mediumUrl || item.imageUrl, 600);
  const videoUrl = item.videoUrl || null;

  const candidates = [
    item.thumbnailUrl ? `${cdn(item.thumbnailUrl, 600)} 600w` : null,
    item.mediumUrl ? `${cdn(item.mediumUrl, 1000)} 1000w` : null,
    item.imageUrl ? `${cdn(item.imageUrl, 1600)} 1600w` : null,
  ].filter(Boolean);
  const srcSet = candidates.length > 1 ? candidates.join(", ") : undefined;

  // IntersectionObserver: when the card reaches the top-left region of the
  // viewport (rootMargin biased top/left), start fading to video.
  useEffect(() => {
    if (!videoUrl) return;
    const el = containerRef.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShowVideo(true);
        } else {
          setShowVideo(false);
          if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.currentTime = 0;
          }
        }
      },
      // slightly negative right/bottom margin so only cards near top-left trigger first
      { threshold: 0.3, rootMargin: "0px 0px -5% -0px" }
    );

    obs.observe(el);
    return () => obs.disconnect();
  }, [videoUrl]);

  // Play/pause video based on showVideo state
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (showVideo) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
      vid.currentTime = 0;
    }
  }, [showVideo]);

  if (!imageSrc && !videoUrl) {
    return (
      <div className="flex h-full w-full items-center justify-center text-[11px] text-white/28">
        No image
      </div>
    );
  }

  return (
    <div ref={containerRef} className="absolute inset-0">
      {/* skeleton */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          imgLoaded ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="h-full w-full animate-pulse bg-white/[0.05]" />
      </div>

      {/* image — always rendered as the base layer */}
      {imageSrc && (
        <img
          src={imageSrc}
          srcSet={srcSet}
          alt={item.name || "Gemstone"}
          className={`absolute inset-0 h-full w-full object-cover transition-[transform,opacity] duration-500 [@media(hover:hover)]:group-hover:scale-[1.018] ${
            imgLoaded ? "opacity-100" : "opacity-0"
          } ${showVideo ? "opacity-0" : ""}`}
          loading={priority ? "eager" : "lazy"}
          fetchpriority={priority ? "high" : undefined}
          decoding="async"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, (max-width: 1536px) 25vw, 20vw"
          onLoad={() => setImgLoaded(true)}
        />
      )}

      {/* video — fades in over the image when card is visible */}
      {videoUrl && (
        <video
          ref={videoRef}
          src={videoUrl}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            showVideo ? "opacity-100" : "opacity-0"
          }`}
          muted
          loop
          playsInline
          preload="none"
        />
      )}
    </div>
  );
}

function MarketplaceCard({ item, rates, currency, campaign, isWishlisted, onToggleWishlist, priority }) {
  const isSold = item?.isSold === true;
  const rawPrice = Number(item?.salePrice ?? item?.pricePaid);
  const salePrice = campaign && !isSold && !Number.isNaN(rawPrice) && rawPrice > 0
    ? applyDiscount(rawPrice)
    : rawPrice;

  let primaryPrice = "View price";
  let secondaryPrice = null;
  let isSmall = true;

  if (isSold) {
    primaryPrice = "Recently sold";
    secondaryPrice = null;
    isSmall = false;
  } else if (!Number.isNaN(salePrice)) {
    if (salePrice === 0) {
      primaryPrice = "Ask for price";
      secondaryPrice = null;
      isSmall = true;
    } else if (salePrice > 0) {
      if (currency === "LKR" || !rates?.rates) {
        primaryPrice = `LKR ${salePrice.toLocaleString()}`;
        if (campaign && rawPrice !== salePrice) {
          secondaryPrice = `Was LKR ${rawPrice.toLocaleString()}`;
        }
        isSmall = false;
      } else {
        const converted = convertFromLkr(salePrice, currency, rates.rates);

        if (converted) {
          primaryPrice = `Approx. ${formatCurrency(converted, currency)}`;
          secondaryPrice = campaign && rawPrice !== salePrice
            ? `Was LKR ${rawPrice.toLocaleString()}`
            : `LKR ${salePrice.toLocaleString()}`;
          isSmall = false;
        } else {
          primaryPrice = `LKR ${salePrice.toLocaleString()}`;
          if (campaign && rawPrice !== salePrice) {
            secondaryPrice = `Was LKR ${rawPrice.toLocaleString()}`;
          }
          isSmall = false;
        }
      }
    }
  }

  const badge = getPrimaryBadge(item);

  const detailText = [
    item.carat ? `${item.carat} ct` : null,
    item.color || null,
    item.cut || null,
    item.origin || null,
  ]
    .filter(Boolean)
    .join(" · ");

  const waText = encodeURIComponent(
    `Hi FacetVault, I saw ${item.name || "a stone"}${item.stoneCode ? ` (${item.stoneCode})` : ""}. Is it still available? Can I see a real video?`
  );
  const waLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${waText}`;

  return (
    <article className="lux-card-elevated group flex h-full flex-col overflow-hidden">
      <Link to={`/stone/${item.id}`} className="block">
        <div className="relative aspect-square w-full overflow-hidden bg-[#112338]">
          <MarketplaceMedia item={item} priority={priority} />

          <div className="absolute right-2.5 top-2.5 flex flex-col items-end gap-1.5">
            {item?.isSold ? (
              <span className="inline-flex rounded-full border border-rose-300/20 bg-rose-300/12 px-2 py-0.5 text-[10px] font-medium text-rose-200 backdrop-blur">
                Sold
              </span>
            ) : null}

            {badge ? (
              <span
                className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium backdrop-blur ${badge.className}`}
              >
                {badge.label}
              </span>
            ) : null}

            {isNoHeat(item) ? (
              <span className="inline-flex rounded-full border border-emerald-300/22 bg-emerald-300/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 backdrop-blur">
                No Heat ✦
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={(e) => { e.preventDefault(); onToggleWishlist(item.id); }}
            aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
            className={`absolute left-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur transition-colors ${
              isWishlisted
                ? "border-rose-300/30 bg-rose-300/18 text-rose-300"
                : "border-white/14 bg-black/28 text-white/50 hover:border-rose-300/24 hover:text-rose-300"
            }`}
          >
            <Heart size={12} strokeWidth={2} fill={isWishlisted ? "currentColor" : "none"} />
          </button>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-3 lg:p-3.5">
        <div className="min-h-[36px]">
          <h2
            className="line-clamp-2 text-[13px] font-semibold leading-[1.3] text-white"
            title={item.name || "Untitled"}
          >
            {item.name || "Untitled"}
          </h2>
        </div>

        <div className="mt-1 h-[16px]">
          <p
            className="truncate text-[11px] text-white/42"
            title={item.stoneType || item.category || "Gem"}
          >
            {item.stoneType || item.category || "Gem"}
          </p>
        </div>

        <div className="mt-2 min-h-[18px]">
          <p
            className={`truncate leading-tight ${
              isSmall
                ? "text-[11px] font-medium text-white/45"
                : "font-display text-[16px] font-semibold tracking-tight text-amber-300"
            }`}
            title={primaryPrice}
          >
            {primaryPrice}
          </p>

          {secondaryPrice ? (
            <p className={`mt-0.5 text-[10px] ${secondaryPrice.startsWith("Was") ? "text-white/38 line-through" : "text-white/30"}`}>
              {secondaryPrice}
            </p>
          ) : null}
        </div>

        <div className="mt-1.5 min-h-[30px]">
          <p
            className="line-clamp-2 text-[11px] leading-[1.4] text-white/52"
            title={detailText || "—"}
          >
            {detailText || "—"}
          </p>
        </div>

        <Link
          to={`/stone/${item.id}`}
          className={`mt-3 block w-full rounded-xl px-3 py-2.5 text-center text-[13px] font-medium transition-[transform,border-color,background-color,color] duration-200 active:scale-[0.98] ${
            item?.isSold
              ? "border border-rose-300/12 bg-rose-300/8 text-rose-200 hover:border-rose-300/20 hover:bg-rose-300/12"
              : "border border-white/8 bg-white/[0.025] text-white hover:border-amber-300/18 hover:bg-amber-300/8 hover:text-amber-200"
          }`}
        >
          {item?.isSold ? "View Sold Stone" : "View Stone"}
        </Link>

        {!item?.isSold && (
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-400/18 bg-emerald-400/8 px-3 py-2 text-[12px] font-medium text-emerald-300 transition-colors hover:bg-emerald-400/14 active:scale-[0.98]"
          >
            <MessageCircle size={12} />
            Ask on WhatsApp
          </a>
        )}
      </div>
    </article>
  );
}

function CampaignBanner({ campaign }) {
  if (!campaign) return null;

  const endLabel =
    campaign.daysUntil > 0
      ? `Ends ${campaign.holidayDate.toLocaleDateString("en-LK", { month: "long", day: "numeric" })}`
      : "Sale ends today";

  return (
    <div className="rounded-[22px] border border-amber-300/20 bg-[linear-gradient(135deg,rgba(201,154,71,0.08),rgba(201,154,71,0.04))] px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-amber-300/70">
            Limited time
          </p>
          <p className="mt-0.5 text-sm font-semibold text-white">
            {campaign.label} — {campaign.discountSummary}
          </p>
        </div>
        <span className="rounded-full border border-amber-300/18 bg-amber-300/8 px-3 py-1 text-[11px] font-medium text-amber-200">
          {endLabel}
        </span>
      </div>
    </div>
  );
}

function LoadingCard() {
  return (
    <div className="animate-pulse overflow-hidden rounded-[22px] border border-white/8 bg-[linear-gradient(180deg,rgba(13,27,42,0.96),rgba(17,35,56,0.97))]">
      <div className="aspect-square bg-white/[0.05]" />
      <div className="space-y-3 p-3">
        <div className="h-4 w-2/3 rounded bg-white/[0.05]" />
        <div className="h-3 w-1/2 rounded bg-white/[0.05]" />
        <div className="h-4 w-1/3 rounded bg-white/[0.05]" />
        <div className="h-10 rounded-xl bg-white/[0.05]" />
      </div>
    </div>
  );
}

const SCROLL_KEY = "fv_marketplace_scroll";
const FILTERS_KEY = "fv_marketplace_filters_v1";
const CURRENCIES = ["LKR", "USD", "GBP", "EUR", "AUD"];

function loadFilters() {
  try {
    return JSON.parse(sessionStorage.getItem(FILTERS_KEY) || "{}");
  } catch {
    return {};
  }
}

function Marketplace() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const savedFilters = useMemo(loadFilters, []);
  const [search, setSearch] = useState(savedFilters.search || "");
  const [activeCollection, setActiveCollection] = useState(savedFilters.activeCollection || "all");
  const [noHeatOnly, setNoHeatOnly] = useState(savedFilters.noHeatOnly || false);

  const [rates, setRates] = useState(null);
  const [currency, setCurrency] = useState(() => detectCurrency());
  const campaign = useMemo(() => getActiveCampaign(), []);
  const { has: isWishlisted, toggle: toggleWishlist } = useWishlist();
  const scrollRestoredRef = useRef(false);

  useEffect(() => {
    let mounted = true;

    const loadItems = async () => {
      try {
        const data = await getPublicSaleInventory();
        if (mounted) {
          setItems(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error("Failed to load public sale inventory:", err);
        if (mounted) {
          setItems([]);
          setError(true);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    const loadRates = async () => {
      try {
        const data = await getExchangeRates();
        if (mounted) setRates(data);
      } catch {
        // rates are non-critical; silent fail is fine
      }
    };

    loadItems();
    loadRates();

    return () => {
      mounted = false;
    };
  }, []);

  // Restore scroll position after items load
  useEffect(() => {
    if (!loading && !scrollRestoredRef.current) {
      scrollRestoredRef.current = true;
      const saved = sessionStorage.getItem(SCROLL_KEY);
      if (saved) {
        const pos = parseInt(saved, 10);
        sessionStorage.removeItem(SCROLL_KEY);
        if (pos > 0) {
          requestAnimationFrame(() => window.scrollTo({ top: pos, behavior: "instant" }));
        }
      }
    }
  }, [loading]);

  // Save scroll + filter state on unmount
  useEffect(() => {
    return () => {
      sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
    };
  }, []);

  // Persist filter state whenever it changes
  useEffect(() => {
    try {
      sessionStorage.setItem(FILTERS_KEY, JSON.stringify({ search, activeCollection, noHeatOnly }));
    } catch {
      // storage unavailable
    }
  }, [search, activeCollection, noHeatOnly]);

  const handleCurrencyChange = (c) => {
    setPreferredCurrency(c);
    setCurrency(c);
  };

  const filteredItems = useMemo(() => {
    let result = [...items];

    switch (activeCollection) {
      case "precious":
        result = result.filter((item) => isPreciousStone(item.stoneType));
        break;
      case "semi":
        result = result.filter((item) => !isPreciousStone(item.stoneType));
        break;
      case "collector":
        result = result.filter((item) => item.isCollectorPiece === true);
        break;
      case "premium":
        result = result.filter((item) => {
          const price = Number(item?.salePrice ?? item?.pricePaid);
          return !Number.isNaN(price) && (price === 0 || price > PRICE_THRESHOLD);
        });
        break;
      case "under5k":
        result = result.filter((item) => {
          const price = Number(item?.salePrice ?? item?.pricePaid);
          return !Number.isNaN(price) && price > 0 && price <= PRICE_THRESHOLD;
        });
        break;
      case "featured":
        result = result.filter((item) => item.isFeatured === true);
        break;
      case "new":
        result = result.filter((item) => isNewArrival(item));
        break;
      default:
        break;
    }

    const term = search.trim().toLowerCase();

    if (term) {
      result = result.filter((item) => {
        return (
          (item.name || "").toLowerCase().includes(term) ||
          (item.stoneType || "").toLowerCase().includes(term) ||
          (item.category || "").toLowerCase().includes(term) ||
          (item.color || "").toLowerCase().includes(term) ||
          (item.cut || "").toLowerCase().includes(term) ||
          (item.origin || "").toLowerCase().includes(term) ||
          (item.stoneCode || "").toLowerCase().includes(term)
        );
      });
    }

    if (noHeatOnly) {
      result = result.filter((item) => isNoHeat(item));
    }

    return result;
  }, [items, search, activeCollection, noHeatOnly]);

  const emptyStateTitle = useMemo(() => {
    switch (activeCollection) {
      case "featured":
        return "No featured stones found";
      case "collector":
        return "No collector pieces found";
      case "premium":
        return "No premium stones found";
      case "under5k":
        return "No value stones found";
      case "new":
        return "No new arrivals found";
      case "precious":
        return "No precious stones found";
      case "semi":
        return "No semi-precious stones found";
      default:
        return "No gemstones found";
    }
  }, [activeCollection]);

  const emptyStateText = search.trim()
    ? "Try a different search term or collection."
    : noHeatOnly
    ? "No unheated stones match this filter right now."
    : "There are no public sale items in this collection right now.";

  const filters = [
    { key: "all", label: "All" },
    { key: "featured", label: "Featured" },
    { key: "new", label: "New" },
    { key: "premium", label: "Premium" },
    { key: "under5k", label: "Value" },
    { key: "precious", label: "Precious" },
    { key: "semi", label: "Semi-Precious" },
    { key: "collector", label: "Collector" },
  ];

  return (
    <>
      <Helmet>
        <title>Ceylon Sapphires & Gemstones for Sale | FacetVault Collection</title>
        <meta
          name="description"
          content="Browse individually curated Ceylon sapphires, rubies, and natural gemstones sourced from Sri Lanka. Clear details, transparent pricing, direct WhatsApp inquiry."
        />
        <link rel="canonical" href="https://facetvault.store/collection" />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://facetvault.store/collection" />
        <meta property="og:title" content="Ceylon Sapphires & Gemstones for Sale | FacetVault" />
        <meta property="og:description" content="Browse individually curated Ceylon sapphires, rubies, and natural gemstones from Sri Lanka. Transparent pricing, direct inquiry." />
        <meta property="og:image" content="https://facetvault.store/logo.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Ceylon Sapphires & Gemstones for Sale | FacetVault" />
        <meta name="twitter:description" content="Browse individually curated Ceylon sapphires and natural gemstones from Sri Lanka." />
        <meta name="twitter:image" content="https://facetvault.store/logo.png" />
      </Helmet>

      <div className="mx-auto w-full max-w-[1600px] space-y-5 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8 2xl:px-10">
        <CampaignBanner campaign={campaign} />

        <section className="relative pb-3 sm:pb-4">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-[radial-gradient(circle_at_18%_0%,rgba(201,154,71,0.035),transparent_55%)]" />

          <div className="relative z-10">
            <p className="lux-eyebrow-rule text-[10px] text-amber-300/75">
              Curated Collection
            </p>

            <h1 className="lux-display mt-4 text-[2rem] text-white sm:text-[2.4rem]">
              The Vault
            </h1>

            <div className="mt-5">
              <div className="relative max-w-xl">
                <div className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-white/28">
                  <Search size={14} strokeWidth={1.4} />
                </div>

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search gemstones..."
                  className="w-full border-0 border-b border-white/8 bg-transparent py-2.5 pl-6 pr-7 text-sm text-white placeholder:text-white/24 outline-none transition-[border-color,color] duration-200 focus:border-amber-300/30"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-white/30 transition-colors duration-150 hover:text-white/70"
                    aria-label="Clear search"
                  >
                    <X size={13} strokeWidth={2} />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2">
              {CURRENCIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => handleCurrencyChange(c)}
                  className={`rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                    currency === c
                      ? "border-amber-300/30 bg-amber-300/12 text-amber-200"
                      : "border-white/8 bg-transparent text-white/35 hover:border-white/16 hover:text-white/60"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-x-5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {filters.map((f) => {
                const active = activeCollection === f.key;

                return (
                  <button
                    key={f.key}
                    onClick={() => setActiveCollection(f.key)}
                    className={`group relative shrink-0 pb-1 text-[11px] uppercase tracking-[0.2em] transition-colors duration-200 ${
                      active
                        ? "text-amber-300"
                        : "text-white/38 hover:text-white/72"
                    }`}
                  >
                    {f.label}
                    <span
                      className={`absolute bottom-0 left-0 h-[2px] rounded-full transition-all duration-200 ${
                        active
                          ? "w-full bg-amber-300 opacity-100"
                          : "w-0 bg-white/30 opacity-0 group-hover:w-full group-hover:opacity-100"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* No Heat quick toggle */}
            <div className="mt-3">
              <button
                type="button"
                onClick={() => setNoHeatOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors duration-200 ${
                  noHeatOnly
                    ? "border-emerald-300/35 bg-emerald-300/14 text-emerald-200"
                    : "border-white/10 bg-transparent text-white/36 hover:border-emerald-300/22 hover:text-emerald-200/70"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full transition-colors ${noHeatOnly ? "bg-emerald-300" : "bg-white/20"}`} />
                No Heat ✦ Only
              </button>
            </div>
          </div>
        </section>

        {error && (
          <section className="rounded-[28px] border border-rose-300/20 bg-rose-300/8 p-5 text-center">
            <p className="text-sm font-medium text-rose-200">
              Could not load the collection right now. Please refresh the page.
            </p>
          </section>
        )}

        {loading ? (
          <div className="grid grid-cols-2 gap-3.5 sm:gap-4 md:grid-cols-2 xl:grid-cols-4 2xl:gap-5">
            {Array.from({ length: 6 }).map((_, index) => (
              <LoadingCard key={index} />
            ))}
          </div>
        ) : filteredItems.length === 0 && !error ? (
          <section className="rounded-[28px] border border-white/8 bg-white/[0.03] p-8 text-center shadow-[0_18px_50px_rgba(0,0,0,0.2)]">
            <h2 className="text-xl font-semibold text-white">{emptyStateTitle}</h2>
            <p className="mt-2 text-sm text-white/45">{emptyStateText}</p>
          </section>
        ) : (
          <>
            <div className="mt-1 flex items-center justify-between px-0.5">
              <p className="text-[13px] text-white/42">
                {filteredItems.length} item{filteredItems.length === 1 ? "" : "s"} shown
              </p>
            </div>

            <div className="grid grid-cols-2 items-stretch gap-3.5 sm:gap-4 md:grid-cols-2 xl:grid-cols-4 2xl:gap-5">
              {filteredItems.map((item, index) => (
                <MarketplaceCard
                  key={item.id}
                  priority={index < 4}
                  item={item}
                  rates={rates}
                  currency={currency}
                  campaign={campaign}
                  isWishlisted={isWishlisted(item.id)}
                  onToggleWishlist={toggleWishlist}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}

export default Marketplace;