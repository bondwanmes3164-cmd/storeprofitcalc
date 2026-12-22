(function () {
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  if (!document.querySelector('script[src="/_vercel/insights/script.js"]')) {
    const analytics = document.createElement("script");
    analytics.defer = true;
    analytics.src = "/_vercel/insights/script.js";
    document.head.appendChild(analytics);
  }

  const toggle = document.querySelector("[data-menu-toggle]");
  const nav = document.querySelector("[data-nav-links]");
  const dropBtn = document.querySelector("[data-guides-toggle]");
  const dropMenu = document.querySelector("[data-guides-menu]");
  const langBtn = document.querySelector("[data-lang-toggle]");
  const langMenu = document.querySelector("[data-lang-menu]");

  function closeGuides() {
    if (!dropBtn || !dropMenu) return;
    dropBtn.setAttribute("aria-expanded", "false");
    dropMenu.hidden = true;
  }

  function closeLang() {
    if (!langBtn || !langMenu) return;
    langBtn.setAttribute("aria-expanded", "false");
    langMenu.hidden = true;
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
      closeLang();
    });
  }

  if (langBtn && langMenu) {
    langBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      const expanded = langBtn.getAttribute("aria-expanded") === "true";
      langBtn.setAttribute("aria-expanded", expanded ? "false" : "true");
      langMenu.hidden = expanded;
      closeGuides();
    });

    langMenu.querySelectorAll("[data-lang]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (window.SPC_I18N) window.SPC_I18N.setLang(btn.getAttribute("data-lang"));
        closeLang();
      });
    });
  }

  document.addEventListener("click", function (event) {
    if (dropMenu && !dropMenu.hidden && !dropMenu.contains(event.target) && event.target !== dropBtn) {
      closeGuides();
    }
    if (langMenu && !langMenu.hidden && !langMenu.contains(event.target) && event.target !== langBtn && !langBtn.contains(event.target)) {
      closeLang();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeGuides();
      closeLang();
      if (nav) nav.classList.remove("is-open");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    }
  });
})();
