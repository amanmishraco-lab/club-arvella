
(() => {
  "use strict";

  const grid = document.getElementById("destinationGrid");
  if (!grid) return;

  const region = grid.dataset.region === "world"
    ? "world"
    : "india";

  const data = window.CLUB_ARVELLA_DESTINATIONS?.[region];
  const destinations = Array.isArray(data) ? data : [];

  const search = document.getElementById("destinationSearch");
  const count = document.getElementById("destinationCount");
  const empty = document.getElementById("destinationEmpty");

  let limit = 20;

  const more = document.createElement("button");
  more.id = "destinationMore";
  more.type = "button";
  grid.after(more);

  const esc = value => String(value ?? "").replace(
    /[&<>"']/g,
    char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]
  );

  function card(d) {
    const href =
      `destination.html?region=${region}&place=${encodeURIComponent(d.slug)}`;

    return `
      <article class="destination-collection-card">

        <a class="destination-card-media" href="${href}">
          <img
            data-arvella-image
            data-image-key="${region}:${esc(d.slug)}:collection"
            data-image-query="${esc(d.heroQuery || d.name)}"
            data-image-width="1400"
            alt="${esc(d.name)}"
            loading="lazy"
            decoding="async">
        </a>

        <div class="destination-card-copy">

          <div class="eyebrow">
            ${esc(d.country)}
          </div>

          <h3>${esc(d.name)}</h3>

          <p>
            ${esc(d.description || d.tagline)}
          </p>

          <div class="destination-card-meta">
            <span>${esc(d.bestTime)}</span>
            <span>${esc(d.duration)}</span>
          </div>

          <a class="text-link" href="${href}">
            Discover destination →
          </a>

        </div>

      </article>
    `;
  }

  function render() {

    const q = (search?.value || "")
      .trim()
      .toLowerCase();

    const filtered = destinations.filter(d =>
      [
        d.name,
        d.country,
        d.tagline,
        d.description,
        ...(d.places || []).map(p => p.name)
      ]
      .join(" ")
      .toLowerCase()
      .includes(q)
    );

    const shown = filtered.slice(0, limit);

    grid.innerHTML = shown.map(card).join("");

    if (count) {
      count.textContent =
        `Showing ${shown.length} of ${filtered.length} destinations`;
    }

    if (empty) {
      empty.hidden = filtered.length !== 0;
    }

    more.hidden = shown.length >= filtered.length;

    more.textContent =
      `Explore More Destinations (+${filtered.length - shown.length})`;

    window.ArvellaImages?.observe(grid);
  }

  more.addEventListener("click", () => {
    limit += 10;
    render();
  });

  search?.addEventListener("input", () => {
    limit = 20;
    render();
  });

  render();

})();
