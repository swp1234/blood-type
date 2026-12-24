(() => {
  "use strict";

  const ALLOWED_SURFACES = new Set(["direct", "es_blood_type_guide_primary"]);
  const ALLOWED_TARGETS = new Set(["reaction_test", "iq_test", "es_blood_type_guide"]);

  class BloodTypeCultureCards {
    constructor() {
      this.currentType = null;
      this.hasOpened = false;
      this.surface = this.getSurface();
      this.selection = document.getElementById("selection-screen");
      this.result = document.getElementById("result-screen");
      this.resultMark = document.getElementById("result-mark");
      this.resultTitle = document.getElementById("result-title");
      this.resultSummary = document.getElementById("result-summary");
      this.shareStatus = document.getElementById("share-status");
      this.play = new window.BloodTypePlay.LabelFreePlay({
        track: (name) => this.track(name, { content_language: this.getLanguage() }),
        share: (text, status) => this.share(text, status),
      });
      this.attachEvents();
      this.track("blood_type_culture_view", {
        content_language: this.getLanguage(),
        entry_surface: this.surface,
      });
      if (new URLSearchParams(location.search).get("start") === "1") {
        requestAnimationFrame(() => this.selection.scrollIntoView({ block: "start" }));
      }
    }

    getLanguage() {
      return window.i18n?.getCurrentLanguage?.() || document.documentElement.lang || "en";
    }

    getSurface() {
      const candidate = new URLSearchParams(location.search).get("surface") || "direct";
      return ALLOWED_SURFACES.has(candidate) ? candidate : "direct";
    }

    track(name, params = {}) {
      if (typeof window.gtag !== "function") return;
      window.gtag("event", name, { event_category: "blood_type_culture", ...params });
    }

    attachEvents() {
      document.querySelectorAll("[data-blood-type]").forEach((button) => {
        button.addEventListener("click", () => this.openCard(button.dataset.bloodType));
      });
      document.getElementById("back-button").addEventListener("click", () => this.showChoices());
      document.getElementById("share-button").addEventListener("click", () => {
        if (this.currentType) this.share(window.i18n.t("share.text"), this.shareStatus);
      });
      document.querySelectorAll("#related-links [data-target-slug]").forEach((link, index) => {
        link.addEventListener("click", () => {
          const target = link.dataset.targetSlug;
          if (!ALLOWED_TARGETS.has(target)) return;
          this.track("blood_type_culture_related_click", {
            target_slug: target,
            target_rank: index + 1,
          });
        });
      });
      this.setupLanguageSelector();
    }

    setupLanguageSelector() {
      const toggle = document.getElementById("lang-toggle");
      const menu = document.getElementById("lang-menu");
      toggle.addEventListener("click", () => {
        const willOpen = menu.hasAttribute("hidden");
        menu.toggleAttribute("hidden");
        toggle.setAttribute("aria-expanded", String(willOpen));
      });
      menu.querySelectorAll("[data-lang]").forEach((button) => {
        button.addEventListener("click", async () => {
          await window.i18n.setLanguage(button.dataset.lang);
          menu.setAttribute("hidden", "");
          toggle.setAttribute("aria-expanded", "false");
          if (this.currentType) this.renderCard();
          this.play.refresh();
        });
      });
      document.addEventListener("click", (event) => {
        if (toggle.contains(event.target) || menu.contains(event.target)) return;
        menu.setAttribute("hidden", "");
        toggle.setAttribute("aria-expanded", "false");
      });
    }

    openCard(type) {
      if (!new Set(["A", "B", "O", "AB"]).has(type)) return;
      this.currentType = type;
      this.renderCard();
      this.selection.hidden = true;
      this.result.hidden = false;
      this.shareStatus.textContent = "";
      if (!this.hasOpened) {
        this.hasOpened = true;
        this.track("blood_type_culture_open", {
          content_language: this.getLanguage(),
          entry_surface: this.surface,
        });
      }
      this.result.scrollIntoView({ block: "start" });
      document.getElementById("back-button").focus({ preventScroll: true });
    }

    renderCard() {
      const key = `profiles.${this.currentType}`;
      this.resultMark.textContent = this.currentType;
      this.resultTitle.textContent = window.i18n.t(`${key}.title`);
      this.resultSummary.textContent = window.i18n.t(`${key}.summary`);
    }

    showChoices() {
      this.result.hidden = true;
      this.selection.hidden = false;
      this.currentType = null;
      this.shareStatus.textContent = "";
      this.track("blood_type_culture_restart");
      this.selection.scrollIntoView({ block: "start" });
      document.querySelector("[data-blood-type]").focus({ preventScroll: true });
    }

    getShareUrl() {
      const url = new URL(location.origin + location.pathname);
      url.searchParams.set("lang", this.getLanguage());
      return url.toString();
    }

    async share(text, status) {
      const shareData = {
        title: window.i18n.t("share.title"),
        text,
        url: this.getShareUrl(),
      };
      try {
        if (navigator.share) {
          await navigator.share(shareData);
          this.track("blood_type_culture_share", { method: "native" });
          status.textContent = window.i18n.t("share.success");
          return;
        }
        await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
        this.track("blood_type_culture_share", { method: "clipboard" });
        status.textContent = window.i18n.t("share.copied");
      } catch (error) {
        if (error?.name !== "AbortError") status.textContent = window.i18n.t("share.error");
      }
    }
  }

  document.addEventListener("DOMContentLoaded", async () => {
    try {
      await window.i18n.init();
      window.bloodTypeCultureCards = new BloodTypeCultureCards();
    } finally {
      document.getElementById("app-loader")?.remove();
    }
  });
})();
