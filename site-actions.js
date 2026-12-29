// Registers the Ask the Poem site's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a method on App.page, the page object script.js exports, so the
// assistant and the page itself share one set of rules. All five actions only read:
// nothing on the page or on the web changes when they run.

import { App } from "./script.js";
import { Collection } from "./collection.js";

const IDS = Collection.ids();

/**
 * Describes the poetry collection's operations as actions the agents can call.
 */
class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getCollectionAction());
    actions.register(SiteActions.readPoemAction());
    actions.register(SiteActions.searchPoemsAction());
    actions.register(SiteActions.getQuotePolicyAction());
    actions.register(SiteActions.requestQuoteAction());
  }

  static getCollectionAction() {
    return {
      name: "get_collection",
      description:
        "Read the collection's facts and the list of its poems: id, number, English and Korean title, one-line English summary, themes and line count. Call it first, before answering which poems exist or what the collection is, and to get a poem id for the other tools.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.getCollection,
    };
  }

  static getCollection() {
    return App.page.listPoems();
  }

  static readPoemAction() {
    return {
      name: "read_poem",
      description:
        "Read one poem whole, with numbered lines: the Korean original and the English translation, its summary, themes and line count. Call it before answering about a poem's words, imagery or meaning, and before quoting it. Line numbers here are the numbers website_request_quote takes.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: {
            type: "string",
            enum: IDS,
            description: "Poem id from website_get_collection, such as p01.",
          },
          language: {
            type: "string",
            enum: ["en", "ko", "both"],
            description: 'Which languages to return: "en", "ko" or "both". Default "both".',
          },
        },
      },
      execute: SiteActions.readPoem,
    };
  }

  static readPoem(args) {
    return App.page.readPoem(args.id, args.language ?? "both");
  }

  static searchPoemsAction() {
    return {
      name: "search_poems",
      description:
        "Search the collection's titles, themes and numbered lines for a word or phrase, in English, Korean or both. Returns the poem id, title, language and line number of each match, up to 15 matches. Use it to find which poems speak about a theme, feeling or object, then call website_read_poem for the poem itself.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["query"],
        properties: {
          query: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "A word or phrase to look for.",
          },
          language: {
            type: "string",
            enum: ["en", "ko", "both"],
            description: 'Which languages to search: "en", "ko" or "both". Default "both".',
          },
        },
      },
      execute: SiteActions.searchPoems,
    };
  }

  static searchPoems(args) {
    return App.page.search(args.query, args.language ?? "both");
  }

  static getQuotePolicyAction() {
    return {
      name: "get_quote_policy",
      description:
        "Read the collection's open quotation licence: the most lines allowed per request, the languages, the conditions and the attribution line. Call it before answering whether or how the poems may be quoted.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.getQuotePolicy,
    };
  }

  static getQuotePolicy() {
    return App.page.quotePolicy();
  }

  static requestQuoteAction() {
    return {
      name: "request_quote",
      description:
        "Issue a licensed quotation of up to 4 consecutive lines from one poem, with the exact numbered lines, the required attribution line and a receipt id. Call it only when the visitor asks to quote, cite or excerpt the poems. First call website_read_poem for the poem to choose the right line numbers. Ask for at most 4 lines: the site refuses longer excerpts with a reason. Does not change anything.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["poem_id", "start_line", "end_line"],
        properties: {
          poem_id: {
            type: "string",
            enum: IDS,
            description: "Poem id from website_get_collection, such as p01.",
          },
          start_line: {
            type: "integer",
            minimum: 1,
            maximum: 19,
            description: "First line of the quotation, as numbered in website_read_poem.",
          },
          end_line: {
            type: "integer",
            minimum: 1,
            maximum: 19,
            description: "Last line of the quotation, at most 3 after start_line.",
          },
          language: {
            type: "string",
            enum: ["en", "ko"],
            description: 'The language of the quotation: "en" or "ko". Default "en".',
          },
        },
      },
      execute: SiteActions.requestQuote,
    };
  }

  static requestQuote(args) {
    return App.page.requestQuote(args);
  }
}

export const registerActions = SiteActions.registerActions;
