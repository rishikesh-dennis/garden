// Shared Folder Discovery & Batch Image Loader for assets/ascii/ and assets/polaroids/
// Supports optional manifest.json and sequential 1..200 auto-discovery with zero 404 noise when
// directory listings are available, plus clean sequential batch fallback on static hosts.

export const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".jpg.jpeg", ".png", ".webp"];
export const MAX_AUTO_INDEX = 200;
const PROBE_BATCH_SIZE = 6;

export function loadImageElement(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function fetchDirectoryIndex(folderUrl) {
  try {
    const res = await fetch(folderUrl.href, { cache: "no-store" });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") || "";
    if (!type.includes("html")) return null;
    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, "text/html");
    const isDirPage = /directory listing|index of/i.test(doc.title || "");
    const files = new Map();
    for (const a of doc.querySelectorAll("a[href]")) {
      const href = a.getAttribute("href");
      if (!href || href.startsWith("?") || href.startsWith("#")) continue;
      const resolved = new URL(href, res.url || folderUrl.href);
      if (!resolved.href.startsWith(folderUrl.href) || resolved.pathname.endsWith("/")) continue;
      const rel = decodeURIComponent(resolved.href.slice(folderUrl.href.length));
      if (!rel || rel.includes("/")) continue;
      files.set(rel.toLowerCase(), resolved.href);
    }
    return isDirPage || files.size > 0 ? files : null;
  } catch {
    return null;
  }
}

function normalizeManifestItems(data, folderPath, overrides) {
  const rawList = Array.isArray(data)
    ? data
    : Array.isArray(data?.photos)
      ? data.photos
      : Array.isArray(data?.items)
        ? data.items
        : [];
  const prefix = folderPath.endsWith("/") ? folderPath : `${folderPath}/`;
  const entries = [];
  rawList.forEach((raw, idx) => {
    const obj = typeof raw === "string" ? { src: raw } : raw && typeof raw === "object" ? { ...raw } : null;
    if (!obj?.src) return;
    const rawSrc = String(obj.src).trim();
    const hasPath = rawSrc.includes("/") || /^(?:https?:|data:|blob:)/i.test(rawSrc);
    const fullSrc = hasPath ? rawSrc : `${prefix}${rawSrc}`;
    const filename = rawSrc.split("/").pop() || "";
    const stemMatch = filename.match(/^(\d+)(?:\.|$)/);
    const numIndex = stemMatch ? Number(stemMatch[1]) : idx + 1;
    const override = overrides?.[numIndex] || null;
    entries.push({
      numIndex,
      manifestMeta: obj,
      override,
      src: fullSrc,
    });
  });
  return entries;
}

async function resolveBatchImages(items, mapResult) {
  const out = [];
  for (let i = 0; i < items.length; i += PROBE_BATCH_SIZE) {
    const chunk = items.slice(i, i + PROBE_BATCH_SIZE);
    const loaded = await Promise.all(
      chunk.map(async (item) => {
        const img = await loadImageElement(item.src);
        if (!img) return null;
        return mapResult(item, img);
      })
    );
    for (const entry of loaded) {
      if (entry) out.push(entry);
    }
  }
  return out;
}

async function probeSequentialIndex(prefix, index) {
  for (const ext of IMAGE_EXTENSIONS) {
    const url = `${prefix}${index}${ext}`;
    const img = await loadImageElement(url);
    if (img) {
      return { index, src: url, img };
    }
  }
  return null;
}

/**
 * Discover photos inside a folder (e.g. "assets/polaroids/" or "assets/ascii/").
 * 1. Checks directory index or optional manifest.json.
 * 2. Without manifest.json, discovers sequential 1..maxCount files up to the first missing index.
 */
export async function discoverFolderPhotos(folderPath, options = {}) {
  const { overrides = {}, maxCount = MAX_AUTO_INDEX } = options;
  const prefix = folderPath.endsWith("/") ? folderPath : `${folderPath}/`;
  const folderUrl = new URL(prefix, document.baseURI);
  const dirFiles = await fetchDirectoryIndex(folderUrl);

  // Path A: Directory listing available (0 404 requests for missing probes or absent manifest.json)
  if (dirFiles) {
    if (dirFiles.has("manifest.json")) {
      try {
        const res = await fetch(dirFiles.get("manifest.json"), { cache: "no-store" });
        if (res.ok) {
          const manifestData = await res.json();
          const manifestItems = normalizeManifestItems(manifestData, prefix, overrides);
          const filtered = manifestItems.filter((item) => {
            const rel = item.src.startsWith(prefix) ? item.src.slice(prefix.length).toLowerCase() : null;
            return rel ? dirFiles.has(rel) : true;
          });
          return resolveBatchImages(filtered, (item, img) => ({
            numIndex: item.numIndex,
            src: item.src,
            img,
            override: item.override,
            manifestMeta: item.manifestMeta,
          }));
        }
      } catch {
        // Fall through to sequential scan of directory entries
      }
    }

    const candidates = [];
    for (let idx = 1; idx <= maxCount; idx++) {
      let matchedSrc = null;
      for (const ext of IMAGE_EXTENSIONS) {
        const name = `${idx}${ext}`;
        if (dirFiles.has(name)) {
          matchedSrc = `${prefix}${name}`;
          break;
        }
      }
      if (!matchedSrc) break;
      candidates.push({
        numIndex: idx,
        src: matchedSrc,
        override: overrides?.[idx] || null,
        manifestMeta: null,
      });
    }
    return resolveBatchImages(candidates, (item, img) => ({
      numIndex: item.numIndex,
      src: item.src,
      img,
      override: item.override,
      manifestMeta: null,
    }));
  }

  // Path B: Host disables directory listings -> check optional manifest.json, then sequential batch probe
  try {
    const manifestUrl = new URL("manifest.json", folderUrl);
    const res = await fetch(manifestUrl.href, { cache: "no-store" });
    if (res.ok) {
      const manifestData = await res.json();
      const manifestItems = normalizeManifestItems(manifestData, prefix, overrides);
      return resolveBatchImages(manifestItems, (item, img) => ({
        numIndex: item.numIndex,
        src: item.src,
        img,
        override: item.override,
        manifestMeta: item.manifestMeta,
      }));
    }
  } catch {
    // No manifest.json available; continue with batched sequential probing
  }

  const found = [];
  for (let start = 1; start <= maxCount; start += PROBE_BATCH_SIZE) {
    const end = Math.min(maxCount, start + PROBE_BATCH_SIZE - 1);
    const indices = [];
    for (let idx = start; idx <= end; idx++) indices.push(idx);
    const batch = await Promise.all(indices.map((idx) => probeSequentialIndex(prefix, idx)));
    let stopped = false;
    for (const hit of batch) {
      if (!hit) {
        stopped = true;
        break;
      }
      found.push({
        numIndex: hit.index,
        src: hit.src,
        img: hit.img,
        override: overrides?.[hit.index] || null,
        manifestMeta: null,
      });
    }
    if (stopped) break;
  }
  return found;
}
