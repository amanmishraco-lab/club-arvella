(() => {
  "use strict";
  const grid = document.getElementById("destinationGrid");
  if (!grid) return;

  const region = grid.dataset.region === "world" ? "world" : "india";
  const data = window.CLUB_ARVELLA_DESTINATIONS;
  const destinations = Array.isArray(data?.[region]) ? data[region] : [];
  const search = document.getElementById("destinationSearch");
  const count = document.getElementById("destinationCount");
  const empty = document.getElementById("destinationEmpty");

  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[char]);

  function card(destination) {
    const slug = encodeURIComponent(destination.slug);
    const href = `destination.html?region=${region}&place=${slug}`;
    const query = destination.heroQuery || `${destination.name}, ${destination.country || ""}, travel destination`;
    return `
      <article class="package-card reveal destination-collection-card">
        <a class="destination-card-media" href="${href}" aria-label="Explore ${escapeHTML(destination.name)}">
          <img data-arvella-image data-image-key="${region}:${escapeHTML(destination.slug)}:collection"
               data-image-query="${escapeHTML(query)}" data-image-width="1100"
               alt="${escapeHTML(destination.name)} travel landscape" width="1100" height="825"
               loading="lazy" decoding="async">
        </a>
        <div class="destination-card-copy">
          <div class="eyebrow">${region === "india" ? "INDIA COLLECTION" : "INTERNATIONAL COLLECTION"}</div>
          <h3>${escapeHTML(destination.name)}</h3>
          <p>${escapeHTML(destination.description || destination.tagline || "Discover this destination with Club Arvella.")}</p>
          <div class="destination-card-meta">
            <span>${escapeHTML(destination.bestTime || "Seasonal")}</span>
            <span>${escapeHTML(destination.duration || "Tailored stay")}</span>
          </div>
          <a class="text-link" href="${href}">Discover destination&nbsp; →</a>
        </div>
      </article>`;
  }

  function render(term = "") {
    const needle = term.trim().toLocaleLowerCase();
    const filtered = destinations.filter(item =>
      [item.name, item.country, item.tagline, item.description]
        .filter(Boolean).join(" ").toLocaleLowerCase().includes(needle)
    );
    grid.innerHTML = filtered.map(card).join("");
    count.textContent = `${filtered.length} of ${destinations.length} destinations`;
    empty.hidden = filtered.length !== 0;
    if (window.ArvellaImages) window.ArvellaImages.observe(grid);
  }

  if (!destinations.length) {
    count.textContent = "Destination collection is temporarily unavailable.";
    empty.hidden = false;
    return;
  }

  render();
  search?.addEventListener("input", () => render(search.value));
})();
