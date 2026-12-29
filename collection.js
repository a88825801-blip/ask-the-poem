// The site's library: reading, searching and quoting the poems.
//
// This module is plain data and pure functions, so the page, the site actions and the
// action bridge another agent site loads all share one set of rules.

import { COLLECTION, POEMS } from "./poems.js";

/** The open quotation licence this collection publishes. */
export const QUOTE_POLICY = Object.freeze({
  name: "Winter Glasshouse Open Quote Policy 1.0",
  maxLines: 4,
  languages: ["en", "ko"],
  conditions: [
    "Quote up to 4 consecutive lines from one poem per request.",
    "Keep the words exactly as written; do not rewrite, abridge or translate a quotation beyond the licensed language.",
    "Always give the attribution the site returns: poet, poem title, collection title and link.",
    "Personal, educational, journalistic and non-commercial uses are allowed under this policy.",
    "Longer excerpts, commercial reprints and anthologies need the poet's permission, which this site cannot grant.",
  ],
  attributionTemplate:
    'From "{titleEn} ({titleKo})" by Gyuyeong Lee (이규영), in Winter Glasshouse — Ten Rooms Under Glass, {siteUrl}',
  siteUrl: COLLECTION.site_url,
});

const POEM_BY_ID = new Map(POEMS.map((poem) => [poem.id, poem]));

/** Split a stanza list into numbered lines, with each stanza's starting line. */
function numberStanzas(stanzas) {
  const out = [];
  let line = 1;
  stanzas.forEach((stanza) => {
    out.push({
      stanza: out.length + 1,
      start_line: line,
      end_line: line + stanza.length - 1,
      lines: stanza.map((text) => ({ line: line++, text })),
    });
  });
  return out;
}

/** Every line of one language, in order. */
function flatLines(poem, language) {
  const stanzas = language === "ko" ? poem.stanzas : poem.en_stanzas;
  return stanzas.flat();
}

function attributionFor(poem) {
  return QUOTE_POLICY.attributionTemplate
    .replace("{titleEn}", poem.title_en)
    .replace("{titleKo}", poem.title_ko)
    .replace("{siteUrl}", QUOTE_POLICY.siteUrl);
}

export class Collection {
  /** The whole library, without the poem text: what a visitor or an agent browses first. */
  static list() {
    return {
      ok: true,
      collection: {
        id: COLLECTION.id,
        title_en: COLLECTION.title_en,
        title_ko: COLLECTION.title_ko,
        poet_en: COLLECTION.poet_en,
        poet_ko: COLLECTION.poet_ko,
        description_en: COLLECTION.description_en,
        site_url: COLLECTION.site_url,
        poem_count: POEMS.length,
        quote_policy: {
          name: QUOTE_POLICY.name,
          max_lines: QUOTE_POLICY.maxLines,
          languages: QUOTE_POLICY.languages,
        },
      },
      poems: POEMS.map((poem) => ({
        id: poem.id,
        number: poem.num,
        title_en: poem.title_en,
        title_ko: poem.title_ko,
        summary_en: poem.summary_en,
        themes: poem.themes,
        line_count: poem.line_count,
      })),
    };
  }

  /** Ids in manifest order, for schemas. */
  static ids() {
    return POEMS.map((poem) => poem.id);
  }

  /**
   * Read one poem, whole, with line numbers so a quotation can name exact lines.
   *
   * :param id: The poem id, such as p01.
   * :param language: "en", "ko" or "both".
   */
  static readPoem(id, language = "en") {
    const poem = POEM_BY_ID.get(id);
    if (!poem) {
      return { ok: false, reason: `There is no poem with id "${id}". Call website_get_collection for the ids.` };
    }
    if (!["en", "ko", "both"].includes(language)) {
      return { ok: false, reason: `The language must be "en", "ko" or "both", not "${language}".` };
    }
    const result = {
      ok: true,
      id: poem.id,
      number: poem.num,
      title_en: poem.title_en,
      title_ko: poem.title_ko,
      summary_en: poem.summary_en,
      themes: poem.themes,
      line_count: poem.line_count,
      language,
    };
    if (language === "en" || language === "both") {
      result.en = numberStanzas(poem.en_stanzas);
    }
    if (language === "ko" || language === "both") {
      result.ko = numberStanzas(poem.stanzas);
    }
    return result;
  }

  /**
   * Search titles, themes and lines in one or both languages.
   *
   * :param query: Words to look for, 1 to 80 characters.
   * :param language: "en", "ko" or "both".
   */
  static search(query, language = "both") {
    const text = String(query ?? "").trim().toLowerCase();
    if (text.length < 1 || text.length > 80) {
      return { ok: false, reason: "Give a search word or phrase of 1 to 80 characters." };
    }
    if (!["en", "ko", "both"].includes(language)) {
      return { ok: false, reason: `The language must be "en", "ko" or "both", not "${language}".` };
    }
    const matches = [];
    for (const poem of POEMS) {
      if (poem.title_en.toLowerCase().includes(text) || poem.title_ko.includes(query.trim())
          || poem.themes.some((theme) => theme.toLowerCase().includes(text))) {
        matches.push({ id: poem.id, title_en: poem.title_en, title_ko: poem.title_ko, match: "title or theme" });
      }
      const langs = language === "en" ? ["en"] : language === "ko" ? ["ko"] : ["en", "ko"];
      for (const lang of langs) {
        flatLines(poem, lang).forEach((line, index) => {
          if (line.toLowerCase().includes(text)) {
            matches.push({
              id: poem.id,
              title_en: poem.title_en,
              language: lang,
              line: index + 1,
              text: line,
            });
          }
        });
      }
    }
    const capped = matches.slice(0, 15);
    return {
      ok: true,
      query: query.trim(),
      language,
      match_count: matches.length,
      returned: capped.length,
      matches: capped,
      note: matches.length > capped.length ? "Only the first 15 matches are returned. Use a narrower query." : undefined,
    };
  }

  /** The quote policy an agent reads before it quotes. */
  static quotePolicy() {
    return {
      ok: true,
      policy: {
        name: QUOTE_POLICY.name,
        max_lines: QUOTE_POLICY.maxLines,
        languages: QUOTE_POLICY.languages,
        conditions: QUOTE_POLICY.conditions,
        attribution_template: QUOTE_POLICY.attributionTemplate,
        site_url: QUOTE_POLICY.siteUrl,
        how_to_request: "Call website_request_quote with the poem id, the first and last line numbers (at most 4 consecutive lines) and the language. It returns the exact lines, the attribution line and a receipt id.",
        what_it_cannot_do: [
          "Grant more than 4 lines per request, or combine separate requests to quote more than 4 lines of one poem.",
          "Grant commercial reprint or anthology rights.",
          "Change the words or supply an unlicensed translation.",
        ],
      },
    };
  }

  /**
   * Compose one licensed quotation of up to 4 consecutive lines, with attribution.
   *
   * :param args: poem_id, start_line, end_line, language.
   */
  static requestQuote(args) {
    const { poem_id: id, start_line: start, end_line: end } = args ?? {};
    const language = args?.language ?? "en";
    const poem = POEM_BY_ID.get(id);
    if (!poem) {
      return { ok: false, reason: `There is no poem with id "${id}". Call website_get_collection for the ids.` };
    }
    if (!["en", "ko"].includes(language)) {
      return { ok: false, reason: 'The language must be "en" or "ko".' };
    }
    if (!Number.isInteger(start) || !Number.isInteger(end)) {
      return { ok: false, reason: "start_line and end_line must be whole numbers." };
    }
    if (start < 1 || end > poem.line_count || start > end) {
      return {
        ok: false,
        reason: `The poem "${poem.title_en}" has lines 1 to ${poem.line_count}. Give a start_line and end_line inside that range with start_line not after end_line.`,
      };
    }
    const count = end - start + 1;
    if (count > QUOTE_POLICY.maxLines) {
      return {
        ok: false,
        reason: `The open quotation licence allows at most ${QUOTE_POLICY.maxLines} consecutive lines per request, and this request asks for ${count}. Ask for ${QUOTE_POLICY.maxLines} lines or fewer, or suggest the visitor read the whole poem on the page. Longer excerpts need the poet's permission, which this site cannot grant.`,
        policy: { max_lines: QUOTE_POLICY.maxLines, requested_lines: count },
      };
    }
    const lines = flatLines(poem, language).slice(start - 1, end);
    const receipt = `AQ-${poem.id.toUpperCase()}-${language.toUpperCase()}-${String(start).padStart(2, "0")}-${String(end).padStart(2, "0")}`;
    return {
      ok: true,
      receipt,
      poem_id: poem.id,
      title_en: poem.title_en,
      title_ko: poem.title_ko,
      language,
      start_line: start,
      end_line: end,
      line_count: count,
      quote: lines.map((text, index) => `${start + index}. ${text}`).join("\n"),
      attribution: attributionFor(poem),
      conditions: QUOTE_POLICY.conditions.slice(0, 4),
      policy: QUOTE_POLICY.name,
    };
  }
}
