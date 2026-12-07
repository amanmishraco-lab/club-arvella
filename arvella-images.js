/*
  ARVELLA CLUB image engine
  - Wikimedia Commons only; no random-image services.
  - Stable per-slot mapping is cached in this browser.
  - Filters obvious non-photographic results and avoids reusing page IDs.
  - Lazy-loads collection cards and supports eager destination hero images.
*/
(() => {
  "use strict";
  const STORE = "club_arvella_images_v4";
  const MAX_USED = 1500;
  const state = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE));
      return saved && typeof saved === "object" ? saved : { map: {}, used: [] };
    } catch { return { map: {}, used: [] }; }
  })();
  state.map ||= {};
  state.used ||= [];
  const used = new Set(state.used);
  const pending = new Map();
  const fixedImages = {
    "world:south-korea:hero": "/assets/south-korea-jeju island.jpg",
    "world:south-korea:place:1": "/assets/SK HERO.jpg",
    "world:south-korea:place:2": "/assets/SK-Busan1.jpg",
    "world:south-korea:place:3": "/assets/SK-Seoul.jpg"
  };

  function save() {
    state.used = [...used].slice(-MAX_USED);
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {}
  }

  const normalize = value => String(value || "").trim().toLowerCase();
  const blockedTitle = /\b(logo|map|flag|diagram|poster|icon|coat of arms|seal|emblem)\b/i;

  async function searchCommons(query, width) {
    const params = new URLSearchParams({
      action: "query", generator: "search", gsrsearch: query,
      gsrnamespace: "6", gsrlimit: "24",
      prop: "imageinfo", iiprop: "url|size|mime",
      iiurlwidth: String(width), format: "json", origin: "*"
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch("https://commons.wikimedia.org/w/api.php?" + params, {
        signal: controller.signal, cache: "force-cache"
      });
      if (!response.ok) throw new Error(`Wikimedia returned ${response.status}`);
      const json = await response.json();
      return Object.values(json?.query?.pages || {});
    } finally { clearTimeout(timer); }
  }

  function usable(page) {
    const info = page?.imageinfo?.[0];
    if (!info?.thumburl || !info?.url) return false;
    if ((info.mime || "").toLowerCase().includes("svg")) return false;
    if ((info.width || 0) < 700 || (info.height || 0) < 400) return false;
    if (blockedTitle.test(String(page.title || ""))) return false;
    return !used.has(String(page.pageid));
  }

  async function resolve(key, query, width = 1200) {
    if (fixedImages[key]) {
      return { pageid: `fixed-${key}`, src: fixedImages[key], original: fixedImages[key], title: key };
    }
    if (state.map[key]) return state.map[key];
    if (pending.has(key)) return pending.get(key);
    const job = (async () => {
      const cleaned = String(query || "").replace(/\s+/g, " ").trim();
      const queries = [...new Set([
        cleaned,
        cleaned.replace(/,\s*(landmark travel|scenic travel landscape)/i, ""),
        cleaned.split(",").slice(0, 2).join(",").trim()
      ].filter(Boolean))];

      for (const q of queries) {
        try {
          const pages = await searchCommons(q, width);
          for (const page of pages) {
            if (!usable(page)) continue;
            const info = page.imageinfo[0];
            const value = {
              pageid: String(page.pageid),
              src: info.thumburl,
              original: info.url,
              title: page.title || q
            };
            used.add(value.pageid);
            state.map[key] = value;
            save();
            return value;
          }
        } catch (error) {
          // Try the next query; a missing image must not break the page.
        }
      }
      return null;
    })();
    pending.set(key, job);
    try { return await job; }
    finally { pending.delete(key); }
  }

  function markUnavailable(img) {
    img.classList.add("image-unavailable");
    img.dataset.imageState = "done";
    const frame = img.closest(".destination-card-media, .detail-hero, .place-card, .place-image");
    if (frame) {
      frame.classList.add("image-fallback");
      frame.style.backgroundImage = "linear-gradient(135deg, #102c26 0%, #315347 58%, #c6a66a 140%)";
      frame.style.backgroundColor = "#102c26";
    }
  }

  async function load(img) {
    if (!img || img.dataset.imageState === "loading" || img.dataset.imageState === "done") return;
    img.dataset.imageState = "loading";
    const key = img.dataset.imageKey || `dom:${[...document.querySelectorAll("[data-arvella-image]")].indexOf(img)}`;
    const query = img.dataset.imageQuery || img.alt || "travel destination";
    const width = Math.min(1600, Math.max(900, Number(img.dataset.imageWidth || 1200)));
    try {
      const value = await resolve(key, query, width);
      if (!value) { markUnavailable(img); return; }
      img.onload = () => img.classList.add("image-ready");
      img.onerror = () => markUnavailable(img);
      img.src = value.src;
      img.dataset.imagePageid = value.pageid;
      // Cached images can finish before onload is assigned in some browsers.
      if (img.complete && img.naturalWidth > 0) img.classList.add("image-ready");
      img.dataset.imageState = "done";
    } catch {
      markUnavailable(img);
    }
  }

  let observer;
  function observe(root = document) {
    if (!("IntersectionObserver" in window)) {
      root.querySelectorAll?.("[data-arvella-image]").forEach(load);
      return;
    }
    observer ||= new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        load(entry.target);
      });
    }, { rootMargin: "700px 0px" });
    root.querySelectorAll?.("[data-arvella-image]").forEach(img => {
      if (img.dataset.imageState !== "done") observer.observe(img);
    });
  }

  window.ArvellaImages = { load, observe };
  document.addEventListener("DOMContentLoaded", () => {
    observe(document);
    document.querySelectorAll("[data-image-eager]").forEach(load);
  });
})();
