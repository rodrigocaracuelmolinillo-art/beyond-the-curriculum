(() => {
  const toolbar = document.querySelector(".home .listing-actions-group");
  if (!toolbar) return;

  // Keep the original elements and handlers used by Quarto's List.js and
  // category links. Move the category list out of the desktop-only margin.
  const heading = document.querySelector("#articles");
  const filterGroup = toolbar.querySelector(".quarto-listing-filter");
  const sortGroup = toolbar.querySelector(".quarto-listing-sort");
  if (filterGroup) toolbar.prepend(filterGroup);
  if (heading) toolbar.prepend(heading);

  // Category URLs are Quarto filters, so there is no native fragment target.
  if (location.hash.startsWith("#category=")) {
    document.addEventListener("DOMContentLoaded", () => {
      toolbar.scrollIntoView({ behavior: "instant" });
    });
  }

  const filter = toolbar.querySelector(".search");
  if (filter) {
    filter.setAttribute("aria-label", filter.placeholder);
    // List.js listens to keyup. Pasting and mobile keyboards can omit it.
    filter.addEventListener("input", () => {
      const id = toolbar.closest(".quarto-listing").id;
      window["quarto-listings"]?.[id]?.search(filter.value);
    });
  }
  const categories = document.querySelector(".quarto-listing-category");
  if (!categories) return;

  const menu = document.createElement("details");
  menu.className = "category-menu";
  const label = document.createElement("summary");
  menu.append(label, categories);
  toolbar.insertBefore(menu, sortGroup);

  function updateLabel() {
    const active = categories.querySelector(".active");
    label.textContent = active?.dataset.category
      ? active.firstChild.textContent.trim() : "All categories";
    categories.querySelectorAll(".category").forEach(item => {
      item.setAttribute("aria-pressed", item === active || (!active && !item.dataset.category));
    });
  }

  updateLabel();
  new MutationObserver(updateLabel).observe(categories, {subtree: true, attributeFilter: ["class"]});
  categories.addEventListener("click", () => {
    menu.open = false;
    label.focus();
  });
  menu.addEventListener("focusout", event => {
    if (!menu.contains(event.relatedTarget)) menu.open = false;
  });
  document.addEventListener("click", event => {
    if (!menu.contains(event.target)) menu.open = false;
  });
  menu.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      menu.open = false;
      label.focus();
    }
  });

  // Quarto renders these interactive tags as divs.
  document.querySelectorAll(".category, .listing-category").forEach(tag => {
    tag.setAttribute("role", "button");
    tag.tabIndex = 0;
    tag.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        tag.click();
      }
    });
  });
})();
