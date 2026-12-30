// Stone photos are small, but Firebase Storage takes 1-2s to answer for each one.
// On the live site they go through Vercel's image cache instead (see "images" in vercel.json).
const BUCKET = "gfacetvault.firebasestorage.app";

// width must be one of images.sizes in vercel.json
export function cdn(url, width) {
  if (!import.meta.env.PROD || !url?.includes(BUCKET)) return url;
  return `/_vercel/image?url=${encodeURIComponent(url)}&w=${width}&q=80`;
}

// If the cache can't serve a photo (e.g. monthly quota used up), load it straight from Storage.
window.addEventListener(
  "error",
  ({ target: img }) => {
    if (img?.tagName !== "IMG") return;
    const failed = new URL(img.currentSrc || img.src, location.href);
    if (failed.pathname !== "/_vercel/image") return;
    img.removeAttribute("srcset");
    img.src = failed.searchParams.get("url");
  },
  true
);
