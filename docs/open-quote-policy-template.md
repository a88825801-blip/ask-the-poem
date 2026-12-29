# Open Quote Policy — a reusable template for writers' agentic websites

Ask the Poem publishes its quotation terms as **data**: the same module that states the
policy issues the licensed quotation and the receipt. Any writer, magazine or archive can
reuse this pattern on their own site, so an AI agent can find the page, read the terms and
quote with the author's conditions attached.

This is the *pattern*, not a legal licence. Change the numbers and the wording to fit your
own work.

## 1. State the policy as one object

```js
export const QUOTE_POLICY = Object.freeze({
  name: "Your Site Open Quote Policy 1.0",
  maxLines: 4,                         // the whole rule in one number
  languages: ["en", "ko"],
  conditions: [
    "Quote up to 4 consecutive lines from one poem per request.",
    "Keep the words exactly as written.",
    "Always give the attribution the site returns: poet, poem title, collection title and link.",
    "Personal, educational, journalistic and non-commercial uses are allowed under this policy.",
    "Longer excerpts, commercial reprints and anthologies need the poet's permission, which this site cannot grant.",
  ],
  attributionTemplate: 'From "{titleEn} ({titleKo})" by YOUR NAME, in YOUR COLLECTION, {siteUrl}',
  siteUrl: "https://your-site.example/",
});
```

## 2. One function issues the quotation — and refuses

`requestQuote({ poem_id, start_line, end_line, language })` returns either

```json
{ "ok": true, "receipt": "AQ-P06-EN-01-04", "line_count": 4,
  "quote": "1. …\n2. …", "attribution": "From \"…\" by …" }
```

or

```json
{ "ok": false, "reason": "A quotation may be at most 4 consecutive lines (asked for 5). Call website_get_quote_policy for the terms." }
```

Refuse every request outside the policy: more than `maxLines` lines, a backwards or
out-of-range line span, an unknown poem id, an unsupported language. The refusal text tells
the agent what to do next, so it stops asking for ten lines instead of inventing a quote.

The **receipt id** is the point of the pattern: `AQ-<poem id>-<language>-<first line>-<last line>`
(deterministic, so the same request gives the same receipt and the author can trace it).

## 3. Expose two site actions (read-only)

| Action | Returns |
| --- | --- |
| `get_quote_policy` | the policy object: name, `max_lines`, languages, conditions, attribution template |
| `request_quote` | the licensed lines + attribution + receipt, or `{ok:false, reason}` |

Register them with the site-action registry of your open agentic site (see
`agent-manifest.json` → `actions.agentTools`), give the agent instructions that call
`get_quote_policy` before quoting, and share the two reads through the action bridge if
you want other agentic sites to be able to call them.

## 4. Test the rules, not the prose

```js
assert.equal(QUOTE_POLICY.maxLines, 4);
assert.equal(requestQuote({ poem_id: "p06", start_line: 1, end_line: 4, language: "en" }).receipt, "AQ-P06-EN-01-04");
assert.equal(requestQuote({ poem_id: "p06", start_line: 1, end_line: 5, language: "en" }).ok, false);
```

Also assert that every poem has the same number of lines in every language and that a
quoted line is the exact numbered line — line numbering is the contract between the page
and the quotation tool.

## 5. What Ask the Poem does with the same pattern

- Source of the policy: `collection.js` (`QUOTE_POLICY`, `Collection.requestQuote`)
- Actions: `site-actions.js` (`get_quote_policy`, `request_quote`) and `bridge/bridge-actions.js`
- Network definitions: `ask_the_poem.hocon`
- Tests: `tests/collection.test.mjs`

MIT-licensed code: copy `collection.js`, `site-actions.js` and the tests, swap in your
collection, and keep the attribution line pointing at your site.
