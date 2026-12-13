/*
  ARVELLA CLUB destination image engine v5
  - Wikimedia Commons photographs only.
  - Scores titles/captions/categories against destination query.
  - Rejects graphics, screenshots, documents, logos and weak matches.
  - Never substitutes an unrelated image: branded fallback instead.
  - Keeps the four South Korea custom image paths.
*/
(() => {
  "use strict";

  const STORE = "club_arvella_images_v6";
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

  const blocked = /\b(logo|map|flag|diagram|poster|icon|coat of arms|seal|emblem|screenshot|screen shot|website|webpage|book cover|magazine|newspaper|document|brochure|collage|illustration|painting|drawing|chart|graphic|banner|advertisement|ad)\b/i;
  const stop = new Set(["travel","destination","landscape","scenic","tourism","tourist","holiday","vacation","india","world","photo","photograph","image","the","and","of","in","at","for"]);
  const normalize = s => String(s || "").toLowerCase().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const tokens = s => normalize(s).split(/\s+/).filter(t => t.length > 2 && !stop.has(t));

  function save() {
    state.used = [...used].slice(-MAX_USED);
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {}
  }

  function queryTerms(query) {
    return [...new Set(tokens(query))];
  }

  async function searchCommons(query, width) {
    const params = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: `filetype:bitmap ${query}`,
      gsrnamespace: "6",
      gsrlimit: "40",
      prop: "imageinfo|categories",
      iiprop: "url|size|mime|extmetadata",
      iiurlwidth: String(width),
      cllimit: "20",
      format: "json",
      origin: "*"
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch("https://commons.wikimedia.org/w/api.php?" + params, {
        signal: controller.signal, cache: "no-cache"
      });
      if (!response.ok) throw new Error(`Wikimedia returned ${response.status}`);
      const json = await response.json();
      return Object.values(json?.query?.pages || {});
    } finally { clearTimeout(timer); }
  }

  function metadataText(page) {
    const info = page?.imageinfo?.[0] || {};
    const meta = info.extmetadata || {};
    const plain = value => String(value?.value || "").replace(/<[^>]*>/g, " ");
    const cats = (page.categories || []).map(c => c.title || "").join(" ");
    return normalize([
      page.title, plain(meta.ImageDescription), plain(meta.ObjectName), cats
    ].join(" "));
  }

  function relevance(page, terms) {
    const info = page?.imageinfo?.[0];
    if (!info?.thumburl || !info?.url) return -100;
    if ((info.mime || "").toLowerCase().includes("svg")) return -100;
    if ((info.width || 0) < 1000 || (info.height || 0) < 600) return -100;
    if (blocked.test(page.title || "")) return -100;

    const text = metadataText(page);
    if (blocked.test(text)) return -100;

    const title = normalize(page.title || "");
    let score = 0;
    for (const term of terms) {
      if (title.includes(term)) score += 5;
      else if (text.includes(term)) score += 2;
    }

    // A photo title with the exact place/destination token should win over
    // broad category matches. Reject candidates with no meaningful overlap.
    const meaningful = terms.filter(t => t.length >= 4);
    const matched = meaningful.filter(t => text.includes(t)).length;
    if (meaningful.length && matched === 0) return -100;
    if (matched === 1 && meaningful.length >= 3) score -= 2;

    const titleLower = title;
    if (/\b(view|panorama|aerial|mountain|lake|beach|temple|palace|fort|city|coast|valley|island)\b/.test(titleLower)) score += 1;
    return score;
  }

const destinationArticles = {
  "india:kashmir": "Dal Lake",
  "india:ladakh": "Pangong Tso",
  "india:himachal-pradesh": "Solang Valley",
  "india:uttarakhand": "Nainital"
};

async function getDestinationPhoto(key, width) {
  const destinationKey = key
    .split(":")
    .slice(0, 2)
    .join(":");

  const article = destinationArticles[destinationKey];

  if (!article) return null;

  const params = new URLSearchParams({
    action: "query",
    titles: article,
    prop: "pageimages",
    piprop: "thumbnail|name",
    pithumbsize: String(width),
    pilicense: "free",
    redirects: "1",
    format: "json",
    origin: "*"
  });

  const response = await fetch(
    "https://en.wikipedia.org/w/api.php?" + params
  );

  if (!response.ok) return null;

  const data = await response.json();

  const page = Object.values(
    data.query?.pages || {}
  )[0];

  if (!page?.thumbnail?.source) return null;

  return {
    pageid: `wiki-${page.pageid}`,
    src: page.thumbnail.source,
    title: page.pageimage || article
  };
}

  

async function resolve(key, query, width = 1400) {

    // WORLD DESTINATION MAIN AND SUB-LOCATION IMAGES
    const worldMatch = key.match(
      /^world:([a-z0-9-]+):(collection|hero|place:[1-3])$/
    );

    if (worldMatch) {
      const slug = worldMatch[1];
      const slot = worldMatch[2];
      const suffix = slot.startsWith("place:") ? `-${slot.split(":")[1]}` : "";
      const imagePath = `/assets/destinations/world/${slug}${suffix}.jpg`;

      return {
        pageid: `local-world-${slug}-${slot}`,
        src: imagePath,
        original: imagePath,
        title: query || slug
      };
    }

  // EXISTING INDIA SUB-LOCATION IMAGES
  const localPlace = key.match(

  /^india:([a-z0-9-]+):place:([1-3])$/
);

if (localPlace) {
  const slug = localPlace[1];
  const number = localPlace[2];

  const path =
    `/assets/destinations/india/${slug}-${number}.jpg`;

  return {
    pageid: `local-${key}`,
    src: path,
    original: path,
    title: key
  };
}
// ARVELLA CLUB — Local India photographs

const [localRegion, localSlug, localSlot] = key.split(":");

if (
  localRegion === "india" &&
  ["collection", "hero"].includes(localSlot)
) {
  const filename =
    localSlug === "andaman-islands"
      ? "andaman"
      : localSlug;

  const localPath =
    `/assets/destinations/india/${filename}.jpg`;

  return {
    pageid: `local-${localSlug}`,
    src: localPath,
    original: localPath,
    title: query
  };
}

    if (fixedImages[key]) {
      return { pageid: `fixed-${key}`, src: fixedImages[key], original: fixedImages[key], title: key };
    }
    
if (
  key.endsWith(":collection") ||
  key.endsWith(":hero")
) {
  try {
    const photo = await getDestinationPhoto(key, width);

    if (photo) return photo;
  } catch (error) {
    console.warn("Destination photo unavailable", key);
  }
}

    if (state.map[key]) return state.map[key];
    if (pending.has(key)) return pending.get(key);

    const job = (async () => {
      const cleaned = String(query || "").replace(/\s+/g, " ").trim();
      const terms = queryTerms(cleaned);
      if (!cleaned || !terms.length) return null;

      // Use the complete, specific query only. Broad fallback queries were
      // the source of unrelated images in the previous engine.
      try {
        const pages = await searchCommons(cleaned, width);
        const ranked = pages
          .map(page => ({ page, score: relevance(page, terms) }))
          .filter(item => item.score >= Math.max(5, Math.min(10, terms.length * 2)))
          .sort((a, b) => b.score - a.score);

        for (const item of ranked) {
          const page = item.page;
          const id = String(page.pageid);
          if (used.has(id)) continue;
          const info = page.imageinfo[0];
          const value = {
            pageid: id,
            src: info.thumburl,
            original: info.url,
            title: page.title || cleaned,
            score: item.score
          };
          used.add(id);
          state.map[key] = value;
          save();
          return value;
        }
      } catch (error) {
        // A failed image lookup intentionally falls through to the branded placeholder.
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
    img.removeAttribute("src");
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
    const query = img.dataset.imageQuery || img.alt || "";
    const width = Math.min(1800, Math.max(1000, Number(img.dataset.imageWidth || 1400)));
    try {
      const value = await resolve(key, query, width);
      if (!value) { markUnavailable(img); return; }
      img.onload = () => img.classList.add("image-ready");
      img.onerror = () => markUnavailable(img);
      img.src = value.src;
      img.dataset.imagePageid = value.pageid;
      img.dataset.imageTitle = value.title || "";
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
