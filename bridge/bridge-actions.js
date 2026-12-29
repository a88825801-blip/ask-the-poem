// The actions Ask the Poem shares with other agent websites, through its action bridge.
// Another site's assistant calls them from its own page; each read runs in a hidden frame
// on this site's origin. Every read returns only what this site's public page shows, so
// all five reads accept callers from any site.

import { Collection } from "../collection.js";

class BridgeActions {
  /** Every site on the web: these reads return only the published, public collection. */
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.getCollectionAction());
    actions.register(BridgeActions.readPoemAction());
    actions.register(BridgeActions.searchPoemsAction());
    actions.register(BridgeActions.getQuotePolicyAction());
    actions.register(BridgeActions.requestQuoteAction());
  }

  static getCollectionAction() {
    return {
      name: "get_collection",
      description:
        "Read the collection's facts and the list of its poems: id, number, English and Korean title, one-line English summary, themes and line count. Call it first, before answering which poems exist or what the collection is.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: BridgeActions.getCollection,
    };
  }

  static async getCollection() {
    return Collection.list();
  }

  static readPoemAction() {
    return {
      name: "read_poem",
      description:
        "Read one poem whole, with numbered lines: the Korean original and the English translation, its summary, themes and line count. Line numbers are the numbers request_quote takes.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: { type: "string", enum: Collection.ids(), description: "Poem id from get_collection, such as p01." },
          language: { type: "string", enum: ["en", "ko", "both"], description: 'Which languages to return. Default "both".' },
        },
      },
      execute: BridgeActions.readPoem,
    };
  }

  static async readPoem(args) {
    return Collection.readPoem(args.id, args.language ?? "both");
  }

  static searchPoemsAction() {
    return {
      name: "search_poems",
      description:
        "Search the collection's titles, themes and numbered lines for a word or phrase, in English, Korean or both. Returns the poem id, title, language and line number of each match, up to 15 matches.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["query"],
        properties: {
          query: { type: "string", minLength: 1, maxLength: 80, description: "A word or phrase to look for." },
          language: { type: "string", enum: ["en", "ko", "both"], description: 'Which languages to search. Default "both".' },
        },
      },
      execute: BridgeActions.searchPoems,
    };
  }

  static async searchPoems(args) {
    return Collection.search(args.query, args.language ?? "both");
  }

  static getQuotePolicyAction() {
    return {
      name: "get_quote_policy",
      description:
        "Read the collection's open quotation licence: the most lines allowed per request, the languages, the conditions and the attribution line.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: BridgeActions.getQuotePolicy,
    };
  }

  static async getQuotePolicy() {
    return Collection.quotePolicy();
  }

  static requestQuoteAction() {
    return {
      name: "request_quote",
      description:
        "Issue a licensed quotation of up to 4 consecutive lines from one poem, with the exact numbered lines, the required attribution line and a receipt id. First call read_poem to choose the line numbers. The site refuses longer excerpts with a reason.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["poem_id", "start_line", "end_line"],
        properties: {
          poem_id: { type: "string", enum: Collection.ids(), description: "Poem id from get_collection, such as p01." },
          start_line: { type: "integer", minimum: 1, maximum: 19, description: "First line of the quotation." },
          end_line: { type: "integer", minimum: 1, maximum: 19, description: "Last line of the quotation, at most 3 after start_line." },
          language: { type: "string", enum: ["en", "ko"], description: 'The language of the quotation: "en" or "ko". Default "en".' },
        },
      },
      execute: BridgeActions.requestQuote,
    };
  }

  static async requestQuote(args) {
    return Collection.requestQuote(args);
  }
}

export const registerActions = BridgeActions.registerActions;
