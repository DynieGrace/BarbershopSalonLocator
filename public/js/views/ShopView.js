import { View } from "./View.js";
import { icon } from "../icons.js";
import { escapeHtml, filterShops, sortShops } from "../logic.js";
import { disposeShopMaps, renderShopMap } from "../map.js";
import { mapShowcase, shopCard } from "./partials.js";

const categoryPill = (value, label, activeCategory, iconName) => `
  <button type="button" class="category-pill${activeCategory === value ? " is-active" : ""}" data-category="${value}" aria-pressed="${activeCategory === value}">
    ${icon(iconName, 15)} ${label}
  </button>`;

export class ShopView extends View {
  render(state) {
    disposeShopMaps(this.root);
    const filters = state.shopFilters || {};
    // The API already applied keyword search (including service names); re-apply
    // the structural filters locally and sort with the shared pure helpers.
    const filteredShops = filterShops(state.shops || [], {
      category: filters.category || "",
      availableOnly: filters.availableOnly || ""
    });
    const shops = sortShops(filteredShops, filters.sort || "newest");
    const activeCategory = filters.category || "";
    const loading = !state.shopsLoaded;

    const results = shops.length
      ? `<div class="shop-grid">${shops.map(shopCard).join("")}</div>`
      : `<div class="empty card directory-empty">${icon("search", 28)}<h3>${loading ? "Loading shops..." : "No shops match these filters"}</h3><p>${loading ? "Finding approved barbershops and salons in Mati City." : "Try a different keyword, category, or clear the chair-availability filter."}</p>${loading ? "" : '<a class="btn btn-outline" href="shops.html">Reset filters</a>'}</div>`;

    super.render(`
      <main class="shops-page">
        <section class="page-hero">
          <div class="container">
            <span class="eyebrow">Find Shops</span>
            <h1>Available Shops in Mati City</h1>
            <p>Discover the best barbershops and salons near you.</p>
          </div>
        </section>

        <section class="section shops-content">
          <div class="container">
            <div class="category-pills category-pills-center" role="group" aria-label="Filter by business type">
              ${categoryPill("", "All", activeCategory, "grid")}
              ${categoryPill("Barbershop", "Barbershops", activeCategory, "scissors")}
              ${categoryPill("Salon", "Salons", activeCategory, "flower")}
            </div>

            <form class="filter-card" id="shop-search-form" role="search">
              <div class="filter-search">
                ${icon("search", 18)}
                <label class="sr-only" for="shop-search">Search shops</label>
                <input id="shop-search" name="search" value="${escapeHtml(filters.search || "")}" placeholder="Search shops, services, or places..." type="search">
              </div>
              <div class="filter-select filter-select-category">
                <label class="sr-only" for="category-filter">Business type</label>
                <select id="category-filter" name="category">
                  <option value="" ${activeCategory === "" ? "selected" : ""}>All business types</option>
                  <option value="Barbershop" ${activeCategory === "Barbershop" ? "selected" : ""}>Barbershop</option>
                  <option value="Salon" ${activeCategory === "Salon" ? "selected" : ""}>Salon</option>
                </select>
              </div>
              <div class="filter-select">
                <label class="sr-only" for="shop-sort">Sort shops</label>
                <select id="shop-sort" name="sort">
                  <option value="newest" ${!filters.sort || filters.sort === "newest" ? "selected" : ""}>Recently added</option>
                  <option value="name" ${filters.sort === "name" ? "selected" : ""}>Name A–Z</option>
                </select>
              </div>
              <label class="availability-filter"><input id="available-only" name="availableOnly" type="checkbox" value="1" ${filters.availableOnly === "1" ? "checked" : ""}> Chairs available</label>
              <button class="btn btn-primary" type="submit">${icon("search", 16)} Search</button>
            </form>

            <div class="result-bar">
              <span>${loading ? "Loading..." : `Showing <strong>${shops.length}</strong> ${shops.length === 1 ? "shop" : "shops"} in Mati City`}</span>
              <a class="text-link" href="#map">See shop locations ${icon("pin", 14)}</a>
            </div>

            <section id="shop-results" class="directory-list" aria-label="Shop search results">
              ${results}
            </section>

            <div class="shops-map-block" id="map">
              ${mapShowcase({ shops, mapId: "shops-map", allHref: "", limit: 4 })}
            </div>
          </div>
        </section>
      </main>
    `);

    renderShopMap(this.root.querySelector("#shops-map"), shops);
  }
}
