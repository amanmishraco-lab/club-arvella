(() => {
  "use strict";
  const data = window.CLUB_ARVELLA_DESTINATIONS || {};
  const params = new URLSearchParams(location.search);
  const region = params.get("region") === "world" ? "world" : "india";
  const slug = params.get("place") || "";
  const list = Array.isArray(data[region]) ? data[region] : [];
  const d = list.find(item => item.slug === slug);
  const root = document.getElementById("destinationDetail");
  if (!root) return;

  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[char]);
  const home = region === "world" ? "world.html" : "india.html";

  if (!d) {
    document.title = "Destination not found | ARVELLA CLUB";
    root.innerHTML = `<main class="detail-main"><h1>Destination not found</h1><p>Please return to the collection and choose a destination.</p><a class="back-link" href="${home}">← RETURN TO COLLECTION</a></main>`;
    return;
  }

  const places = Array.isArray(d.places) ? d.places.slice(0, 3) : [];
  const placeName = index => places[index]?.name || "a local highlight";
  const days = [
    `Arrive in ${d.name}; private transfer, premium check-in and a relaxed first evening.`,
    `Explore the signature sights and experiences around ${placeName(0)}.`,
    `Continue to ${placeName(1)}; keep the afternoon flexible for a curated experience.`,
    `Discover ${placeName(2)} and enjoy the destination at an unhurried pace.`,
    `Leisure day for local food, shopping, wellness or an optional experience.`,
    `Final scenic morning, relaxed check-out and departure.`
  ];

  document.title = `${d.name} | ARVELLA CLUB`;
  const heroQuery = d.heroQuery || `${d.name}, ${d.country || ""}, scenic travel`;
  root.innerHTML = `
    <section class="detail-hero">
      <img data-arvella-image data-image-eager data-image-key="${region}:${esc(d.slug)}:hero"
           data-image-query="${esc(heroQuery)}" data-image-width="1600"
           alt="${esc(d.name)} landscape" width="1600" height="1000">
      <div class="detail-hero-content">
        <div class="ca-eyebrow">${region.toUpperCase()} · ARVELLA CLUB JOURNEY</div>
        <h1>${esc(d.name)}</h1>
        <p class="detail-tagline">${esc(d.tagline)}. ${esc(d.description)}</p>
        <div class="detail-meta">
          <span class="detail-pill">BEST TIME · ${esc(d.bestTime || "Seasonal")}</span>
          <span class="detail-pill">IDEAL · ${esc(d.duration || "Tailored stay")}</span>
          <span class="detail-pill">${esc(d.country || "")}</span>
        </div>
      </div>
    </section>
    <main class="detail-main">
      <a class="back-link" href="${home}">← BACK TO ${region === "world" ? "WORLD" : "INDIA"}</a>
      <section class="detail-intro">
        <div>
          <div class="detail-eyebrow">WHY GO</div>
          <h2>A journey designed around the character of ${esc(d.name)}.</h2>
          <p>${esc(d.description)} ${esc(d.tagline)} Whether you want a relaxed break, a family holiday, a romantic escape or a culture-led itinerary, this route gives ARVELLA CLUB a starting point for a personalised plan.</p>
        </div>
        <aside class="detail-facts">
          <div class="fact"><b>BEST TIME</b><span>${esc(d.bestTime || "Seasonal")}</span></div>
          <div class="fact"><b>IDEAL DURATION</b><span>${esc(d.duration || "To be tailored")}</span></div>
          <div class="fact"><b>TRAVEL STYLE</b><span>Premium, personalised & flexible</span></div>
          <div class="fact"><b>PLAN WITH US</b><span>Hotels, transfers, experiences & itinerary support</span></div>
        </aside>
      </section>
      <section class="detail-section">
        <div class="detail-section-head">
          <div class="detail-eyebrow">CURATED HIGHLIGHTS</div>
          <h2>Places to experience.</h2>
          <p>Selected highlights to anchor your first ARVELLA CLUB journey through ${esc(d.name)}.</p>
        </div>
        <div class="place-grid">
          ${places.map((place, index) => `
            <article class="place-card">
              <img data-arvella-image data-image-key="${region}:${esc(d.slug)}:place:${index + 1}"
                   data-image-query="${esc(place.imageQuery || `${place.name}, ${d.name}, ${d.country || ""}`)}"
                   data-image-width="1100" alt="${esc(place.name)}" width="1100" height="750"
                   loading="lazy" decoding="async">
              <div class="place-copy">
                <div class="place-number">0${index + 1} · HIGHLIGHT</div>
                <h3>${esc(place.name)}</h3>
                <p>${esc(place.description)}</p>
              </div>
            </article>`).join("")}
        </div>
      </section>
      <section class="detail-section">
        <div class="detail-section-head">
          <div class="detail-eyebrow">SUGGESTED ITINERARY</div>
          <h2>A relaxed 6-day flow.</h2>
          <p>This is a planning framework, not a confirmed package. Nights, hotels, experiences and pace can be adjusted to your requirements.</p>
        </div>
        <div class="itinerary">
          ${days.map((description, index) => `<div class="day"><b>DAY ${index + 1}</b><span>${esc(description)}</span></div>`).join("")}
        </div>
      </section>
      <section class="detail-cta">
        <div><h2>Make ${esc(d.name)} yours.</h2><p>Tell us your dates, travellers and preferred style. We’ll shape the journey around you.</p></div>
        <a class="detail-btn" href="contact.html?destination=${encodeURIComponent(d.name)}">PLAN THIS TRIP →</a>
      </section>
    </main>`;
  if (window.ArvellaImages) window.ArvellaImages.observe(root);
})();
