# Ask the Poem — an open agentic poetry site

**Winter Glasshouse (겨울 온실) — Ten Rooms Under Glass**, a serial poem in ten rooms by
Gyuyeong Lee (이규영), published as an **open agentic website** for the
[Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) (Cognizant, Devpost;
submissions close 2027-01-12 01:00 KST).

Live site: https://a88825801-blip.github.io/ask-the-poem/

## The idea

Poems live on the web, but an AI agent reading for a person has no agreed way to find an
author's page, ask what a poem says, or quote it with the author's terms attached. Ask the
Poem gives one poet's collection an agent-callable face:

- **It is a complete poetry reading page** — ten poems, Korean original beside the poet's
  English translation, every line numbered the way the quotation tool numbers it.
- **It is an open agentic website** — per the Worldwide Agentic Web MVP profile 0.3: an
  `agent-manifest.json`, a resolved Neuro SAN network (`ask_the_poem.network.json`), a
  browser runtime, five registered site actions, and a page chat that runs on the
  visitor's own LLM key (BYOK; the site host pays for no model calls).
- **It carries an open quotation licence** — `get_quote_policy` states the terms and
  `request_quote` issues up to **4 consecutive lines**, in English or Korean, with the
  exact numbered lines, the attribution line and a receipt id (`AQ-P06-EN-01-04`). Longer
  excerpts, reprints and anthologies are refused with a reason; they need the poet's
  permission, which the site cannot grant.
- **Other agent websites can call it** — `bridge/bridge-actions.js` shares the five reads
  with every origin (they return only what the public page shows), so a visitor's agent on
  another agentic site can ask this collection for a quote.

## The agent network

| Agent | Job | Tools |
| --- | --- | --- |
| `poem_host` (front) | Host of the collection: which poems exist, what their lines say, which poems speak to a feeling | `website_get_collection`, `website_search_poems`, `website_read_poem`; delegates quotation requests to `quote_desk` |
| `quote_desk` | Quotation desk: the open quotation policy and licensed quotations | `website_get_quote_policy`, `website_request_quote`, `website_read_poem` |

Network name: `ask_the_poem` → network URL `…/ask-the-poem/ask_the_poem` (folder holding
`agent-manifest.json`, then the network name).

### Site actions (all reads: nothing on the page or the web changes)

| Action | Effect | Returns |
| --- | --- | --- |
| `get_collection` | read | collection facts + ten poems: id, number, titles (ko/en), one-line summary, themes, line count |
| `read_poem` | read | one poem whole, numbered lines in `en`, `ko` or `both`, summary, themes |
| `search_poems` | read | matches in titles, themes and numbered lines (max 15) |
| `get_quote_policy` | read | the Winter Glasshouse Open Quote Policy 1.0: max 4 lines, conditions, attribution template |
| `request_quote` | read | licensed quotation: numbered lines + attribution + receipt id; refuses > 4 lines, out-of-range lines, unknown ids or languages with a reason |

## Files

| Path | What it is |
| --- | --- |
| `index.html`, `styles.css` | the reading page and the assistant section |
| `poems.js` | the collection: Korean original + English translation, line-aligned; collection metadata |
| `collection.js` | pure library: `list`, `readPoem`, `search`, `quotePolicy`, `requestQuote` |
| `script.js` | `App.page` (what the page and actions share) and the page renderer |
| `site-actions.js` | the five site actions the runtime registers (`actions.agentTools`) |
| `site.js`, `chat-follow.js` | assistant mount (boots the runtime, greeting) |
| `ask_the_poem.hocon` | source of `ask_the_poem.network.json` (edit this, then rebuild) |
| `ask_the_poem.network.json` | built, resolved network definition |
| `agent-manifest.json`, `links.json`, `agent-mcp.json`, `.well-known/` | published bundle files (generated or kept in sync by the build) |
| `bridge/` | action bridge for other agent sites: `bridge-actions.js` (shared reads; build-generated `action-bridge.html`, `agent-manifest.json`) |
| `runtime/` | the reference browser runtime copied from the `agentify-website` skill (Apache 2.0, `runtime/LICENSE.txt`); do not edit it |
| `tests/` | Node tests of the collection rules and the quote policy |
| `docs/open-quote-policy-template.md` | the reusable Open Quote Policy pattern for other writers' agentic sites |
| `.nojekyll` | tells GitHub Pages to serve `.well-known/` and every file verbatim |

## Run locally

```shell
# from the repository root
node skills/agentify-website/scripts/serve_site.mjs . --host 127.0.0.1 --port 8080
# open http://127.0.0.1:8080/
# then expand "⚙ AI model settings" and add your own LLM key (or Connect with OpenRouter / Otari)
```

The server sends `Access-Control-Allow-Origin: *` on the public files so other agent sites
can call this one.

## Verify

```shell
# rebuild the network and check it (reports errors and warnings)
node skills/agentify-website/scripts/build_network.mjs ask_the_poem.hocon --manifest agent-manifest.json --check

# the collection and quote policy rules
node --test "tests/*.test.mjs"

# Stage 1 conformance (files check; add --local-site to also run the page check in Chrome)
node conformance/check_site.mjs http://127.0.0.1:8080/ --files-only
```

## Hosting notes (GitHub Pages)

- The site is published from the `gh-pages` branch on GitHub Pages at
  https://a88825801-blip.github.io/ask-the-poem/ (HTTPS enforced, `.well-known/` included
  through `.nojekyll`).
- Checked on the live host: the public files answer `200` with `Content-Type:
  application/json` (JSON) / `application/javascript` (modules) and
  `Access-Control-Allow-Origin: *` on every file, so other sites and agents can read the
  manifest, the network and the actions.
- No API keys, tokens or personal data are published in the bundle.

## Licence

- Code: MIT (see `LICENSE`).
- Runtime: Apache 2.0 (`runtime/LICENSE.txt`).
- Poems: © 2026 Gyuyeong Lee (이규영). Published under the Winter Glasshouse Open Quote Policy
  1.0 as stated in `get_quote_policy`.

## Roadmap

- [x] Collection data (10 poems, ko + en, line numbering) and quote policy engine
- [x] Agent network (2 agents, 5 site actions), manifest, bridge, build passes
- [x] Reading page + assistant mount + responsive styles
- [x] Stage 1 file conformance: PASS (all file checks)
- [x] Node tests under `tests/`: 6/6 pass
- [x] Publish on GitHub Pages
- [x] Stage 1 conformance on the live URL, files and page check: **PASS**
  (`check_site.mjs https://a88825801-blip.github.io/ask-the-poem/`)
- [x] Screenshots (desktop and mobile)
- [ ] Under-2-minute demo video (English, in the entrant's voice, public on YouTube)
- [ ] Devpost submission: add the video link and send
