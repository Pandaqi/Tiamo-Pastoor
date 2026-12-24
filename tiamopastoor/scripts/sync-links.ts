#!/usr/bin/env bun
/**
 * Keep every book page's buy links and prices up to date.
 *
 *   bash scripts/sync-links.sh                 verify + refresh (uses the cache)
 *   bash scripts/sync-links.sh --refresh       ignore the cache, check every link
 *   bash scripts/sync-links.sh --dry-run       show what would change; no frontmatter edits (cache still updates)
 *   bash scripts/sync-links.sh --book wildebyte processes only matching book folders
 *   bash scripts/sync-links.sh --verbose       log every checked link
 *
 * How it works:
 * - Existing links are verified first (cheaply, from the cache until they are a week old).
 * - Prices are read from the store pages and updated in frontmatter.
 * - Wildebyte Arcades get at least one link per available format (ebook, paperback,
 *   hardcover), preferring Amazon and the author's existing store choices.
 * - The Saga of Life page gets the earliest paid bundles with one ebook and one paperback
 *   link each, in the language of the page (English links on index.md, Dutch on index.nl.md).
 * - Other finished books with fewer than two links get missing formats filled from the
 *   Amazon author catalogue and Apple Books.
 * - All discovery and verification results are cached in .sync-links-cache.json.
 * - Placeholder links (values that start with "@", such as "@TODO") are left alone
 *   and do not count as broken links.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dir, "..");
const CACHE_FILE = join(ROOT, ".sync-links-cache.json");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const AMAZON_AUTHOR_PAGE = "https://www.amazon.com/Tiamo-Pastoor/e/B0CRRY6PFX";
const SAGA_BASE = "https://thesagaoflife.com";

const argv = process.argv.slice(2);
const flag = (name: string) => argv.includes(`--${name}`);
const opt = (name: string, fallback: string) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : fallback;
};
if (flag("help")) {
  console.log(`Usage: bash scripts/sync-links.sh [options]

Options:
  --dry-run             show changes without writing frontmatter (still refreshes the cache)
  --refresh             ignore cached link checks
  --book <slug>         only process book folders whose path contains <slug>
  --max-age <days>      cache lifetime for successful checks (default 7)
  --saga-count <n>      number of earliest Saga of Life bundles to show (default 3)
  --verbose             log every link that is checked

The script updates links and price in content/books/**/index*.md.
Its cache lives in .sync-links-cache.json and is safe to delete.`);
  process.exit(0);
}
const DRY = flag("dry-run");
const REFRESH = flag("refresh");
const VERBOSE = flag("verbose");
const FILTER = opt("book", "");
const MAX_AGE_DAYS = Math.max(0, Number(opt("max-age", "7")) || 7);
const SAGA_COUNT = Math.max(1, Number(opt("saga-count", "3")) || 3);

type Format = "ebook" | "paperback" | "hardcover";
const FORMATS: Format[] = ["ebook", "paperback", "hardcover"];
const FORMAT_LABEL: Record<Format, string> = { ebook: "Ebook", paperback: "Paperback", hardcover: "Hardcover" };
const OTHER_STORE_LABEL: Record<"en" | "nl", string> = { en: "Other major stores", nl: "Andere grote winkels" };
const SAGA_STORE_LABEL: Record<string, string> = {
  amazon: "Amazon",
  bol: "Bol.com",
  apple: "Apple Books",
  kobo: "Kobo",
  bn: "Barnes & Noble",
};
const DAY = 86_400_000;

interface PageLink {
  key: string;
  value: string;
  lang?: string;
}
interface PagePrice {
  key: string;
  value: number | string;
}
interface CacheEntry {
  checkedAt: number;
  status: number;
  ok: boolean;
  store: string;
  title?: string;
  format?: Format;
  price?: number;
  currency?: string;
  preorder?: boolean;
  formats?: Partial<Record<Format, string>>;
  note?: string;
}
interface SagaButton {
  href: string;
  label: string;
  format: Format;
  store: string;
  price?: number;
  currency?: string;
}
interface SagaBundle {
  slug: string;
  title: string;
  buttons: SagaButton[];
}
interface CacheData {
  version: 1;
  urls: Record<string, CacheEntry>;
  amazonCatalog?: { fetchedAt: number; asins: string[] };
  itunes?: Record<string, { fetchedAt: number; results: any[] }>;
  saga?: Record<string, { fetchedAt: number; bundles: SagaBundle[] }>;
}

let cache: CacheData = { version: 1, urls: {} };
let cacheHits = 0;
if (!REFRESH && existsSync(CACHE_FILE)) {
  try {
    const parsed = JSON.parse(readFileSync(CACHE_FILE, "utf8"));
    if (parsed?.version === 1 && parsed.urls) cache = parsed;
  } catch {
    console.warn("Could not read the cache; starting fresh.");
  }
}
let cacheDirty = false;
let saveCounter = 0;
function saveCache(force = false) {
  if (!cacheDirty && !force) return;
  writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 1));
  cacheDirty = false;
  saveCounter = 0;
}
const fresh = (entry: CacheEntry | undefined) => {
  if (!entry || REFRESH) return false;
  const ttl = (entry.ok ? MAX_AGE_DAYS : Math.min(MAX_AGE_DAYS, 1)) * DAY;
  return Date.now() - entry.checkedAt < ttl;
};
const catalogFresh = (at: number | undefined) => !!at && !REFRESH && Date.now() - at < MAX_AGE_DAYS * DAY;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const clean = (s: string) =>
  decodeHtml(s)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
function decodeHtml(s: string) {
  return s
    .replaceAll("&amp;", "&")
    .replaceAll("&#39;", "'")
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&#34;", '"')
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&nbsp;", " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}
function normText(s: string) {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
function titleMatches(productTitle: string, hints: string[]) {
  const pt = normText(productTitle);
  if (!pt) return false;
  const ptTokens = new Set(pt.split(" ").filter(Boolean));
  for (const hint of hints) {
    const ht = normText(hint);
    if (!ht) continue;
    if (pt.includes(ht)) return true;
    const tokens = ht.split(" ").filter((t) => t.length > 2);
    if (tokens.length > 0 && tokens.filter((t) => ptTokens.has(t)).length / tokens.length >= 0.8) return true;
  }
  return false;
}
function parseMoney(text: string): { amount: number; currency: string } | null {
  const m = text.match(/([$€£])\s*([0-9][0-9.,]*)/) ?? text.match(/([0-9][0-9.,]*)\s*(€|EUR|\$|USD|£|GBP)/);
  if (!m) return null;
  let symbol: string;
  let raw: string;
  if ("$€£".includes(m[1])) {
    symbol = m[1];
    raw = m[2];
  } else {
    raw = m[1];
    symbol = m[2];
  }
  const currency =
    symbol === "$" || symbol === "USD" ? "USD" : symbol === "€" || symbol === "EUR" ? "EUR" : "GBP";
  raw = raw.replace(/[^\d.,]/g, "");
  const lastComma = raw.lastIndexOf(",");
  const lastDot = raw.lastIndexOf(".");
  let num: number;
  if (lastComma >= 0 && lastDot >= 0) {
    const decimal = lastComma > lastDot ? "," : ".";
    const thousands = decimal === "," ? "." : ",";
    num = Number(raw.replaceAll(thousands, "").replace(decimal, "."));
  } else if (lastComma >= 0 && raw.length - lastComma - 1 === 2) {
    num = Number(raw.replace(",", "."));
  } else if (lastDot >= 0 && raw.length - lastDot - 1 <= 2) {
    num = Number(raw);
  } else {
    num = Number(raw.replace(/[.,]/g, ""));
  }
  return Number.isFinite(num) ? { amount: num, currency } : null;
}
function round2(n: number) {
  return Math.round(n * 100) / 100;
}
function formatFromWord(word: string): Format | undefined {
  const w = word.toLowerCase();
  if (w.includes("kindle") || w.includes("ebook") || w.includes("e-book")) return "ebook";
  if (w.includes("paperback")) return "paperback";
  if (w.includes("hardcover")) return "hardcover";
  return undefined;
}
function formatOfPriceKey(key: string): Format | undefined {
  return formatFromWord(String(key).replace(/[^a-z-]/gi, ""));
}

function amazonHostOf(url: string) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host.startsWith("amazon.") ? host : "";
  } catch {
    return "";
  }
}
function amazonAsin(url: string) {
  return url.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/)?.[1] ?? "";
}
function amazonHeaders(host: string): Record<string, string> {
  if (host === "amazon.com")
    return { "Accept-Language": "en-US,en;q=0.9", Cookie: "i18n-prefs=USD; lc-main=en_US" };
  if (host === "amazon.nl")
    return { "Accept-Language": "nl-NL,nl;q=0.9", Cookie: "i18n-prefs=EUR; lc-main=nl_NL" };
  if (host === "amazon.co.uk")
    return { "Accept-Language": "en-GB,en;q=0.9", Cookie: "i18n-prefs=GBP; lc-main=en_GB" };
  return { "Accept-Language": "en-US,en;q=0.9" };
}
const HOST_THROTTLE: Record<string, number> = {
  "amazon.com": 700,
  "amazon.nl": 700,
  "amazon.co.uk": 700,
  "bol.com": 550,
  "www.bol.com": 550,
  "itunes.apple.com": 350,
};
const hostNextAt = new Map<string, number>();
async function fetchText(url: string, headers: Record<string, string> = {}, timeoutMs = 30000) {
  const host = (() => {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  })();
  const throttle = HOST_THROTTLE[host] ?? (host.startsWith("amazon.") ? 700 : 150);
  for (let attempt = 0; attempt < 2; attempt++) {
    const wait = Math.max(0, (hostNextAt.get(host) ?? 0) - Date.now());
    if (wait > 0) await sleep(wait);
    hostNextAt.set(host, Date.now() + throttle);
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": UA, ...headers },
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await res.text();
      if ((res.status === 429 || res.status >= 500) && attempt === 0) {
        await sleep(1800);
        continue;
      }
      return { status: res.status, text, url: res.url };
    } catch (e) {
      if (attempt === 0) {
        await sleep(1200);
        continue;
      }
      return { status: 0, text: String(e), url };
    }
  }
  return { status: 0, text: "", url };
}

function cacheKeyFor(url: string) {
  const host = amazonHostOf(url);
  if (host && amazonAsin(url)) return `https://${host}/dp/${amazonAsin(url)}`;
  return url.replace(/[?#].*$/, "").replace(/\/+$/, "");
}

async function checkAmazon(url: string): Promise<CacheEntry> {
  const host = amazonHostOf(url);
  const asin = amazonAsin(url);
  const now = Date.now();
  if (!host || !asin) {
    return { checkedAt: now, status: 0, ok: false, store: "amazon", note: "no ASIN" };
  }
  const fetchUrl =
    host === "amazon.com" ? `https://www.amazon.com/dp/${asin}?currency=USD` : `https://${host}/dp/${asin}`;
  const r = await fetchText(fetchUrl, amazonHeaders(host));
  if (r.status !== 200) {
    return { checkedAt: now, status: r.status, ok: false, store: "amazon" };
  }
  const html = r.text;
  const title = clean(html.match(/id="productTitle"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? "");
  const desc = decodeHtml(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "");
  const formats: Partial<Record<Format, string>> = {};
  for (const m of html.matchAll(
    /"defaultAsin":"([A-Z0-9]{10})","dimensionValueState":"[A-Z]+","dimensionValueDisplayText":"([^"]+)"/g,
  )) {
    const fmt = formatFromWord(m[2]);
    if (fmt) formats[fmt] = m[1];
  }
  let format: Format | undefined;
  for (const fmt of FORMATS) if (formats[fmt] === asin) format = fmt;
  if (!format) {
    if (/\bkindle edition\b/i.test(desc)) format = "ebook";
    else {
      const fmtLabel = html.match(/Format:\s*<\/span>\s*<span[^>]*>([^<]+)</i)?.[1];
      const aria = html.match(/aria-label="(Paperback|Hardcover|Kindle Edition) from /i)?.[1];
      const detail = html.match(/id="productDetails_feature_div"[\s\S]{0,5000}/)?.[0] ?? "";
      format =
        formatFromWord(fmtLabel ?? "") ??
        formatFromWord(aria ?? "") ??
        (/hardcover/i.test(detail) ? "hardcover" : /paperback/i.test(detail) ? "paperback" : undefined);
      if (!format && /kindle/i.test(detail)) format = "ebook";
    }
  }
  let price: number | undefined;
  let currency: string | undefined;
  const priceText =
    html.match(/class="aok-offscreen[^"]*"[^>]*>\s*([$€£]\s*[0-9][0-9.,]*)/)?.[1] ??
    html.match(/class="a-offscreen">\s*([$€£]\s*[0-9][0-9.,]*)/)?.[1];
  if (priceText) {
    const money = parseMoney(priceText);
    if (money) {
      price = money.amount;
      currency = money.currency;
    }
  }
  const preorder = /This title will be released|Pre-order Price Guarantee|Pre-order now/i.test(html);
  const ok = !!title || /add to cart|add to basket|pre-order|kindle edition|paperback/i.test(html);
  return {
    checkedAt: now,
    status: r.status,
    ok,
    store: "amazon",
    title: title || undefined,
    format,
    price,
    currency,
    preorder,
    formats: Object.keys(formats).length ? formats : undefined,
    note: ok ? undefined : "unparsed page",
  };
}
async function checkBooks2Read(url: string): Promise<CacheEntry> {
  const now = Date.now();
  const key = url.match(/books2read\.com\/(?:u|b)\/([A-Za-z0-9]+)/)?.[1];
  if (!key) return { checkedAt: now, status: 0, ok: false, store: "books2read", note: "no key" };
  const r = await fetchText(`https://books2read.com/links/api/ubls/${key}/`);
  if (r.status !== 200) return { checkedAt: now, status: r.status, ok: false, store: "books2read" };
  try {
    const data = JSON.parse(r.text);
    const title = String(data.book_display_title ?? "").trim();
    return {
      checkedAt: now,
      status: r.status,
      ok: !!title,
      store: "books2read",
      title,
      format: "ebook",
      note: data.author_display_name ? `by ${data.author_display_name}` : undefined,
    };
  } catch {
    return { checkedAt: now, status: r.status, ok: false, store: "books2read", note: "bad JSON" };
  }
}
async function checkBol(url: string): Promise<CacheEntry> {
  const now = Date.now();
  const r = await fetchText(url, { "Accept-Language": "nl-NL,nl;q=0.9" });
  if (r.status !== 200) return { checkedAt: now, status: r.status, ok: false, store: "bol" };
  const html = r.text;
  // Keep the page title before replacing it with the cleaner product name: Bol puts
  // "(ebook)" only in og:title, and a book can be sold as both ebook and paperback.
  const rawTitle = decodeHtml(
    html.match(/<meta property="og:title" content="([^"]*)"/)?.[1] ??
      html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ??
      "",
  ).trim();
  const format: Format = /\(ebook\)|\bebook\b|\be-book\b|-ebook/i.test(`${rawTitle} ${url} ${r.url ?? ""}`)
    ? "ebook"
    : /hardcover/i.test(`${rawTitle} ${url}`)
      ? "hardcover"
      : "paperback";

  const flat: any[] = [];
  const pushDeep = (node: any) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const x of node) pushDeep(x);
      return;
    }
    flat.push(node);
    for (const value of Object.values(node)) if (value && typeof value === "object") pushDeep(value);
  };
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const obj = JSON.parse(m[1]);
      pushDeep(obj);
    } catch {}
  }
  const typeOf = (item: any) => String(item?.["@type"] ?? "");
  const isProduct = (item: any) => /book|product/i.test(typeOf(item));
  const productName = flat.find((x) => isProduct(x) && typeof x.name === "string" && x.name.trim())?.name;
  const title = String(productName ?? rawTitle).trim() || rawTitle;

  const normUrl = (u: any) =>
    String(u ?? "")
      .replace(/^https?:\/\//, "")
      .replace(/^\/\//, "")
      .replace(/[?#].*$/, "")
      .replace(/\/+$/, "");
  const offersOf = (offer: any) => (Array.isArray(offer) ? offer : offer ? [offer] : []);
  const priceOfOffer = (offer: any): number | undefined => {
    for (const o of offersOf(offer)) {
      const p = Number(o?.price ?? NaN);
      if (Number.isFinite(p) && p > 0) return p;
    }
    return undefined;
  };
  const currencyOfOffer = (offer: any): string | undefined => {
    for (const o of offersOf(offer)) if (o?.priceCurrency) return String(o.priceCurrency).toUpperCase();
    return undefined;
  };
  let price: number | undefined;
  let currency: string | undefined;

  // Newer pages wrap both formats in a ProductGroup; each hasVariant links to its own URL.
  for (const group of flat.filter((x) => /ProductGroup/i.test(typeOf(x)))) {
    const variants: any[] = Array.isArray(group.hasVariant) ? group.hasVariant : [];
    const variantMatchesFormat = (v: any) => {
      const vu = String(v?.url ?? "");
      if (format === "ebook") return /-ebook\b|ebook/i.test(vu);
      if (format === "hardcover") return /hardcover/i.test(vu);
      return !/ebook|e-book/i.test(vu);
    };
    const match =
      variants.find((v) => normUrl(v?.url) && (normUrl(v.url) === normUrl(r.url) || normUrl(v.url) === normUrl(url))) ??
      variants.find(variantMatchesFormat);
    if (match) {
      price = priceOfOffer(match.offers);
      currency = currencyOfOffer(match.offers);
      if (price !== undefined) break;
    }
  }
  // Some Bol pages list one Book entry per format in workExample (bookFormat ends in
  // EBook or Paperback); the price lives on offers or on the ebook's ReadAction.
  if (price === undefined) {
    for (const product of flat.filter((x) => isProduct(x) && Array.isArray(x.workExample))) {
      for (const example of product.workExample) {
        const bf = String(example?.bookFormat ?? "");
        const matchesFormat =
          format === "ebook" ? /ebook/i.test(bf) : format === "hardcover" ? /hardcover/i.test(bf) : /paperback/i.test(bf);
        if (!matchesFormat) continue;
        const offer = example?.offers ?? example?.potentialAction?.expectsAcceptanceOf;
        const p = priceOfOffer(offer);
        if (p !== undefined) {
          price = p;
          currency = currencyOfOffer(offer);
          break;
        }
      }
      if (price !== undefined) break;
    }
  }
  // A plain Product/Book with a single offer.
  if (price === undefined) {
    for (const item of flat.filter((x) => isProduct(x) && x.offers)) {
      const p = priceOfOffer(item.offers);
      if (p !== undefined) {
        price = p;
        currency = currencyOfOffer(item.offers);
        break;
      }
    }
  }
  return {
    checkedAt: now,
    status: r.status,
    ok: !!title,
    store: "bol",
    title: title || undefined,
    format,
    price,
    currency,
  };
}
async function checkApple(url: string): Promise<CacheEntry> {
  const now = Date.now();
  const id = url.match(/id(\d+)/)?.[1];
  if (!id) return { checkedAt: now, status: 0, ok: false, store: "apple", note: "no id" };
  const country =
    url.match(/books\.apple\.com\/([a-z]{2})\//)?.[1] ??
    url.match(/itunes\.apple\.com\/([a-z]{2})\//)?.[1] ??
    "us";
  const r = await fetchText(`https://itunes.apple.com/lookup?id=${id}&entity=ebook&country=${country}`);
  if (r.status !== 200) return { checkedAt: now, status: r.status, ok: false, store: "apple" };
  try {
    const data = JSON.parse(r.text);
    const b = data.results?.[0];
    if (!b) return { checkedAt: now, status: 200, ok: false, store: "apple", note: "not found" };
    const money = b.formattedPrice ? parseMoney(String(b.formattedPrice)) : null;
    return {
      checkedAt: now,
      status: 200,
      ok: true,
      store: "apple",
      title: String(b.trackName ?? ""),
      format: "ebook",
      price: money?.amount,
      currency: money?.currency,
    };
  } catch {
    return { checkedAt: now, status: r.status, ok: false, store: "apple", note: "bad JSON" };
  }
}
async function checkGeneric(url: string, store: string): Promise<CacheEntry> {
  const now = Date.now();
  const headers: Record<string, string> =
    store === "kobo" || store === "bn" || store === "twm" ? { "Accept-Language": "en-US,en;q=0.9" } : {};
  const r = await fetchText(url, headers);
  const title = clean(
    r.text.match(/<meta property="og:title" content="([^"]*)"/)?.[1] ??
      r.text.match(/<meta name="twitter:title" content="([^"]*)"/)?.[1] ??
      r.text.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1] ??
      "",
  );
  // 403/429 from shops that block bots still means the link exists; 404/410 is broken.
  const ok = (r.status >= 200 && r.status < 400) || r.status === 403 || r.status === 429;
  return {
    checkedAt: now,
    status: r.status,
    ok,
    store,
    title: title || undefined,
    note: ok ? undefined : `HTTP ${r.status}`,
  };
}
function storeOf(url: string): string {
  let host = "";
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "invalid";
  }
  if (host.startsWith("amazon.")) return "amazon";
  if (host === "books2read.com") return "books2read";
  if (host === "bol.com") return "bol";
  if (host === "books.apple.com" || host === "geo.itunes.apple.com" || host === "itunes.apple.com") return "apple";
  if (host.includes("kobo.com")) return "kobo";
  if (host.includes("barnesandnoble.com")) return "bn";
  if (host.includes("thewaywardmelody.com")) return "twm";
  if (host.includes("mijnbestseller.nl")) return "mijnbestseller";
  if (host.includes("bookmundo.com")) return "bookmundo";
  if (host.includes("bruna.nl")) return "bruna";
  if (host.includes("bravenewbooks.nl")) return "brave";
  if (host.includes("thesagaoflife.com")) return "saga";
  return "generic";
}
async function checkUrl(url: string, hints: string[] = []): Promise<CacheEntry> {
  const key = cacheKeyFor(url);
  const cached = cache.urls[key];
  if (fresh(cached)) {
    cacheHits++;
    if (VERBOSE) console.log(`  [cached ${cached.ok ? "ok" : "bad"}] ${url}${cached.title ? ` — ${cached.title}` : ""}`);
    return cached;
  }
  const store = storeOf(url);
  if (VERBOSE) console.log(`  [check] ${url}`);
  let entry: CacheEntry;
  if (store === "amazon") entry = await checkAmazon(url);
  else if (store === "books2read") entry = await checkBooks2Read(url);
  else if (store === "bol") entry = await checkBol(url);
  else if (store === "apple") entry = await checkApple(url);
  else entry = await checkGeneric(url, store);
  cache.urls[key] = entry;
  cacheDirty = true;
  if (++saveCounter >= 10) saveCache(true);
  if (hints.length && entry.title && !titleMatches(entry.title, hints)) {
    if (VERBOSE) console.log(`  [warning] title differs: "${entry.title}" vs ${JSON.stringify(hints)}`);
  }
  return entry;
}

function readPage(path: string) {
  const text = readFileSync(path, "utf8");
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  let data: any;
  try {
    data = Bun.YAML.parse(m[1]);
  } catch (e) {
    console.warn(`Skipping ${relative(ROOT, path)}: invalid YAML (${e})`);
    return null;
  }
  const links: PageLink[] = Array.isArray(data.links)
    ? data.links
        .map((l: any) => ({
          key: String(l?.key ?? "").trim(),
          value: String(l?.value ?? "").trim(),
          ...(l?.lang ? { lang: String(l.lang) } : {}),
        }))
        .filter((l: PageLink) => l.key && l.value)
    : [];
  const prices: PagePrice[] = Array.isArray(data.price)
    ? data.price
        .map((p: any) => {
          const raw = p?.value;
          const n = typeof raw === "number" ? raw : Number(String(raw ?? "").replace(",", "."));
          return {
            key: String(p?.key ?? "").trim(),
            value: Number.isFinite(n) && String(raw ?? "").trim() !== "" ? n : String(raw ?? ""),
          };
        })
        .filter((p: PagePrice) => p.key)
    : [];
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  return {
    path,
    rel: relative(ROOT, path).replaceAll("\\", "/"),
    dir: path.slice(0, Math.max(path.lastIndexOf("\\"), path.lastIndexOf("/"))),
    lang: path.endsWith(".nl.md") ? ("nl" as const) : ("en" as const),
    text,
    fm: m[1],
    fmRaw: m[0],
    eol,
    data,
    links,
    prices,
  };
}
type Page = NonNullable<ReturnType<typeof readPage>>;

function yamlKey(s: string) {
  return /^[A-Za-z0-9_.-]+$/.test(s) && !/^(true|false|null|yes|no|on|off)$/i.test(s) && !/^-?[0-9.]+$/.test(s)
    ? s
    : JSON.stringify(s);
}
function yamlValue(s: string) {
  return /^[A-Za-z0-9_.:/?=&%+~@-]+$/.test(s) && !s.startsWith("-") ? s : JSON.stringify(s);
}
function serializeLinkBlock(links: PageLink[]) {
  if (links.length === 0) return ["links: []"];
  const out = ["links:"];
  for (const l of links) {
    out.push(`  - key: ${yamlKey(l.key)}`);
    out.push(`    value: ${yamlValue(l.value)}`);
    if (l.lang) out.push(`    lang: ${l.lang}`);
  }
  return out;
}
function serializePriceBlock(prices: PagePrice[]) {
  if (prices.length === 0) return ['price: ""'];
  const out = ["price:"];
  for (const p of prices) {
    out.push(`  - key: ${yamlKey(p.key)}`);
    const v = typeof p.value === "number" && Number.isFinite(p.value) ? String(round2(p.value)) : yamlValue(String(p.value));
    out.push(`    value: ${v}`);
  }
  return out;
}
function replaceBlock(fmLines: string[], key: string, block: string[]) {
  const start = fmLines.findIndex((line) => new RegExp(`^${key}\\s*:`).test(line));
  if (start < 0) {
    const next = [...fmLines];
    if (next.length && next[next.length - 1].trim() !== "") next.push("");
    next.push(...block);
    return next;
  }
  let end = start + 1;
  while (end < fmLines.length && !/^[A-Za-z0-9_-]+\s*:/.test(fmLines[end])) end++;
  let contentEnd = end;
  while (contentEnd > start + 1 && fmLines[contentEnd - 1].trim() === "") contentEnd--;
  return [...fmLines.slice(0, start), ...block, ...fmLines.slice(contentEnd)];
}
const sameLinks = (a: PageLink[], b: PageLink[]) =>
  a.length === b.length && a.every((l, i) => l.key === b[i].key && l.value === b[i].value && (l.lang ?? "") === (b[i].lang ?? ""));
const samePrices = (a: PagePrice[], b: PagePrice[]) =>
  a.length === b.length &&
  a.every((p, i) => p.key === b[i].key && Number(p.value) === Number(b[i].value) && typeof p.value === typeof b[i].value);
function writePage(page: Page, links: PageLink[], prices: PagePrice[]) {
  if (sameLinks(page.links, links) && samePrices(page.prices, prices)) return false;
  if (DRY) return true;
  let fmLines = page.fm.split(/\r?\n/);
  if (!sameLinks(page.links, links)) fmLines = replaceBlock(fmLines, "links", serializeLinkBlock(links));
  if (!samePrices(page.prices, prices)) fmLines = replaceBlock(fmLines, "price", serializePriceBlock(prices));
  const suffix = page.text.slice(page.fmRaw.length);
  const next = `---${page.eol}${fmLines.join(page.eol)}${page.eol}---${suffix}`;
  writeFileSync(page.path, next);
  return true;
}

// ---- Amazon author catalogue (for discovering missing formats) -------------

interface CatalogProduct {
  asin: string;
  title: string;
  format?: Format;
  price?: number;
  currency?: string;
  preorder?: boolean;
}
async function ensureAmazonCatalog() {
  if (catalogFresh(cache.amazonCatalog?.fetchedAt) && cache.amazonCatalog?.asins?.length) return;
  const r = await fetchText(AMAZON_AUTHOR_PAGE, amazonHeaders("amazon.com"));
  const asins = [...new Set(r.text.match(/\bB0[A-Z0-9]{8}\b/g) ?? [])];
  if (!asins.length) {
    console.warn("Amazon author page returned no ASINs; skipping Amazon discovery.");
    cache.amazonCatalog = { fetchedAt: Date.now(), asins: [] };
    cacheDirty = true;
    return;
  }
  if (VERBOSE) console.log(`Amazon author page: ${asins.length} products to check`);
  let count = 0;
  for (const asin of asins) {
    const url = `https://www.amazon.com/dp/${asin}`;
    const key = cacheKeyFor(url);
    if (!fresh(cache.urls[key])) {
      cache.urls[key] = await checkAmazon(url);
      cacheDirty = true;
      if (++count % 4 === 0) saveCache(true);
    }
  }
  cache.amazonCatalog = { fetchedAt: Date.now(), asins };
  cacheDirty = true;
  saveCache(true);
}
function catalogProducts(): CatalogProduct[] {
  const asins = cache.amazonCatalog?.asins ?? [];
  const out: CatalogProduct[] = [];
  for (const asin of asins) {
    const entry = cache.urls[cacheKeyFor(`https://www.amazon.com/dp/${asin}`)];
    if (!entry?.ok || !entry.title) continue;
    out.push({
      asin,
      title: entry.title,
      format: entry.format,
      price: entry.currency === "USD" ? entry.price : undefined,
      currency: entry.currency,
      preorder: entry.preorder,
    });
  }
  return out;
}
function amazonProductsFor(hints: string[], format?: Format) {
  return catalogProducts().filter(
    (p) => (!format || p.format === format) && titleMatches(p.title, hints),
  );
}

// ---- Apple Books catalogue -------------------------------------------------

async function ensureItunes(country: string) {
  const cached = cache.itunes?.[country];
  if (cached && catalogFresh(cached.fetchedAt)) return cached.results;
  const r = await fetchText(
    `https://itunes.apple.com/search?term=${encodeURIComponent("Tiamo Pastoor")}&entity=ebook&limit=200&country=${country}`,
  );
  let results: any[] = [];
  try {
    results = JSON.parse(r.text).results ?? [];
  } catch {}
  cache.itunes ??= {};
  cache.itunes[country] = { fetchedAt: Date.now(), results };
  cacheDirty = true;
  saveCache(true);
  return results;
}
async function findAppleBook(hints: string[], country: string) {
  const results = await ensureItunes(country);
  for (const b of results) {
    if (!titleMatches(String(b.trackName ?? ""), hints)) continue;
    if (!/tiamo pastoor/i.test(String(b.artistName ?? b.sellerName ?? ""))) continue;
    const money = b.formattedPrice ? parseMoney(String(b.formattedPrice)) : null;
    return {
      title: String(b.trackName),
      url: String(b.trackViewUrl ?? "").replace(/\?uo=4$/, ""),
      price: money?.amount,
      currency: money?.currency,
    };
  }
  return null;
}

// ---- Saga of Life bundles --------------------------------------------------

function sagaButtonsFromHtml(html: string): SagaButton[] {
  const out: SagaButton[] = [];
  for (const m of html.matchAll(/<a\s+class="?buy-btn[^"]*"?[^>]*href=["']?([^"' >]+)["']?[^>]*>([\s\S]*?)<\/a>/g)) {
    const href = decodeHtml(m[1]).trim();
    const label = clean(m[2]);
    if (!/^https?:/i.test(href)) continue;
    const format = /^e-?book/i.test(label) ? "ebook" : /^paperback/i.test(label) ? "paperback" : /^hardcover/i.test(label) ? "hardcover" : null;
    if (!format) continue;
    const store = /barnes\s*&\s*noble/i.test(label)
      ? "bn"
      : /apple books/i.test(label)
        ? "apple"
        : /bol\.com/i.test(label)
          ? "bol"
          : /kobo/i.test(label)
            ? "kobo"
            : /amazon/i.test(label)
              ? "amazon"
              : "";
    if (!store) continue;
    const money = parseMoney(label);
    out.push({ href, label, format, store, price: money?.amount, currency: money?.currency });
  }
  return out;
}
async function ensureSagaBundles(lang: "en" | "nl") {
  const cached = cache.saga?.[lang];
  if (cached && catalogFresh(cached.fetchedAt)) return cached.bundles;
  const index = await fetchText(`${SAGA_BASE}/${lang}/bundle/`);
  const slugs: string[] = [];
  for (const m of index.text.matchAll(new RegExp(`href=["']?/${lang}/books/([a-z0-9-]+)/?["']?`, "g"))) {
    if (!slugs.includes(m[1])) slugs.push(m[1]);
  }
  // The bundle page lists the newest books first; the earliest books are the entry point.
  const earliest = [...slugs].reverse().slice(0, SAGA_COUNT);
  const bundles: SagaBundle[] = [];
  for (const slug of earliest) {
    const page = await fetchText(`${SAGA_BASE}/${lang}/books/${slug}/`);
    if (page.status !== 200) continue;
    const title = decodeHtml(
      clean(page.text.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? slug).split(" | ")[0],
    );
    bundles.push({ slug, title: title || slug, buttons: sagaButtonsFromHtml(page.text) });
  }
  cache.saga ??= {};
  cache.saga[lang] = { fetchedAt: Date.now(), bundles };
  cacheDirty = true;
  saveCache(true);
  return bundles;
}
function chooseSagaButton(buttons: SagaButton[], format: Format, lang: "en" | "nl") {
  const prefs =
    lang === "nl"
      ? format === "ebook"
        ? ["bol", "amazon", "apple", "kobo", "bn"]
        : ["bol", "amazon", "bn"]
      : format === "ebook"
        ? ["amazon", "apple", "kobo", "bn", "bol"]
        : ["amazon", "bn", "bol"];
  for (const store of prefs) {
    for (const b of buttons) {
      if (b.format !== format || b.store !== store) continue;
      // amazon.nl sometimes shows a marketplace reseller price far above the book price
      if (lang === "nl" && store === "amazon" && (b.price ?? 0) > 30) continue;
      return b;
    }
  }
  return null;
}
async function buildSagaForLanguage(lang: "en" | "nl") {
  const bundles = await ensureSagaBundles(lang);
  const links: PageLink[] = [];
  const prices: PagePrice[] = [];
  for (const bundle of bundles) {
    for (const format of ["ebook", "paperback"] as Format[]) {
      const button = chooseSagaButton(bundle.buttons, format, lang);
      if (!button) continue;
      const storeLabel = SAGA_STORE_LABEL[button.store] ?? button.store;
      links.push({
        key: `${bundle.title} - ${FORMAT_LABEL[format]} (${storeLabel})`,
        value: button.href,
      });
      const checked = await checkUrl(button.href);
      // Prefer the price on the store page itself: the bundle site's label can show a
      // marketplace/shipping price (for example EUR on an amazon.com paperback).
      const useVerified = checked.ok && checked.price !== undefined;
      const price = useVerified ? checked.price! : button.price;
      if (price !== undefined) {
        prices.push({ key: `${FORMAT_LABEL[format]} - ${bundle.title}`, value: round2(price) });
      }
    }
  }
  return { links, prices };
}

// ---- Book planning ---------------------------------------------------------

const LABEL = (format: Format, store: string, lang: "en" | "nl") =>
  format === "ebook" && store === "other"
    ? `Ebook (${OTHER_STORE_LABEL[lang]})`
    : `${FORMAT_LABEL[format]} (${store})`;

function expectedCurrency(data: any) {
  const raw = data?.language;
  const list = (Array.isArray(raw) ? raw : [raw]).map((x) => String(x ?? "").toLowerCase());
  const hasNl = list.some((x) => x.startsWith("nl"));
  const hasEn = list.some((x) => x.startsWith("en"));
  return hasNl && !hasEn ? "EUR" : "USD";
}
function formatsInLabel(key: string) {
  const out = new Set<Format>();
  if (/\be-?books?\b/i.test(key)) out.add("ebook");
  if (/paperback/i.test(key)) out.add("paperback");
  if (/hardcover/i.test(key)) out.add("hardcover");
  return out;
}
type Candidate = { amount: number; currency: string; priority: number };
function collectCandidates(page: Page, entries: Map<string, CacheEntry>, expectedCur: string) {
  const map = new Map<Format, Candidate[]>();
  const add = (fmt: Format | undefined, amount: number | undefined, currency: string | undefined, priority: number) => {
    if (!fmt || amount === undefined || !Number.isFinite(amount)) return;
    if (currency !== expectedCur) return;
    if (!map.has(fmt)) map.set(fmt, []);
    map.get(fmt)!.push({ amount, currency, priority });
  };
  for (const link of page.links) {
    const entry = entries.get(cacheKeyFor(link.value));
    if (!entry?.ok) continue;
    if (entry.store === "amazon" && entry.price !== undefined) add(entry.format, entry.price, entry.currency, 15);
    if (entry.store === "bol" && entry.price !== undefined) add(entry.format, entry.price, entry.currency, 10);
    if (entry.store === "apple" && entry.price !== undefined) add("ebook", entry.price, entry.currency, 20);
  }
  return map;
}
function applyPriceCandidates(prices: PagePrice[], candidates: Map<Format, Candidate[]>) {
  return prices.map((p) => {
    const fmt = formatOfPriceKey(p.key);
    if (!fmt) return p;
    const best = (candidates.get(fmt) ?? []).sort((a, b) => a.priority - b.priority)[0];
    if (!best) return p;
    const next = round2(best.amount);
    if (Math.abs(Number(p.value) - next) < 0.005) return p;
    return { ...p, value: next };
  });
}
function validHttpUrl(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}
function isPlaceholderUrl(url: string) {
  return /^@/.test(url.trim());
}

interface Stats {
  pages: number;
  changed: number;
  linksVerified: number;
  addedLinks: number;
  updatedPrices: number;
  brokenLinks: number;
  invalidUrls: number;
  placeholders: number;
  warnings: string[];
}
const stats: Stats = {
  pages: 0,
  changed: 0,
  linksVerified: 0,
  addedLinks: 0,
  updatedPrices: 0,
  brokenLinks: 0,
  invalidUrls: 0,
  placeholders: 0,
  warnings: [],
};

function warn(message: string) {
  stats.warnings.push(message);
  console.log(`  [warn] ${message}`);
}

async function planWildebyte(page: Page, hints: string[], entries: Map<string, CacheEntry>) {
  const targetFormats = FORMATS.filter((f) => page.prices.some((p) => formatOfPriceKey(p.key) === f));
  const formats = targetFormats.length ? targetFormats : FORMATS;
  const existingAmazon = page.links.find((l) => amazonHostOf(l.value));
  const host = existingAmazon ? new URL(existingAmazon.value).hostname : "www.amazon.com";
  const existingBooks2Read = page.links.find((l) => storeOf(l.value) === "books2read");
  const existingEntry = existingAmazon ? entries.get(cacheKeyFor(existingAmazon.value)) : undefined;
  // Amazon groups the editions of one book on a single product page. Use that page's
  // format->ASIN map first: a title search can match a duplicate or alternate listing.
  let editionMap: Partial<Record<Format, string>> = existingEntry?.formats ?? {};
  if (!Object.keys(editionMap).length) {
    for (const product of catalogProducts()) {
      if (!titleMatches(product.title, hints)) continue;
      const map = cache.urls[cacheKeyFor(`https://www.amazon.com/dp/${product.asin}`)]?.formats;
      if (map && Object.keys(map).length) {
        editionMap = map;
        break;
      }
    }
  }
  const planned: PageLink[] = [];

  for (const fmt of formats) {
    let asin = "";
    if (existingAmazon && existingEntry?.format === fmt) {
      asin = amazonAsin(existingAmazon.value);
    }
    if (!asin && editionMap[fmt]) asin = editionMap[fmt]!;
    if (!asin) asin = amazonProductsFor(hints, fmt)[0]?.asin ?? "";
    if (!asin) {
      warn(`${page.rel}: no Amazon ${fmt} link found for "${page.data.title}"`);
      continue;
    }
    const existing = existingAmazon && amazonAsin(existingAmazon.value) === asin ? existingAmazon : undefined;
    planned.push({
      key: LABEL(fmt, "Amazon", page.lang),
      value: existing ? existing.value : `https://${host}/dp/${asin}`,
    });
  }

  if (existingBooks2Read) {
    planned.push({ key: LABEL("ebook", "other", page.lang), value: existingBooks2Read.value });
  } else {
    const apple = (await findAppleBook(hints, page.lang === "nl" ? "nl" : "us")) ?? (await findAppleBook(hints, "us"));
    if (apple?.url) planned.push({ key: LABEL("ebook", "Apple Books", page.lang), value: apple.url });
    else warn(`${page.rel}: no other-store ebook link found for "${page.data.title}"`);
  }

  // Keep any unusual extra existing links (up to a handful in total). Amazon links are
  // fully covered by the per-format plan above, so an extra one would duplicate a format.
  for (const link of page.links) {
    if (planned.length >= 5) break;
    if (link.value === existingAmazon?.value || link.value === existingBooks2Read?.value) continue;
    if (!validHttpUrl(link.value)) continue;
    if (storeOf(link.value) === "amazon") continue;
    if (planned.some((p) => p.value === link.value)) continue;
    planned.push(link);
  }
  // Remove duplicate URLs while keeping order.
  const seen = new Set<string>();
  const links = planned.filter((l) => (seen.has(l.value) ? false : (seen.add(l.value), true)));

  // Prices: catalog (amazon.com) USD prices, plus verified existing links.
  const candidates = collectCandidates(page, entries, expectedCurrency(page.data));
  for (const fmt of FORMATS) {
    const product = amazonProductsFor(hints, fmt).find((p) => p.price !== undefined);
    if (!product) continue;
    if (!candidates.has(fmt)) candidates.set(fmt, []);
    candidates.get(fmt)!.push({ amount: product.price!, currency: "USD", priority: 5 });
  }
  const apple = await findAppleBook(hints, "us");
  if (apple?.price !== undefined && apple.currency === "USD") {
    if (!candidates.has("ebook")) candidates.set("ebook", []);
    candidates.get("ebook")!.push({ amount: apple.price, currency: "USD", priority: 25 });
  }
  const prices = applyPriceCandidates(page.prices, candidates);
  return { links, prices };
}

async function planOther(page: Page, hints: string[], entries: Map<string, CacheEntry>) {
  const expectedCur = expectedCurrency(page.data);
  const candidates = collectCandidates(page, entries, expectedCur);
  // Amazon catalog prices for this book (for English books; for Dutch books the
  // Dutch shops above are the source of truth).
  if (expectedCur === "USD") {
    for (const fmt of FORMATS) {
      const product = amazonProductsFor(hints, fmt).find((p) => p.price !== undefined);
      if (!product) continue;
      if (!candidates.has(fmt)) candidates.set(fmt, []);
      candidates.get(fmt)!.push({ amount: product.price!, currency: "USD", priority: 5 });
    }
  }
  const prices = applyPriceCandidates(page.prices, candidates);
  const links = [...page.links];

  // Fill missing formats for finished books that have fewer than two links.
  if (/^finished$/i.test(String(page.data.phase ?? "")) && links.length < 2) {
    const covered = new Set<Format>();
    for (const l of links) for (const f of formatsInLabel(l.key)) covered.add(f);
    for (const l of links) {
      const e = entries.get(cacheKeyFor(l.value));
      if (e?.ok && e.format) covered.add(e.format);
    }
    const targetFormats = FORMATS.filter((f) => page.prices.some((p) => formatOfPriceKey(p.key) === f));
    for (const fmt of targetFormats.length ? targetFormats : FORMATS) {
      if (covered.has(fmt) || links.length >= 5) continue;
      let added = false;
      if (fmt === "ebook") {
        const product = amazonProductsFor(hints, fmt)[0];
        if (product) {
          const host = expectedCur === "EUR" ? "www.amazon.nl" : "www.amazon.com";
          links.push({ key: LABEL("ebook", "Amazon", page.lang), value: `https://${host}/dp/${product.asin}` });
          added = true;
        } else {
          const apple = await findAppleBook(hints, expectedCur === "EUR" ? "nl" : "us") ?? (await findAppleBook(hints, "us"));
          if (apple?.url) {
            links.push({ key: LABEL("ebook", "Apple Books", page.lang), value: apple.url });
            added = true;
          } else {
            warn(`${page.rel}: no ${fmt} link found for "${page.data.title}"`);
          }
        }
      } else {
        const product = amazonProductsFor(hints, fmt)[0];
        if (product) {
          const host = expectedCur === "EUR" ? "www.amazon.nl" : "www.amazon.com";
          links.push({ key: LABEL(fmt, "Amazon", page.lang), value: `https://${host}/dp/${product.asin}` });
          added = true;
        } else {
          warn(`${page.rel}: no ${fmt} link found for "${page.data.title}"`);
        }
      }
      if (added) covered.add(fmt);
    }
  }
  return { links, prices };
}

// ---- Main ------------------------------------------------------------------

async function main() {
  const started = Date.now();
  await ensureAmazonCatalog();

  const bookRoot = join(ROOT, "content", "books");
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/^index(\.nl)?\.md$/.test(e.name)) files.push(p);
    }
  };
  walk(bookRoot);

  const pages = files
    .map((f) => readPage(f))
    .filter((p): p is Page => !!p)
    .filter((p) => !FILTER || p.rel.includes(FILTER));

  // Group by folder to share English/Dutch titles as matching hints.
  const byDir = new Map<string, Page[]>();
  for (const p of pages) {
    if (!byDir.has(p.dir)) byDir.set(p.dir, []);
    byDir.get(p.dir)!.push(p);
  }
  const hintsFor = (dir: string) =>
    [...new Set((byDir.get(dir) ?? []).map((p) => String(p.data.title ?? "")).filter(Boolean))];

  // Warm the cache for every existing link first (so parallel page planning is cheap).
  const uniqueUrls = [...new Set(pages.flatMap((p) => p.links.map((l) => l.value)).filter(validHttpUrl))];
  if (VERBOSE) console.log(`Checking ${uniqueUrls.length} unique existing links...`);
  const queue = [...uniqueUrls];
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      while (queue.length) await checkUrl(queue.shift()!);
    }),
  );
  saveCache(true);

  for (const [dir, group] of byDir) {
    const hints = hintsFor(dir);
    const isSaga = /the-saga-of-life$/.test(dir.replaceAll("\\", "/"));
    const isWildebyte = /^wildebyte arcades$/i.test(String(group[0].data.series ?? ""));

    if (isSaga) {
      const sagaByLang: Record<string, { links: PageLink[]; prices: PagePrice[] }> = {};
      for (const lang of ["en", "nl"] as const) sagaByLang[lang] = await buildSagaForLanguage(lang);
      for (const page of group) {
        stats.pages++;
        if (!/ongoing|finished/i.test(String(page.data.phase ?? "")) && page.links.length === 0) continue;
        for (const l of page.links) {
          if (isPlaceholderUrl(l.value)) {
            stats.placeholders++;
            continue;
          }
          if (!validHttpUrl(l.value)) {
            stats.invalidUrls++;
            warn(`${page.rel}: skipping invalid URL "${l.value}" (${l.key})`);
            continue;
          }
          const e = await checkUrl(l.value);
          if (e.ok) stats.linksVerified++;
          else {
            stats.brokenLinks++;
            warn(`${page.rel}: link failed (${e.note ?? e.status}) ${l.value}`);
          }
        }
        const extra = sagaByLang[page.lang] ?? { links: [], prices: [] };
        const mergedLinks = [...page.links];
        for (const l of extra.links) if (!mergedLinks.some((x) => x.value === l.value)) mergedLinks.push(l);
        const changed = writePage(page, mergedLinks, extra.prices.length ? extra.prices : page.prices);
        if (changed) {
          stats.changed++;
          stats.addedLinks += Math.max(0, mergedLinks.length - page.links.length);
          console.log(`${page.rel}: Saga of Life links ${page.links.length} -> ${mergedLinks.length}, ${extra.prices.length} prices`);
        }
      }
      continue;
    }

    for (const page of group) {
      stats.pages++;
      const phase = String(page.data.phase ?? "");
      const eligible = /ongoing|finished/i.test(phase) || page.links.length > 0;
      if (!eligible) continue;

      const entries = new Map<string, CacheEntry>();
      for (const link of page.links) {
        if (isPlaceholderUrl(link.value)) {
          stats.placeholders++;
          continue;
        }
        if (!validHttpUrl(link.value)) {
          stats.invalidUrls++;
          warn(`${page.rel}: skipping invalid URL "${link.value}" (${link.key})`);
          continue;
        }
        const entry = await checkUrl(link.value, hints);
        entries.set(cacheKeyFor(link.value), entry);
        if (entry.ok) stats.linksVerified++;
        else {
          stats.brokenLinks++;
          warn(`${page.rel}: link failed (${entry.note ?? entry.status}) ${link.value}`);
        }
      }

      const planned =
        isWildebyte && /finished/i.test(phase)
          ? await planWildebyte(page, hints, entries)
          : await planOther(page, hints, entries);

      if (planned.links.length === 0 && page.links.length > 0) {
        // Never erase existing links because discovery came back empty.
        planned.links = [...page.links];
      }
      const changed = writePage(page, planned.links, planned.prices);
      if (changed) {
        stats.changed++;
        const added = Math.max(0, planned.links.length - page.links.length);
        stats.addedLinks += added;
        const priceChanges = planned.prices.filter(
          (p, i) => page.prices[i] && Number(page.prices[i].value) !== Number(p.value),
        ).length;
        stats.updatedPrices += priceChanges;
        console.log(
          `${page.rel}: links ${page.links.length} -> ${planned.links.length}` +
            (priceChanges ? `, ${priceChanges} price(s) updated` : "") +
            (DRY ? " (dry run)" : ""),
        );
      }
    }
  }

  saveCache(true);
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(
    `\nDone in ${seconds}s: ${stats.pages} pages checked, ${stats.changed} updated, ` +
      `${stats.linksVerified} existing links verified (${cacheHits} from cache), ` +
      `${stats.addedLinks} link(s) added, ${stats.updatedPrices} price(s) changed, ` +
      `${stats.placeholders} placeholder(s) skipped.`,
  );
  if (stats.warnings.length) {
    console.log(`${stats.warnings.length} warning(s):`);
    for (const w of stats.warnings) console.log(`  - ${w}`);
  }
  if (stats.brokenLinks > 0 || stats.invalidUrls > 0) {
    console.log(`\nAttention: ${stats.brokenLinks} broken link(s) and ${stats.invalidUrls} invalid URL(s) need fixing.`);
    process.exitCode = 1;
  }
  if (DRY) console.log("Dry run: no frontmatter was written (cache was updated).");
}

main().catch((error) => {
  console.error(error);
  saveCache(true);
  process.exit(1);
});
