// Node tests for the collection rules and the open quotation policy.
// Run: node --test "tests/*.test.mjs"

import test from "node:test";
import assert from "node:assert/strict";
import { Collection, QUOTE_POLICY } from "../collection.js";
import { POEMS } from "../poems.js";

test("the collection lists ten poems with ids, titles and line counts", () => {
  const list = Collection.list();
  assert.equal(list.ok, true);
  assert.equal(list.collection.poem_count, 10);
  assert.equal(list.poems.length, 10);
  assert.deepEqual(Collection.ids(), POEMS.map((p) => p.id));
  for (const poem of list.poems) {
    assert.ok(poem.title_en && poem.title_ko);
    assert.ok(poem.line_count > 10);
    assert.equal(poem.stanzas, undefined, "the list does not include the poem text");
  }
});

test("every poem has the same number of Korean and English lines", () => {
  for (const poem of POEMS) {
    const ko = poem.stanzas.flat().length;
    const en = poem.en_stanzas.flat().length;
    assert.equal(ko, poem.line_count, `${poem.id} ko lines`);
    assert.equal(en, poem.line_count, `${poem.id} en lines`);
    assert.equal(poem.stanzas.length, poem.en_stanzas.length, `${poem.id} stanza count`);
  }
});

test("read_poem numbers the lines from 1 and refuses an unknown id", () => {
  const poem = Collection.readPoem("p01", "both");
  assert.equal(poem.ok, true);
  assert.equal(poem.line_count, 19);
  assert.equal(poem.en[0].lines[0].line, 1);
  assert.equal(poem.en.at(-1).lines.at(-1).line, 19);
  assert.equal(poem.ko[0].lines[0].line, 1);
  assert.equal(Collection.readPoem("nope").ok, false);
  assert.equal(Collection.readPoem("p01", "fr").ok, false);
});

test("search_poems finds words in lines and themes, and refuses an empty query", () => {
  const found = Collection.search("water", "en");
  assert.equal(found.ok, true);
  assert.ok(found.match_count > 0);
  assert.ok(found.matches.some((m) => m.id === "p03"));
  assert.equal(Collection.search("").ok, false);
  const korean = Collection.search("온실");
  assert.equal(korean.ok, true);
  assert.ok(korean.match_count > 0);
});

test("the open quotation policy allows at most four consecutive lines", () => {
  assert.equal(QUOTE_POLICY.maxLines, 4);
  const quote = Collection.requestQuote({ poem_id: "p06", start_line: 1, end_line: 4, language: "en" });
  assert.equal(quote.ok, true);
  assert.equal(quote.receipt, "AQ-P06-EN-01-04");
  assert.equal(quote.line_count, 4);
  assert.match(quote.attribution, /Gyuyeong Lee/);
  assert.match(quote.attribution, /Winter Glasshouse/);
  assert.match(quote.attribution, /Ten Rooms Under Glass/);
  assert.match(quote.quote, /^1\. /);

  const tooLong = Collection.requestQuote({ poem_id: "p06", start_line: 1, end_line: 5, language: "en" });
  assert.equal(tooLong.ok, false);
  assert.match(tooLong.reason, /at most 4/);

  const backwards = Collection.requestQuote({ poem_id: "p06", start_line: 5, end_line: 2, language: "en" });
  assert.equal(backwards.ok, false);

  const outOfRange = Collection.requestQuote({ poem_id: "p06", start_line: 18, end_line: 21, language: "en" });
  assert.equal(outOfRange.ok, false);

  const korean = Collection.requestQuote({ poem_id: "p10", start_line: 16, end_line: 17, language: "ko" });
  assert.equal(korean.ok, true);
  assert.equal(korean.receipt, "AQ-P10-KO-16-17");

  const wrongLanguage = Collection.requestQuote({ poem_id: "p10", start_line: 1, end_line: 2, language: "fr" });
  assert.equal(wrongLanguage.ok, false);
});

test("get_quote_policy states the limit, conditions and attribution template", () => {
  const policy = Collection.quotePolicy().policy;
  assert.equal(policy.max_lines, 4);
  assert.ok(policy.conditions.length >= 4);
  assert.match(policy.attribution_template, /\{titleEn\}/);
});
