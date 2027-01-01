/**
 * web_search — the assistant's web search, backed by the estate's self-hosted
 * SearXNG on nementia (owner-ratified 2026-12-31; see docs/web-search.md in
 * home_ansible). Queries SearXNG's JSON API over the LAN/tailnet, so no third
 * -party search engine ever sees the query.
 *
 * The endpoint defaults to http://nementia:8080 (resolved via the gateway's
 * static DNS); override with the SEARXNG_URL environment variable.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

const SEARXNG_URL = process.env.SEARXNG_URL ?? "http://nementia:8080";
const DEFAULT_LIMIT = 8;
const MAX_LIMIT = 20;
const SNIPPET_CHARS = 300;

const WebSearchInput = Type.Object({
	query: Type.String({ description: "The search query." }),
	limit: Type.Optional(
		Type.Number({ description: `Maximum results to return (default ${DEFAULT_LIMIT}, max ${MAX_LIMIT}).` }),
	),
	language: Type.Optional(Type.String({ description: "Language code filter, e.g. 'en' or 'sv'." })),
	categories: Type.Optional(
		Type.String({ description: "SearXNG category filter, e.g. 'general', 'images', 'news', 'it'." }),
	),
});

export default function webSearchExtension(pi: ExtensionAPI) {
	pi.registerTool({
		name: "web_search",
		label: "Web Search",
		description:
			"Search the web through the estate's self-hosted SearXNG meta-searcher " +
			"(running on nementia). Returns ranked titles, URLs, and snippets. Use for " +
			"current events, documentation, facts, versions, or anything not present in " +
			"the local repo or assistant memory.",
		promptSnippet: "Search the web via self-hosted SearXNG (current info, docs, facts, versions).",
		promptGuidelines: [
			"Use web_search for information not in the local repo or assistant memory, or for anything time-sensitive.",
			"Prefer web_search over guessing at versions, releases, changelogs, or current facts.",
		],
		parameters: WebSearchInput,
		async execute(_toolCallId, params, signal) {
			const limit = Math.min(params.limit ?? DEFAULT_LIMIT, MAX_LIMIT);
			const url = new URL("/search", SEARXNG_URL);
			url.searchParams.set("q", params.query);
			url.searchParams.set("format", "json");
			if (params.language) url.searchParams.set("language", params.language);
			if (params.categories) url.searchParams.set("categories", params.categories);

			let res;
			try {
				res = await fetch(url.toString(), { signal });
			} catch (err) {
				return {
					content: [
						{ type: "text", text: `web_search could not reach SearXNG at ${SEARXNG_URL}: ${String(err)}` },
					],
					details: { error: String(err), endpoint: SEARXNG_URL },
					isError: true,
				};
			}

			if (!res.ok) {
				return {
					content: [
						{ type: "text", text: `SearXNG returned HTTP ${res.status} for query: ${params.query}` },
					],
					details: { status: res.status, query: params.query, endpoint: SEARXNG_URL },
					isError: true,
				};
			}

			const data = (await res.json()) as {
				results?: Array<{ title?: string; url?: string; content?: string; engine?: string }>;
			};
			const results = (data.results ?? []).slice(0, limit);

			if (results.length === 0) {
				return {
					content: [{ type: "text", text: `No results for: ${params.query}` }],
					details: { query: params.query, count: 0, endpoint: SEARXNG_URL },
				};
			}

			const lines = results.map((r, i) => {
				const title = (r.title ?? "(untitled)").trim();
				const link = (r.url ?? "").trim();
				const snippet = (r.content ?? "").replace(/\s+/g, " ").trim().slice(0, SNIPPET_CHARS);
				return `${i + 1}. ${title}\n   ${link}\n   ${snippet}`;
			});

			return {
				content: [{ type: "text", text: lines.join("\n\n") }],
				details: { query: params.query, count: results.length, endpoint: SEARXNG_URL },
			};
		},
	});
}