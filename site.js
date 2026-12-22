(function () {
  const toggle = document.querySelector("[data-menu-toggle]");
  const nav = document.querySelector("[data-nav-links]");
  const dropBtn = document.querySelector("[data-guides-toggle]");
  const dropMenu = document.querySelector("[data-guides-menu]");

  function closeGuides() {
    if (!dropBtn || !dropMenu) return;
    dropBtn.setAttribute("aria-expanded", "false");
    dropMenu.hidden = true;
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  if (dropBtn && dropMenu) {
    dropBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      const expanded = dropBtn.getAttribute("aria-expanded") === "true";
      dropBtn.setAttribute("aria-expanded", expanded ? "false" : "true");
      dropMenu.hidden = expanded;
    });

    document.addEventListener("click", function (event) {
      if (!dropMenu.hidden && !dropMenu.contains(event.target) && event.target !== dropBtn) {
        closeGuides();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeGuides();
        if (nav) nav.classList.remove("is-open");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      }
    });
  }
})();
