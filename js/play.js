(() => {
  "use strict";

  // Each line keeps the story it was taken from: S.<story><number>. The order mixes the stories and never changes.
  const LINES = ["O1", "A1", "AB1", "B1", "A3", "O2", "B3", "AB2", "A2", "O3", "AB3", "B2"];
  const STORIES = ["A", "B", "O", "AB"];
  const CLASHES = [["A1", "B1"], ["A3", "O1"], ["A2", "B2"], ["AB1", "O3"], ["A1", "AB3"]];
  const storyOf = (line) => line.replace(/\d$/, "");

  // Picks in, names of texts out. No text, no randomness, nothing stored.
  function read(picked, own) {
    const picks = LINES.filter((line) => picked.includes(line));
    const counts = Object.fromEntries(STORIES.map((story) => [story, picks.filter((line) => storyOf(line) === story).length]));
    const ranked = [...STORIES].sort((a, b) => counts[b] - counts[a]);
    const touched = ranked.filter((story) => counts[story] > 0);
    const leaders = touched.filter((story) => counts[story] === counts[ranked[0]]);
    const ownStory = STORIES.includes(own) ? own : null;

    let kind = "lead";
    if (!picks.length) kind = "none";
    else if (picks.length <= 2) kind = "few";
    else if (picks.length >= 10) kind = "many";
    else if (leaders.length >= 3) kind = "spread";
    else if (leaders.length === 2) kind = "tie";

    const lead = kind === "lead";
    const match = ownStory ? (leaders[0] === ownStory ? "same" : "other") : "open";
    const pair = STORIES.filter((story) => touched.slice(0, 2).includes(story));
    const clashes = CLASHES.filter((both) => both.every((line) => picks.includes(line))).slice(0, 2);
    const examples = touched.map((story) => picks.find((line) => storyOf(line) === story)).slice(0, 3);
    if (touched.length === 1) examples.push(...picks.filter((line) => !examples.includes(line)));

    return {
      kind,
      counts,
      ownStory,
      head: `head.${lead ? leaders[0] : kind}`,
      body: `body.${lead ? match : kind}`,
      margin: lead ? `margin.${counts[ranked[0]] - counts[ranked[1]] >= 2 ? "clear" : "narrow"}` : null,
      mix: !picks.length ? null : pair.length === 2 ? `pair.${pair.join("_")}` : `solo.${pair[0]}`,
      own: `own.${ownStory ? counts[ownStory] : own === "declined" ? "declined" : "unknown"}`,
      hits: ownStory ? LINES.filter((line) => storyOf(line) === ownStory && picks.includes(line)) : [],
      misses: ownStory ? LINES.filter((line) => storyOf(line) === ownStory && !picks.includes(line)) : [],
      clashes,
      reach: touched.length ? `reach.${touched.length}` : null,
      examples,
      sources: STORIES.filter((story) => counts[story]).map((story) => [story, picks.filter((line) => storyOf(line) === story)]),
      tryNow: `try.${lead ? match : { tie: "mixed", spread: "mixed", few: "few", none: "few", many: "many" }[kind]}`,
    };
  }

  const byId = (id) => document.getElementById(id);
  const t = (key) => window.i18n.t(`play.${key}`);

  function add(parent, tag, text, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }

  // <q> draws the quotation marks of the page language.
  function addQuotes(parent, lines) {
    const list = add(parent, "ul", "", "quote-list");
    lines.forEach((line) => add(add(list, "li"), "q", t(`s.${line}`)));
  }

  class LabelFreePlay {
    constructor({ track, share }) {
      this.track = track;
      this.home = [byId("intro-screen"), byId("selection-screen")];
      this.related = byId("related-section");
      this.question = byId("play-screen");
      this.result = byId("screen-result");
      this.clear();
      byId("start-btn").addEventListener("click", () => this.start());
      byId("play-prev").addEventListener("click", () => this.goBack());
      byId("play-again").addEventListener("click", () => this.start());
      byId("play-share").addEventListener("click", () => share(t("shareText"), byId("play-share-status")));
      byId("play-to-cards").addEventListener("click", () => this.leave());
    }

    clear() {
      this.step = 0;
      this.said = {};
      this.own = null;
    }

    start() {
      this.clear();
      byId("play-share-status").textContent = "";
      this.home.forEach((node) => { node.hidden = true; });
      this.related.hidden = true;
      this.result.hidden = true;
      byId("result-screen").hidden = true;
      this.question.hidden = false;
      this.track("test_start");
      this.renderQuestion(true);
    }

    leave() {
      this.clear();
      this.result.hidden = true;
      byId("play-reading").replaceChildren();
      byId("play-core").replaceChildren();
      this.home.forEach((node) => { node.hidden = false; });
      const cards = byId("selection-screen");
      cards.scrollIntoView({ block: "start" });
      cards.querySelector("button").focus({ preventScroll: true });
    }

    goBack() {
      if (!this.step) return;
      this.step -= 1;
      this.renderQuestion(true);
    }

    addOption(value, label, chosen, onPick) {
      const button = add(byId("play-options"), "button", "", "option play-option");
      button.type = "button";
      button.dataset.value = value;
      button.setAttribute("aria-pressed", String(chosen));
      add(button, "span", label);
      button.addEventListener("click", (event) => {
        // The second half of a double tap must not answer the next line.
        if (event.detail > 1) return;
        onPick();
      });
    }

    renderQuestion(moveFocus) {
      const line = LINES[this.step];
      const title = byId("play-line");
      byId("play-options").replaceChildren();
      byId("play-options").classList.toggle("is-own", !line);
      byId("play-progress-text").textContent = `${Math.min(this.step + 1, LINES.length)} / ${LINES.length}`;
      byId("play-progress-bar").style.width = `${(this.step / LINES.length) * 100}%`;
      byId("play-prev").disabled = this.step === 0;
      byId("play-prompt").textContent = line ? t("prompt") : t("ownDesc");
      title.textContent = line ? t(`s.${line}`) : t("ownTitle");
      if (line) {
        [["yes", true], ["no", false]].forEach(([name, value]) => {
          this.addOption(name, t(name), this.said[line] === value, () => {
            this.said[line] = value;
            this.step += 1;
            this.renderQuestion(true);
          });
        });
      } else {
        [...STORIES.map((story) => [story, t(`type.${story}`)]), ["unknown", t("ownUnknown")], ["declined", t("ownDeclined")]].forEach(([value, label]) => {
          this.addOption(value, label, false, () => this.finish(value));
        });
      }
      if (moveFocus) {
        this.question.scrollIntoView({ block: "start" });
        title.focus({ preventScroll: true });
      }
    }

    finish(own) {
      this.own = own;
      this.question.hidden = true;
      this.result.hidden = false;
      this.related.hidden = false;
      this.renderResult();
      this.track("test_complete");
      this.result.scrollIntoView({ block: "start" });
      byId("play-head").focus({ preventScroll: true });
    }

    renderResult() {
      const got = read(LINES.filter((line) => this.said[line]), this.own);
      byId("play-head").textContent = t(got.head);

      const core = byId("play-core");
      core.replaceChildren();
      const between = /^(ja|zh)/.test(document.documentElement.lang) ? "" : " ";
      add(core, "p", [got.body, got.margin].filter(Boolean).map(t).join(between));
      if (got.mix) add(core, "p", t(got.mix), "play-mix");

      const reading = byId("play-reading");
      reading.replaceChildren();
      const section = (heading, className = "") => {
        const node = add(reading, "section", "", `play-block ${className}`.trim());
        add(node, "h3", t(heading));
        return node;
      };

      const counts = add(section("h.count"), "ul", "", "count-list");
      STORIES.forEach((story) => {
        const row = add(counts, "li", "", story === got.ownStory ? "is-mine" : "");
        const name = add(row, "span", t(`story.${story}`), "count-name");
        if (story === got.ownStory) add(name, "small", t("mine"));
        const pips = add(row, "span", "", "count-pips");
        pips.setAttribute("aria-hidden", "true");
        for (let i = 0; i < 3; i += 1) add(pips, "i", "", i < got.counts[story] ? "on" : "");
        add(row, "span", t(`count.${got.counts[story]}`), "count-number");
      });

      const own = section("h.own");
      add(own, "p", t(got.own));
      [["h.hit", got.hits], ["h.miss", got.misses]].forEach(([heading, lines]) => {
        if (!lines.length) return;
        add(own, "h4", t(heading));
        addQuotes(own, lines);
      });

      if (got.mix && Object.values(got.counts).reduce((a, b) => a + b, 0) > 1) {
        const clash = section("h.clash");
        got.clashes.forEach((both) => {
          addQuotes(clash, both);
          add(clash, "p", t(`clash.${both.join("_")}`));
        });
        if (!got.clashes.length) add(clash, "p", t("clash.none"));
      }

      if (got.reach) {
        const why = section("h.why");
        add(why, "p", t(got.reach));
        const list = add(why, "ul", "", "why-list");
        got.examples.forEach((line) => {
          const item = add(list, "li");
          add(item, "q", t(`s.${line}`));
          add(item, "p", t(`why.${line}`));
        });
      }

      add(section("h.try", "is-try"), "p", t(got.tryNow));

      if (got.sources.length) {
        const details = add(reading, "details", "", "play-sources");
        add(details, "summary", t("h.sources"));
        got.sources.forEach(([story, lines]) => {
          add(details, "h4", t(`story.${story}`));
          addQuotes(details, lines);
        });
      }
    }

    refresh() {
      if (!this.question.hidden) this.renderQuestion(false);
      if (!this.result.hidden) this.renderResult();
    }
  }

  window.BloodTypePlay = { LINES, STORIES, read, LabelFreePlay };
})();
