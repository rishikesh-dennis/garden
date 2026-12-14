// Zero-Dependency Client-Side Binary JPEG EXIF Metadata Parser
// Extracts DateTimeOriginal / CreateDate, GPS coordinates + offline city gazetteer / cached reverse geocode, and Camera Model.

const GEO_CACHE_KEY = "garden_geo_cache";
const MAX_HEADER_BYTES = 131072; // 128 KB slice covers APP1 EXIF headers cleanly
const MONTHS_SHORT = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

const exifMemoryCache = new Map();

// Offline gazetteer for instant, zero-network city matching (India, Gulf & major international hubs)
const OFFLINE_GAZETTEER = [
  { name: "mangalore", lat: 12.9141, lon: 74.8560, radiusKm: 42 },
  { name: "udupi", lat: 13.3409, lon: 74.7421, radiusKm: 30 },
  { name: "vellore", lat: 12.9165, lon: 79.1325, radiusKm: 38 },
  { name: "bengaluru", lat: 12.9716, lon: 77.5946, radiusKm: 55 },
  { name: "mysuru", lat: 12.2958, lon: 76.6394, radiusKm: 35 },
  { name: "kochi", lat: 9.9312, lon: 76.2673, radiusKm: 40 },
  { name: "thrissur", lat: 10.5276, lon: 76.2144, radiusKm: 35 },
  { name: "thiruvananthapuram", lat: 8.5241, lon: 76.9366, radiusKm: 36 },
  { name: "coimbatore", lat: 11.0168, lon: 76.9558, radiusKm: 40 },
  { name: "chennai", lat: 13.0827, lon: 80.2707, radiusKm: 52 },
  { name: "mumbai", lat: 19.0760, lon: 72.8777, radiusKm: 55 },
  { name: "pune", lat: 18.5204, lon: 73.8567, radiusKm: 45 },
  { name: "goa", lat: 15.2993, lon: 74.1240, radiusKm: 55 },
  { name: "hyderabad", lat: 17.3850, lon: 78.4867, radiusKm: 52 },
  { name: "delhi", lat: 28.6139, lon: 77.2090, radiusKm: 58 },
  { name: "kolkata", lat: 22.5726, lon: 88.3639, radiusKm: 48 },
  { name: "jaipur", lat: 26.9124, lon: 75.7873, radiusKm: 42 },
  { name: "ahmedabad", lat: 23.0225, lon: 72.5714, radiusKm: 42 },
  { name: "chandigarh", lat: 30.7333, lon: 76.7794, radiusKm: 35 },
  { name: "doha", lat: 25.2854, lon: 51.5310, radiusKm: 45 },
  { name: "dubai", lat: 25.2048, lon: 55.2708, radiusKm: 52 },
  { name: "abu dhabi", lat: 24.4539, lon: 54.3773, radiusKm: 52 },
  { name: "muscat", lat: 23.5880, lon: 58.3829, radiusKm: 42 },
  { name: "singapore", lat: 1.3521, lon: 103.8198, radiusKm: 35 },
  { name: "london", lat: 51.5072, lon: -0.1276, radiusKm: 50 },
  { name: "paris", lat: 48.8566, lon: 2.3522, radiusKm: 45 },
  { name: "new york", lat: 40.7128, lon: -74.0060, radiusKm: 55 },
  { name: "san francisco", lat: 37.7749, lon: -122.4194, radiusKm: 45 },
  { name: "los angeles", lat: 34.0522, lon: -118.2437, radiusKm: 55 },
  { name: "tokyo", lat: 35.6762, lon: 139.6503, radiusKm: 55 },
  { name: "sydney", lat: -33.8688, lon: 151.2093, radiusKm: 48 },
];

const TYPE_SIZES = {
  1: 1, // BYTE
  2: 1, // ASCII
  3: 2, // SHORT
  4: 4, // LONG
  5: 8, // RATIONAL
  7: 1, // UNDEFINED
  9: 4, // SLONG
  10: 8, // SRATIONAL
};

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

function readGeoCache() {
  try {
    const raw = window.localStorage?.getItem(GEO_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeGeoCache(cache) {
  try {
    window.localStorage?.setItem(GEO_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Storage optional
  }
}

export function formatCoordsFallback(lat, lon) {
  const latDir = lat >= 0 ? "n" : "s";
  const lonDir = lon >= 0 ? "e" : "w";
  return `${Math.abs(lat).toFixed(2)}°${latDir}, ${Math.abs(lon).toFixed(2)}°${lonDir}`;
}

export function matchOfflineCity(lat, lon) {
  let best = null;
  let bestDist = Infinity;
  for (let i = 0; i < OFFLINE_GAZETTEER.length; i++) {
    const city = OFFLINE_GAZETTEER[i];
    const dist = haversineKm(lat, lon, city.lat, city.lon);
    if (dist <= city.radiusKm && dist < bestDist) {
      bestDist = dist;
      best = city.name;
    }
  }
  return best;
}

export async function resolveLocationFromCoords(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return "";
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180 || (lat === 0 && lon === 0)) return "";

  const offline = matchOfflineCity(lat, lon);
  if (offline) return offline;

  const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
  const cache = readGeoCache();
  if (cache[key]) return cache[key];

  if (typeof navigator !== "undefined" && navigator.onLine !== false) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1800);
      const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
        lat.toFixed(5)
      )}&longitude=${encodeURIComponent(lon.toFixed(5))}&localityLanguage=en`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        const place = String(
          data.city || data.locality || data.principalSubdivision || data.countryName || ""
        )
          .trim()
          .toLowerCase();
        if (place) {
          cache[key] = place;
          writeGeoCache(cache);
          return place;
        }
      }
    } catch {
      // Fall back gracefully if offline or blocked
    }
  }

  return formatCoordsFallback(lat, lon);
}

export function formatExifDate(rawStr) {
  if (!rawStr) return { dateText: "", compactDate: "", dateOnly: "", timeOnly: "" };
  const match = String(rawStr)
    .trim()
    .match(/^(\d{4})[:/-](\d{2})[:/-](\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!match) return { dateText: "", compactDate: "", dateOnly: "", timeOnly: "" };

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1980 || month < 1 || month > 12 || day < 1 || day > 31) {
    return { dateText: "", compactDate: "", dateOnly: "", timeOnly: "" };
  }

  const monthWord = MONTHS_SHORT[month - 1];
  const dd = String(day).padStart(2, "0");
  const mm = String(month).padStart(2, "0");
  const yy = String(year).slice(-2);
  const dateOnly = `${monthWord} ${dd}, ${year}`;

  if (match[4] !== undefined && match[5] !== undefined) {
    const hr24 = Number(match[4]);
    const min = String(Number(match[5])).padStart(2, "0");
    if (hr24 >= 0 && hr24 <= 23) {
      const ampm = hr24 >= 12 ? "pm" : "am";
      const hr12 = String(hr24 % 12 === 0 ? 12 : hr24 % 12).padStart(2, "0");
      const hr24Str = String(hr24).padStart(2, "0");
      const timeOnly = `${hr12}:${min} ${ampm}`;
      return {
        dateText: `${dateOnly} · ${timeOnly}`,
        compactDate: `${dd}.${mm}.${yy} · ${hr24Str}:${min}`,
        dateOnly,
        timeOnly,
      };
    }
  }

  return {
    dateText: dateOnly,
    compactDate: `${dd}.${mm}.${yy}`,
    dateOnly,
    timeOnly: "",
  };
}

function readAscii(view, offset, length) {
  let out = "";
  const end = Math.min(view.byteLength, offset + length);
  for (let i = offset; i < end; i++) {
    const code = view.getUint8(i);
    if (code === 0) break;
    if (code >= 32 && code <= 126) out += String.fromCharCode(code);
  }
  return out.trim();
}

function readTagValue(view, tiffStart, entryOffset, le) {
  const type = view.getUint16(entryOffset + 2, le);
  const count = view.getUint32(entryOffset + 4, le);
  const unitSize = TYPE_SIZES[type];
  if (!unitSize || !count || count > 4096) return null;

  const totalBytes = unitSize * count;
  const valOffset =
    totalBytes <= 4 ? entryOffset + 8 : tiffStart + view.getUint32(entryOffset + 8, le);

  if (valOffset < tiffStart || valOffset + totalBytes > view.byteLength) return null;

  if (type === 2) {
    return readAscii(view, valOffset, count);
  }

  const readSingle = (i) => {
    const pos = valOffset + i * unitSize;
    switch (type) {
      case 1:
      case 7:
        return view.getUint8(pos);
      case 3:
        return view.getUint16(pos, le);
      case 4:
        return view.getUint32(pos, le);
      case 9:
        return view.getInt32(pos, le);
      case 5: {
        const num = view.getUint32(pos, le);
        const den = view.getUint32(pos + 4, le);
        return den ? num / den : 0;
      }
      case 10: {
        const num = view.getInt32(pos, le);
        const den = view.getInt32(pos + 4, le);
        return den ? num / den : 0;
      }
      default:
        return null;
    }
  };

  if (count === 1) return readSingle(0);
  const arr = [];
  for (let i = 0; i < count; i++) arr.push(readSingle(i));
  return arr;
}

function readIfdEntries(view, tiffStart, ifdRelOffset, le) {
  const abs = tiffStart + ifdRelOffset;
  if (abs < tiffStart || abs + 2 > view.byteLength) return new Map();
  const count = view.getUint16(abs, le);
  const entries = new Map();
  if (count > 512) return entries;

  for (let i = 0; i < count; i++) {
    const entryOffset = abs + 2 + i * 12;
    if (entryOffset + 12 > view.byteLength) break;
    const tag = view.getUint16(entryOffset, le);
    const val = readTagValue(view, tiffStart, entryOffset, le);
    if (val !== null) entries.set(tag, val);
  }
  return entries;
}

function parseDmsToDecimal(dms, ref) {
  if (!Array.isArray(dms) || dms.length < 3) return null;
  const [deg, min, sec] = dms;
  if (![deg, min, sec].every(Number.isFinite)) return null;
  let dec = deg + min / 60 + sec / 3600;
  const r = String(ref || "").toUpperCase();
  if (r === "S" || r === "W") dec = -Math.abs(dec);
  if (Math.abs(dec) > 180) return null;
  return dec;
}

function normalizeCameraName(make, model) {
  const m = String(model || "").trim();
  const mk = String(make || "").trim();
  if (!m && !mk) return "";
  if (!m) return mk.toLowerCase();
  if (!mk) return m.toLowerCase();
  const mLow = m.toLowerCase();
  const mkLow = mk.toLowerCase();
  return mLow.startsWith(mkLow) || mLow.includes("iphone") || mLow.includes("pixel")
    ? mLow
    : `${mkLow} ${mLow}`;
}

/**
 * Synchronous binary TIFF/EXIF parser operating directly on an ArrayBuffer.
 */
export function parseExifTagsFromBuffer(buffer) {
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < 14) return null;
  const len = Math.min(buffer.byteLength, MAX_HEADER_BYTES);
  const view = new DataView(buffer, 0, len);

  // Verify JPEG SOI marker 0xFFD8
  if (view.getUint16(0, false) !== 0xffd8) return null;

  let pos = 2;
  let tiffStart = -1;

  while (pos + 4 <= len) {
    if (view.getUint8(pos) !== 0xff) break;
    const marker = view.getUint16(pos, false);
    if (marker === 0xffda || marker === 0xffd9) break; // SOS / EOI

    // Standalone markers without length
    if ((marker >= 0xffd0 && marker <= 0xffd9) || marker === 0xff01) {
      pos += 2;
      continue;
    }

    const segLen = view.getUint16(pos + 2, false);
    if (segLen < 2 || pos + 2 + segLen > len) break;

    if (marker === 0xffe1 && segLen >= 8) {
      // Check 6-byte "Exif\0\0" identifier
      if (
        view.getUint32(pos + 4, false) === 0x45786966 &&
        view.getUint16(pos + 8, false) === 0x0000
      ) {
        tiffStart = pos + 10;
        break;
      }
    }
    pos += 2 + segLen;
  }

  if (tiffStart < 0 || tiffStart + 8 > len) return null;

  const byteOrder = view.getUint16(tiffStart, false);
  const le = byteOrder === 0x4949 ? true : byteOrder === 0x4d4d ? false : null;
  if (le === null) return null;
  if (view.getUint16(tiffStart + 2, le) !== 0x002a) return null;

  const ifd0Offset = view.getUint32(tiffStart + 4, le);
  const ifd0 = readIfdEntries(view, tiffStart, ifd0Offset, le);

  const exifPtr = ifd0.get(0x8769);
  const exifIfd = Number.isInteger(exifPtr) ? readIfdEntries(view, tiffStart, exifPtr, le) : new Map();

  const gpsPtr = ifd0.get(0x8825);
  const gpsIfd = Number.isInteger(gpsPtr) ? readIfdEntries(view, tiffStart, gpsPtr, le) : new Map();

  const rawDate =
    exifIfd.get(0x9003) || // DateTimeOriginal
    exifIfd.get(0x9004) || // CreateDate
    ifd0.get(0x0132) || // DateTime
    "";

  const make = ifd0.get(0x010f) || "";
  const model = ifd0.get(0x0110) || "";
  const camera = normalizeCameraName(make, model);

  const lat = parseDmsToDecimal(gpsIfd.get(0x0002), gpsIfd.get(0x0001));
  const lon = parseDmsToDecimal(gpsIfd.get(0x0004), gpsIfd.get(0x0003));
  const dates = formatExifDate(rawDate);

  return {
    rawDate: String(rawDate || ""),
    ...dates,
    camera,
    lat,
    lon,
  };
}

export async function extractPhotoExifFromBuffer(buffer) {
  const parsed = parseExifTagsFromBuffer(buffer);
  if (!parsed) return {};
  const location =
    parsed.lat !== null && parsed.lon !== null
      ? await resolveLocationFromCoords(parsed.lat, parsed.lon)
      : "";
  return {
    rawDate: parsed.rawDate,
    dateText: parsed.dateText,
    compactDate: parsed.compactDate,
    dateOnly: parsed.dateOnly,
    timeOnly: parsed.timeOnly,
    camera: parsed.camera,
    lat: parsed.lat,
    lon: parsed.lon,
    location,
  };
}

/**
 * Fetches an image URL (reading up to 128 KB) and resolves parsed EXIF metadata + location.
 */
export async function extractPhotoExif(url) {
  const cleanUrl = String(url || "").trim();
  if (!cleanUrl) return {};
  if (exifMemoryCache.has(cleanUrl)) return exifMemoryCache.get(cleanUrl);

  const task = (async () => {
    try {
      const res = await fetch(cleanUrl, {
        headers: { Range: `bytes=0-${MAX_HEADER_BYTES - 1}` },
      });
      if (!res.ok) return {};
      const buf = await res.arrayBuffer();
      return await extractPhotoExifFromBuffer(buf);
    } catch {
      return {};
    }
  })();

  exifMemoryCache.set(cleanUrl, task);
  return task;
}

if (typeof window !== "undefined") {
  window.extractPhotoExif = extractPhotoExif;
}
