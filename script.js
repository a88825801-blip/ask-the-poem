// The Ask the Poem page object. index.html loads this module, and both the site actions
// (site-actions.js) and the assistant mount (site.js) use the same page object, so the
// page and the assistant share one set of rules.

import { Collection, QUOTE_POLICY } from "./collection.js";
import { COLLECTION, POEMS } from "./poems.js";

/** One visitor's view of the page: which poems were opened, and the library operations. */
export class AppPage {
  constructor() {
    this.version = 0;
    this.opened = [];
  }

  /** The page state an agent reads before acting. */
  getState() {
    return {
      version: this.version,
      collection: Collection.list().collection,
      openedPoems: [...this.opened],
    };
  }

  /** Browse the collection: titles, themes and one-line summaries, without the text. */
  listPoems() {
    return Collection.list();
  }

  /** Read one poem, whole, with line numbers. */
  readPoem(id, language = "both") {
    const result = Collection.readPoem(id, language);
    if (result.ok && !this.opened.includes(id)) {
      this.opened.push(id);
    }
    return result;
  }

  /** Search titles, themes and lines. */
  search(query, language = "both") {
    return Collection.search(query, language);
  }

  /** The published quotation policy. */
  quotePolicy() {
    return Collection.quotePolicy();
  }

  /** Compose one licensed quotation of up to four consecutive lines. */
  requestQuote(args) {
    return Collection.requestQuote(args);
  }
}

/** The page: renders the collection and exposes App.page to the actions module. */
export class App {
  static page = new AppPage();

  /** Render the collection and the policy into the page's sections. */
  static render() {
    if (typeof document === "undefined") {
      return;
    }
    const list = document.querySelector("#collection-list");
    if (list && !list.dataset.rendered) {
      list.dataset.rendered = "1";
      list.replaceChildren(...POEMS.map(App.poemCard));
      const count = document.querySelector("#poem-count");
      if (count) {
        count.textContent = String(POEMS.length);
      }
    }
    const conditions = document.querySelector("#policy-conditions");
    if (conditions && !conditions.dataset.rendered) {
      conditions.dataset.rendered = "1";
      conditions.replaceChildren(
        ...QUOTE_POLICY.conditions.map((text) => {
          const item = document.createElement("li");
          item.textContent = text;
          return item;
        }),
      );
      const limit = document.querySelector("#policy-limit");
      if (limit) {
        limit.textContent = String(QUOTE_POLICY.maxLines);
      }
    }
  }

  /** One poem as a card that opens to the Korean original and the English translation. */
  static poemCard(poem) {
    const card = document.createElement("article");
    card.className = "poem-card";
    card.id = `poem-${poem.id}`;

    const details = document.createElement("details");
    details.className = "poem-details";

    const summary = document.createElement("summary");
    const number = document.createElement("span");
    number.className = "poem-number";
    number.textContent = String(poem.num).padStart(2, "0");
    const heading = document.createElement("span");
    heading.className = "poem-heading";
    const titleKo = document.createElement("span");
    titleKo.className = "poem-title-ko";
    titleKo.lang = "ko";
    titleKo.textContent = poem.title_ko;
    const titleEn = document.createElement("span");
    titleEn.className = "poem-title-en";
    titleEn.textContent = poem.title_en;
    heading.append(titleKo, titleEn);
    summary.append(number, heading);
    details.append(summary);

    const body = document.createElement("div");
    body.className = "poem-body";

    const intro = document.createElement("p");
    intro.className = "poem-summary";
    intro.textContent = poem.summary_en;
    body.append(intro);

    const text = document.createElement("div");
    text.className = "poem-text";
    text.append(App.stanzaColumn(poem, "ko", "한국어 원문"), App.stanzaColumn(poem, "en", "English"));

    const meta = document.createElement("p");
    meta.className = "poem-meta";
    meta.textContent = `${poem.line_count} lines · themes: ${poem.themes.join(", ")}`;

    body.append(text, meta);
    details.append(body);

    details.addEventListener("toggle", () => {
      if (details.open) {
        App.page.readPoem(poem.id, "both");
      }
    });

    card.append(details);
    return card;
  }

  /** One language's stanzas, each line numbered as the site's quotation tool numbers it. */
  static stanzaColumn(poem, language, label) {
    const column = document.createElement("div");
    column.className = "poem-column";
    const caption = document.createElement("p");
    caption.className = "poem-language";
    caption.textContent = label;
    column.append(caption);

    const stanzas = language === "ko" ? poem.stanzas : poem.en_stanzas;
    let lineNumber = 0;
    stanzas.forEach((stanza) => {
      const p = document.createElement("p");
      p.className = "stanza";
      p.lang = language === "ko" ? "ko" : "en";
      stanza.forEach((line) => {
        lineNumber += 1;
        const row = document.createElement("span");
        row.className = "poem-line";
        const marker = document.createElement("span");
        marker.className = "line-number";
        marker.textContent = String(lineNumber);
        marker.setAttribute("aria-hidden", "true");
        row.append(marker, document.createTextNode(line));
        p.append(row, document.createElement("br"));
      });
      column.append(p);
    });
    column.dataset.lines = String(lineNumber);
    return column;
  }
}

// Boot only in a browser. Node tests import this file for App.page without a DOM.
if (typeof window !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.render());
  } else {
    App.render();
  }
}
