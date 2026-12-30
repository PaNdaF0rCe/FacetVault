import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, MessageCircle, Share2, Check, ShieldCheck, Video, CreditCard, Truck, Heart, Bell, X, Play } from "lucide-react";
import { getPublicSaleInventory } from "../lib/firebase/inventory-operations";
import { WHATSAPP_NUMBER } from "../config/appConfig";
import { getActiveCampaign, applyDiscount } from "../lib/services/holidayCampaign";
import { useWishlist } from "../hooks/useWishlist";
import { useRecentlyViewed } from "../hooks/useRecentlyViewed";
import { cdn } from "../lib/cdnImage";

// Stone-type keyword → Learn page article title mapping
const LEARN_LINKS = {
  sapphire: { label: "What Makes Ceylon Sapphires Special?", id: "ceylon-sapphires" },
  ruby:     { label: "What Makes Ceylon Sapphires Special?", id: "ceylon-sapphires" },
  spinel:   { label: "Why Sri Lanka Is Called the Gem Island", id: "gem-island" },
  alexandrite: { label: "Precious vs. Semi-Precious: Does It Still Matter?", id: "precious-semi" },
  tourmaline:  { label: "Precious vs. Semi-Precious: Does It Still Matter?", id: "precious-semi" },
  emerald:  { label: "Precious vs. Semi-Precious: Does It Still Matter?", id: "precious-semi" },
};

function getLearnLink(stoneType = "") {
  const lower = stoneType.toLowerCase();
  for (const [key, val] of Object.entries(LEARN_LINKS)) {
    if (lower.includes(key)) return val;
  }
  return null;
}

// Carat → approximate diameter for round-cut corundum (mm)
const CARAT_SIZE_REF = [
  { max: 0.25, mm: "3.5–4", desc: "Very small — pinky ring or stacking band" },
  { max: 0.5,  mm: "4–5",   desc: "Small — dainty solitaire" },
  { max: 0.75, mm: "5–5.5", desc: "Small-medium — classic solitaire" },
  { max: 1.0,  mm: "5.5–6", desc: "Medium — popular engagement size" },
  { max: 1.5,  mm: "6.5–7", desc: "Medium-large — noticeable statement" },
  { max: 2.0,  mm: "7.5–8", desc: "Large — bold statement piece" },
  { max: 3.0,  mm: "8.5–9", desc: "Very large — collector-grade" },
  { max: Infinity, mm: "9+", desc: "Exceptional — investment-grade" },
];

function getSizeRef(carat) {
  const ct = Number(carat);
  if (Number.isNaN(ct) || ct <= 0) return null;
  return CARAT_SIZE_REF.find((r) => ct <= r.max) || CARAT_SIZE_REF[CARAT_SIZE_REF.length - 1];
}

function formatMoney(value) {
  if (value === null || value === undefined || value === "") return null;

  const num = Number(value);
  if (Number.isNaN(num)) return null;

  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 0,
  }).format(num);
}

function DetailRow({ label, value }) {
  if (value === null || value === undefined || value === "") return null;

  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/8 py-3 text-sm">
      <span className="text-white/45">{label}</span>
      <span className="max-w-[62%] text-right text-white/92">{value}</span>
    </div>
  );
}

function RelatedCard({ stone, campaign }) {
  const rawPrice = Number(stone?.salePrice ?? stone?.pricePaid);
  const isSold = stone?.isSold === true;
  const discountedPrice =
    campaign && !isSold && !Number.isNaN(rawPrice) && rawPrice > 0
      ? applyDiscount(rawPrice)
      : null;
  const hasDiscount = discountedPrice !== null && discountedPrice !== rawPrice;

  return (
    <Link
      to={`/stone/${stone.id}`}
      className="lux-card-elevated group block overflow-hidden"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#112338]">
        {(() => {
          const relSrc =
            stone.mediumUrl || stone.thumbnailUrl || stone.imageUrl;
          const relCandidates = [
            stone.thumbnailUrl ? `${cdn(stone.thumbnailUrl, 600)} 600w` : null,
            stone.mediumUrl ? `${cdn(stone.mediumUrl, 1000)} 1000w` : null,
            stone.imageUrl ? `${cdn(stone.imageUrl, 1600)} 1600w` : null,
          ].filter(Boolean);
          const relSrcSet =
            relCandidates.length > 1 ? relCandidates.join(", ") : undefined;

          return (
            <img
              src={cdn(relSrc, 1000)}
              srcSet={relSrcSet}
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
              alt={stone.name || stone.stoneType || "Gemstone"}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
              loading="lazy"
              decoding="async"
            />
          );
        })()}

        {isSold && (
          <div className="absolute right-3 top-3 rounded-full border border-rose-300/20 bg-rose-300/12 px-3 py-1 text-xs font-medium text-rose-200 backdrop-blur">
            Sold
          </div>
        )}
      </div>

      <div className="space-y-1 p-4">
        <h3 className="line-clamp-1 text-sm font-semibold text-white">
          {stone.name || stone.stoneType || "Untitled Stone"}
        </h3>

        <p className="line-clamp-1 text-[11px] text-white/42">
          {stone.stoneType || stone.category || "Gem"}
        </p>

        {isSold ? (
          <p className="text-[13px] font-semibold text-rose-200">Recently sold</p>
        ) : hasDiscount ? (
          <div>
            <p className="text-[11px] text-white/36 line-through">
              {formatMoney(rawPrice)}
            </p>
            <p className="font-display text-[15px] font-semibold tracking-tight text-amber-300">
              {formatMoney(discountedPrice)}
            </p>
          </div>
        ) : !Number.isNaN(rawPrice) && rawPrice > 0 ? (
          <p className="font-display text-[15px] font-semibold tracking-tight text-amber-300">
            {formatMoney(rawPrice)}
          </p>
        ) : null}
      </div>
    </Link>
  );
}

function Skeleton() {
  return (
    <div className="grid animate-pulse gap-8 lg:grid-cols-[1.12fr_0.88fr]">
      <div className="aspect-square rounded-[30px] bg-white/[0.05]" />
      <div className="space-y-4 p-1">
        <div className="h-7 w-2/3 rounded bg-white/[0.05]" />
        <div className="h-4 w-1/3 rounded bg-white/[0.05]" />
        <div className="h-20 rounded bg-white/[0.05]" />
        <div className="h-12 w-44 rounded-full bg-white/[0.05]" />
      </div>
    </div>
  );
}

export default function StoneDetail() {
  const { id } = useParams();

  const { data: inventory = [], isLoading } = useQuery({
    queryKey: ["public-sale-inventory-for-detail"],
    queryFn: getPublicSaleInventory,
    staleTime: 1000 * 60 * 5,
  });

  const stone = useMemo(() => {
    return inventory.find((item) => item.id === id) || null;
  }, [inventory, id]);

  const related = useMemo(() => {
    if (!stone) return [];

    return inventory
      .filter((item) => {
        if (item.id === stone.id) return false;

        const sameType =
          item.stoneType &&
          stone.stoneType &&
          item.stoneType.toLowerCase() === stone.stoneType.toLowerCase();

        const sameCategory =
          item.category &&
          stone.category &&
          item.category.toLowerCase() === stone.category.toLowerCase();

        return sameType || sameCategory;
      })
      .slice(0, 4);
  }, [inventory, stone]);

  const rawSalePrice = Number(stone?.salePrice ?? stone?.pricePaid);
  const isSold = stone?.isSold === true;
  const campaign = useMemo(() => getActiveCampaign(), []);
  const discountedPrice =
    campaign && !isSold && !Number.isNaN(rawSalePrice) && rawSalePrice > 0
      ? applyDiscount(rawSalePrice)
      : null;
  const hasDiscount = discountedPrice !== null && discountedPrice !== rawSalePrice;

  const [copied, setCopied] = useState(false);
  const [activeImg, setActiveImg] = useState(0);
  const [videoOpen, setVideoOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const { has: isWishlisted, toggle: toggleWishlist } = useWishlist();

  // Track + retrieve recently viewed ids (records this visit automatically)
  const recentIds = useRecentlyViewed(stone?.id);

  const handleShare = useCallback(async () => {
    const url = window.location.href;
    const shareData = {
      title: stone?.name || stone?.stoneType || "FacetVault Stone",
      text: `Check out this gemstone on FacetVault${stone?.stoneCode ? ` (${stone.stoneCode})` : ""}.`,
      url,
    };

    if (navigator.share && navigator.canShare?.(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // user cancelled — fall through to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked — ignore
    }
  }, [stone]);

  const whatsappLink = useMemo(() => {
    if (!stone || isSold) return "#";

    const priceNote = hasDiscount
      ? `Price: ${formatMoney(discountedPrice)} (${campaign.label})`
      : "";

    const msg = [
      `Hi, I'm interested in this stone from FacetVault:`,
      stone.name || stone.stoneType || "Gemstone",
      stone.stoneCode ? `Code: ${stone.stoneCode}` : "",
      priceNote,
      typeof window !== "undefined" ? window.location.href : "",
    ]
      .filter(Boolean)
      .join("\n");

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  }, [stone, isSold, hasDiscount, discountedPrice, campaign]);

  const whatsappVideoLink = useMemo(() => {
    if (!stone || isSold) return "#";

    const msg = [
      `Hi, could I get a real video of this stone from FacetVault?`,
      stone.name || stone.stoneType || "Gemstone",
      stone.stoneCode ? `Code: ${stone.stoneCode}` : "",
      typeof window !== "undefined" ? window.location.href : "",
    ]
      .filter(Boolean)
      .join("\n");

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  }, [stone, isSold]);

  if (isLoading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton />
      </section>
    );
  }

  if (!stone) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-[30px] border border-white/8 bg-white/[0.03] p-8 text-center">
          <p className="text-lg font-medium text-white">Stone not found</p>
          <p className="mt-2 text-sm text-white/45">
            This stone may no longer be publicly available.
          </p>

          <Link
            to="/collection"
            className="mt-6 inline-flex items-center justify-center rounded-full border border-white/10 bg-white/[0.03] px-5 py-3 text-sm font-medium text-white transition-colors duration-200 hover:border-amber-300/20 hover:bg-amber-300/8 hover:text-amber-200"
          >
            Back to Collection
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <Helmet>
        <title>{stone.name || stone.stoneType || "Gemstone"} {stone.carat ? `— ${stone.carat}ct` : ""} | FacetVault</title>
        <meta
          name="description"
          content={[
            stone.name || stone.stoneType || "Natural gemstone",
            stone.carat ? `${stone.carat}ct` : null,
            stone.color || null,
            stone.origin ? `from ${stone.origin}` : "from Sri Lanka",
            "available on FacetVault. Inquire directly via WhatsApp.",
          ].filter(Boolean).join(", ")}
        />
        <link rel="canonical" href={`https://facetvault.store/stone/${stone.id}`} />
        <meta property="og:type" content="product" />
        <meta property="og:url" content={`https://facetvault.store/stone/${stone.id}`} />
        <meta property="og:title" content={`${stone.name || stone.stoneType || "Gemstone"} | FacetVault`} />
        <meta property="og:description" content={[stone.stoneType, stone.carat ? `${stone.carat}ct` : null, stone.color, stone.origin ? `Origin: ${stone.origin}` : null].filter(Boolean).join(" · ")} />
        <meta property="og:image" content={stone.imageUrl || stone.thumbnailUrl || "https://facetvault.store/logo.png"} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${stone.name || stone.stoneType || "Gemstone"} | FacetVault`} />
        <meta name="twitter:description" content={[stone.stoneType, stone.carat ? `${stone.carat}ct` : null, stone.color].filter(Boolean).join(" · ")} />
        <meta name="twitter:image" content={stone.imageUrl || stone.thumbnailUrl || "https://facetvault.store/logo.png"} />
        {!isSold && rawSalePrice > 0 && (
          <script type="application/ld+json">{JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            "name": stone.name || stone.stoneType || "Gemstone",
            "description": [stone.stoneType, stone.carat ? `${stone.carat}ct` : null, stone.color, stone.cut, stone.origin ? `Origin: ${stone.origin}` : null, stone.treatment ? `Treatment: ${stone.treatment}` : null].filter(Boolean).join(". "),
            "image": stone.imageUrl || stone.thumbnailUrl || "https://facetvault.store/logo.png",
            "sku": stone.stoneCode || stone.id,
            "brand": { "@type": "Brand", "name": "FacetVault" },
            "offers": {
              "@type": "Offer",
              "url": `https://facetvault.store/stone/${stone.id}`,
              "priceCurrency": "LKR",
              "price": hasDiscount ? discountedPrice : rawSalePrice,
              "availability": "https://schema.org/InStock",
              "seller": { "@type": "Organization", "name": "FacetVault" }
            }
          })}</script>
        )}
        {isSold && (
          <script type="application/ld+json">{JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            "name": stone.name || stone.stoneType || "Gemstone",
            "image": stone.imageUrl || stone.thumbnailUrl || "https://facetvault.store/logo.png",
            "sku": stone.stoneCode || stone.id,
            "brand": { "@type": "Brand", "name": "FacetVault" },
            "offers": {
              "@type": "Offer",
              "url": `https://facetvault.store/stone/${stone.id}`,
              "priceCurrency": "LKR",
              "price": rawSalePrice || 0,
              "availability": "https://schema.org/SoldOut",
              "seller": { "@type": "Organization", "name": "FacetVault" }
            }
          })}</script>
        )}
      </Helmet>

      {/* Image zoom lightbox */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20"
          >
            <X size={16} />
          </button>
          <img
            src={(() => {
              const allImages = [
                stone.imageUrl || stone.mediumUrl || stone.thumbnailUrl,
                ...(Array.isArray(stone.imageUrls) ? stone.imageUrls : []),
              ].filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i);
              return cdn(allImages[activeImg] || allImages[0], 1600);
            })()}
            alt={stone.name || stone.stoneType || "Gemstone"}
            className="max-h-[90vh] max-w-full rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Video modal */}
      {videoOpen && stone.videoUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setVideoOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl rounded-[24px] overflow-hidden bg-[#0D1B2A] shadow-[0_24px_80px_rgba(0,0,0,0.6)]"
            onClick={(e) => e.stopPropagation()}
          >
            <video
              src={stone.videoUrl}
              className="w-full max-h-[80vh] object-contain"
              controls
              autoPlay
              playsInline
            />
            <button
              type="button"
              onClick={() => setVideoOpen(false)}
              aria-label="Close video"
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/70"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          to="/collection"
          className="mb-7 inline-flex items-center gap-2 text-sm text-white/50 transition-colors duration-200 hover:text-white"
        >
          <ChevronLeft size={16} />
          Back to Collection
        </Link>

        <div className="grid items-start gap-10 lg:grid-cols-[1.16fr_0.84fr]">
          {/* Image gallery */}
          {(() => {
            const allImages = [
              stone.imageUrl || stone.mediumUrl || stone.thumbnailUrl,
              ...(Array.isArray(stone.imageUrls) ? stone.imageUrls : []),
            ].filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i);

            const currentSrc = allImages[activeImg] || allImages[0];

            return (
              <div>
                <div className="relative overflow-hidden rounded-[32px] border border-white/8 bg-[#112338] shadow-[0_22px_50px_rgba(0,0,0,0.18)]">
                  <img
                    src={cdn(currentSrc, 1600)}
                    sizes="(max-width: 1024px) 100vw, 56vw"
                    alt={stone.name || stone.stoneType || "Gemstone"}
                    className="h-full w-full cursor-zoom-in object-cover"
                    decoding="async"
                    fetchpriority="high"
                    onClick={() => setZoomOpen(true)}
                    title="Click to zoom"
                  />

                  {isSold && (
                    <div className="absolute right-4 top-4 rounded-full border border-rose-300/20 bg-rose-300/12 px-3 py-1 text-xs font-medium text-rose-200 backdrop-blur">
                      Sold
                    </div>
                  )}

                  {stone.videoUrl && (
                    <button
                      type="button"
                      onClick={() => setVideoOpen(true)}
                      aria-label="Play video"
                      className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/50 px-3.5 py-2 text-[12px] font-medium text-white backdrop-blur transition hover:bg-black/70 active:scale-[0.97]"
                    >
                      <Play size={13} fill="currentColor" className="text-amber-300" />
                      Play Video
                    </button>
                  )}
                </div>

                {allImages.length > 1 && (
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                    {allImages.map((src, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setActiveImg(i)}
                        className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-[border-color,opacity] ${
                          i === activeImg
                            ? "border-amber-300/60 opacity-100"
                            : "border-white/8 opacity-55 hover:opacity-80"
                        }`}
                      >
                        <img
                          src={cdn(src, 600)}
                          alt={`View ${i + 1}`}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          <div className="pt-1">
            <p className="lux-eyebrow-rule text-[10px] text-amber-300/75">
              FacetVault Collection
            </p>

            <h1 className="lux-display mt-4 text-[2.1rem] text-white sm:text-[2.8rem]">
              {stone.name || stone.stoneType || "Untitled Stone"}
            </h1>

            {(stone.stoneType || stone.category) && (
              <p className="mt-2 text-[13.5px] uppercase tracking-[0.18em] text-white/45">
                {stone.stoneType || stone.category}
              </p>
            )}

            {isSold ? (
              <p className="lux-display mt-6 text-[1.6rem] text-rose-200/95">
                Recently sold
              </p>
            ) : !Number.isNaN(rawSalePrice) && rawSalePrice > 0 ? (
              <div className="mt-6">
                {hasDiscount ? (
                  <>
                    <p className="text-sm text-white/40 line-through">
                      {formatMoney(rawSalePrice)}
                    </p>
                    <p className="lux-display mt-0.5 text-[2rem] text-amber-300">
                      {formatMoney(discountedPrice)}
                    </p>
                    <p className="lux-pill lux-pill-gold mt-2.5">
                      {campaign.label}
                    </p>
                  </>
                ) : (
                  <p className="lux-display text-[2rem] text-amber-300">
                    {formatMoney(rawSalePrice)}
                  </p>
                )}
              </div>
            ) : null}

            <div className="mt-7">
              <DetailRow
                label="Stone Code"
                value={
                  stone.stoneCode ? (
                    <span className="font-mono tracking-wider">{stone.stoneCode}</span>
                  ) : null
                }
              />
              <DetailRow
                label="Carat"
                value={
                  stone.carat
                    ? (() => {
                        const ref = getSizeRef(stone.carat);
                        return (
                          <span className="flex flex-col items-end gap-0.5">
                            <span>{stone.carat} ct</span>
                            {ref && (
                              <span className="text-[11px] text-white/36">
                                ≈ {ref.mm} mm · {ref.desc}
                              </span>
                            )}
                          </span>
                        );
                      })()
                    : null
                }
              />
              <DetailRow label="Color" value={stone.color} />
              <DetailRow label="Cut" value={stone.cut} />
              <DetailRow label="Origin" value={stone.origin} />
              <DetailRow
                label="Treatment"
                value={
                  stone.treatment
                    ? stone.treatment
                    : !isSold
                    ? "Not disclosed"
                    : null
                }
              />
              <DetailRow label="Category" value={stone.category} />
            </div>

            {stone.notes ? (
              <p className="mt-7 max-w-xl text-sm leading-7 text-white/60">
                {stone.notes}
              </p>
            ) : null}

            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-amber-300/16 bg-amber-300/6 px-4 py-2 text-[12px] text-amber-200/80">
              <ShieldCheck size={13} className="shrink-0" />
              LGL Gem Lab certification available on request for eligible stones
            </div>

            {/* Contextual learn link */}
            {(() => {
              const link = getLearnLink(stone.stoneType || stone.category || "");
              if (!link) return null;
              return (
                <Link
                  to="/learn"
                  className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/8 bg-white/[0.025] px-4 py-2 text-[12px] text-white/50 transition-colors hover:border-amber-300/18 hover:text-amber-200"
                >
                  <Video size={12} strokeWidth={1.6} className="text-amber-300/60" />
                  Learn: {link.label}
                </Link>
              );
            })()}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {isSold ? (
                <>
                  <div className="inline-flex items-center gap-2 rounded-full border border-rose-300/18 bg-rose-300/8 px-5 py-3 text-sm font-semibold text-rose-200">
                    This gemstone has been sold
                  </div>
                  {(() => {
                    const notifyMsg = encodeURIComponent(
                      `Hi FacetVault! I noticed "${stone.name || stone.stoneType || "a stone"}"${stone.stoneCode ? ` (${stone.stoneCode})` : ""} has been sold. Could you notify me when something similar arrives? I'm looking for: [describe what you want]`
                    );
                    return (
                      <a
                        href={`https://wa.me/${WHATSAPP_NUMBER}?text=${notifyMsg}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-full border border-amber-300/18 bg-amber-300/8 px-4 py-3 text-sm font-medium text-amber-200 transition-colors hover:bg-amber-300/14 active:scale-[0.98]"
                      >
                        <Bell size={15} strokeWidth={1.8} />
                        Notify me for similar
                      </a>
                    );
                  })()}
                </>
              ) : (
                <>
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noreferrer"
                    className="lux-button-primary"
                  >
                    <MessageCircle size={17} className="mr-2" strokeWidth={1.8} />
                    Inquire on WhatsApp
                  </a>

                  <a
                    href={whatsappVideoLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-3 text-sm font-medium text-white/75 transition-[transform,border-color,color] duration-200 hover:border-amber-300/20 hover:text-amber-200 active:scale-[0.98]"
                  >
                    <Video size={15} strokeWidth={1.8} />
                    Request Real Video
                  </a>
                </>
              )}

              <button
                type="button"
                onClick={handleShare}
                title="Copy link"
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-3 text-sm font-medium text-white/70 transition-[transform,border-color,color] duration-200 hover:border-white/20 hover:text-white active:scale-[0.98]"
              >
                {copied ? <Check size={16} /> : <Share2 size={16} />}
                {copied ? "Copied" : "Share"}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(stone.id)}
                title={isWishlisted(stone.id) ? "Remove from wishlist" : "Save to wishlist"}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-3 text-sm font-medium transition-[transform,border-color,background-color,color] duration-200 active:scale-[0.98] ${
                  isWishlisted(stone.id)
                    ? "border-rose-300/28 bg-rose-300/10 text-rose-200 hover:bg-rose-300/16"
                    : "border-white/10 bg-white/[0.03] text-white/70 hover:border-rose-300/20 hover:text-rose-200"
                }`}
              >
                <Heart size={15} fill={isWishlisted(stone.id) ? "currentColor" : "none"} />
                {isWishlisted(stone.id) ? "Saved" : "Save"}
              </button>
            </div>

            {!isSold && (
              <div className="mt-8 rounded-2xl border border-white/8 bg-white/[0.025] p-5">
                <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                  How buying works
                </p>
                <ol className="space-y-3">
                  {[
                    { icon: MessageCircle, step: "1. Inquire", desc: "Send a WhatsApp message — we'll confirm availability and answer your questions." },
                    { icon: CreditCard,    step: "2. Pay",     desc: "Bank transfer or cash on delivery. We confirm your order once payment clears." },
                    { icon: Truck,         step: "3. Receive", desc: "Courier delivery islandwide. Packaging is discreet and insured." },
                  ].map(({ icon: Icon, step, desc }) => (
                    <li key={step} className="flex items-start gap-3">
                      <Icon size={14} className="mt-0.5 shrink-0 text-amber-300/60" strokeWidth={1.8} />
                      <div>
                        <span className="text-[12px] font-semibold text-white/75">{step} </span>
                        <span className="text-[12px] text-white/42">{desc}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-20">
            <p className="lux-eyebrow-rule text-[10px] text-amber-300/75">
              You may also like
            </p>
            <h2 className="lux-display mt-4 text-[1.85rem] text-white sm:text-[2.2rem]">
              Related Stones
            </h2>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {related.map((item) => (
                <RelatedCard key={item.id} stone={item} campaign={campaign} />
              ))}
            </div>
          </div>
        )}

        {/* Recently viewed strip */}
        {recentIds.length > 0 && (() => {
          const recentStones = recentIds
            .map((id) => inventory.find((i) => i.id === id))
            .filter(Boolean)
            .slice(0, 6);

          if (recentStones.length === 0) return null;

          return (
            <div className="mt-20 border-t border-white/[0.06] pt-14">
              <p className="lux-eyebrow text-[10px] text-amber-300/60">Recently Viewed</p>
              <div className="mt-5 flex gap-3 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {recentStones.map((item) => {
                  const imgSrc = item.thumbnailUrl || item.mediumUrl || item.imageUrl;
                  const price = Number(item.salePrice ?? item.pricePaid);
                  return (
                    <Link
                      key={item.id}
                      to={`/stone/${item.id}`}
                      className="group shrink-0 w-[130px] sm:w-[150px]"
                    >
                      <div className="overflow-hidden rounded-[16px] border border-white/8 bg-[#112338] aspect-square">
                        {imgSrc ? (
                          <img
                            src={cdn(imgSrc, 600)}
                            alt={item.name || "Stone"}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-white/20">
                            No img
                          </div>
                        )}
                      </div>
                      <p className="mt-2 line-clamp-1 text-[12px] font-medium text-white/75 group-hover:text-white transition-colors">
                        {item.name || item.stoneType || "Stone"}
                      </p>
                      {!item.isSold && !Number.isNaN(price) && price > 0 ? (
                        <p className="mt-0.5 text-[11px] text-amber-300/70">
                          LKR {price.toLocaleString()}
                        </p>
                      ) : item.isSold ? (
                        <p className="mt-0.5 text-[11px] text-rose-300/60">Sold</p>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </section>
    </>
  );
}