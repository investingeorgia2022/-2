import { createFileRoute } from "@tanstack/react-router";
import { readUserGemini } from "@/server/geminiRouter";
import { askJson } from "@/server/talmudAi";

const SEFARIA_BASE = "https://www.sefaria.org";
const QUERY_RESOLVE_TTL_MS = 10 * 60 * 1000;

const GEORGIAN_TERM_TO_SEFARIA: Array<{ re: RegExp; he: string; en: string }> = [
  { re: /სიყვარულ/i, he: "אהבה", en: "love" },
  { re: /მშვიდობ|შალომ/i, he: "שלום", en: "peace" },
  { re: /შაბათ/i, he: "שבת", en: "Shabbat" },
  { re: /თორა/i, he: "תורה", en: "Torah" },
  { re: /მიცვ|მცნებ/i, he: "מצוה", en: "commandment" },
  { re: /ლოცვ|თეფილ/i, he: "תפילה", en: "prayer" },
  { re: /კურთხევ|ბერახ/i, he: "ברכה", en: "blessing" },
  { re: /სიბრძნ|ხოხმ/i, he: "חכמה", en: "wisdom" },
  { re: /სამართ|მიშფატ/i, he: "משפט", en: "justice" },
  { re: /წყალობ|სიკეთ|ხესედ/i, he: "חסד", en: "kindness" },
  { re: /მოწყალ|ცედაკ/i, he: "צדקה", en: "charity" },
  { re: /მონანი|თეშუვ|სინანულ/i, he: "תשובה", en: "repentance" },
  { re: /წმინდ|სიწმინდ|კადოშ/i, he: "קדוש", en: "holy" },
  { re: /სულ[ია]/i, he: "נשמה", en: "soul" },
  { re: /სინათლ|ნათელ/i, he: "אור", en: "light" },
  { re: /რწმენ|ემუნა/i, he: "אמונה", en: "faith" },
  { re: /სიმართლ|ჭეშმარიტ|ემეთ/i, he: "אמת", en: "truth" },
  { re: /მოსე/i, he: "משה", en: "Moses" },
  { re: /აბრაამ/i, he: "אברהם", en: "Abraham" },
  { re: /ისააკ|იცხაკ/i, he: "יצחק", en: "Isaac" },
  { re: /იაკობ/i, he: "יעקב", en: "Jacob" },
  { re: /დავით/i, he: "דוד", en: "David" },
  { re: /სოლომონ|შლომო/i, he: "שלמה", en: "Solomon" },
  { re: /მესია|მაშიახ/i, he: "משיח", en: "Messiah" },
  { re: /დაბადებ|ბერეშით/i, he: "בראשית", en: "Genesis" },
  { re: /ფსალმუნ|თეჰილიმ/i, he: "תהלים", en: "Psalms" },
  { re: /ზოჰარ/i, he: "זוהר", en: "Zohar" },
  { re: /შულხან\s*(?:ყარუხ|არუხ)/i, he: "שולחן ערוך", en: "Shulchan Arukh" },
];

function stripNikudForSearch(text: string): string {
  return String(text || "")
    .replace(/[\u0591-\u05C7]/g, "")
    .replace(/[״׳"'.,;:?!()[\]{}—–-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function translateQueryViaGtx(
  query: string,
  targetLang: "iw" | "en",
  requestSignal?: AbortSignal,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3800);
  const onAbort = () => controller.abort();
  requestSignal?.addEventListener("abort", onAbort, { once: true });

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ka&tl=${targetLang}&dt=t&q=${encodeURIComponent(
      query.slice(0, 240),
    )}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return "";
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data) || !Array.isArray(data[0])) return "";
    const joined = (data[0] as unknown[])
      .map((part) => (Array.isArray(part) ? String(part[0] || "") : ""))
      .join(" ")
      .trim();
    return targetLang === "iw" ? stripNikudForSearch(joined) : joined.replace(/\s+/g, " ").trim();
  } catch {
    return "";
  } finally {
    clearTimeout(timer);
    requestSignal?.removeEventListener("abort", onAbort);
  }
}

async function resolveGeorgianSearchQueries(
  query: string,
  request: Request,
): Promise<string[]> {
  const cacheKey = `sefaria:ka-query:${query.toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (Array.isArray(cached) && cached.length > 0) {
    return cached.filter((x): x is string => typeof x === "string");
  }

  const heCandidates: string[] = [];
  const enCandidates: string[] = [];
  const pushHe = (v: string) => {
    const clean = stripNikudForSearch(v);
    if (clean && /[\u0590-\u05FF]/.test(clean) && !heCandidates.includes(clean)) {
      heCandidates.push(clean);
    }
  };
  const pushEn = (v: string) => {
    const clean = v.replace(/\s+/g, " ").trim();
    if (clean && /[A-Za-z]/.test(clean) && !enCandidates.includes(clean)) {
      enCandidates.push(clean);
    }
  };

  for (const entry of GEORGIAN_TERM_TO_SEFARIA) {
    if (entry.re.test(query)) {
      pushHe(entry.he);
      pushEn(entry.en);
    }
  }

  const aiPromise: Promise<{ hebrew?: unknown; english?: unknown }> = Promise.race([
    askJson(
      "Convert a Georgian Sefaria library search query into 1 short Hebrew/Aramaic Sefaria search phrase and 1 English keyword phrase.",
      '{"hebrew":"unpointed Hebrew search phrase","english":"English search phrase"}',
      { query },
      { user: readUserGemini(request), tier: "lite" },
    ).catch(() => ({})),
    new Promise<{ hebrew?: unknown; english?: unknown }>((resolve) =>
      setTimeout(() => resolve({}), 3800),
    ),
  ]);

  const [gtxHe, gtxEn, aiJson] = await Promise.all([
    translateQueryViaGtx(query, "iw", request.signal),
    translateQueryViaGtx(query, "en", request.signal),
    aiPromise,
  ]);

  if (typeof aiJson.hebrew === "string") pushHe(aiJson.hebrew);
  if (typeof aiJson.english === "string") pushEn(aiJson.english);
  if (gtxHe) pushHe(gtxHe);
  if (gtxEn) pushEn(gtxEn);

  const combined = [...heCandidates.slice(0, 2), ...enCandidates.slice(0, 1)].slice(0, 3);
  if (combined.length > 0) {
    setCached(cacheKey, combined, QUERY_RESOLVE_TTL_MS);
  }
  return combined;
}

interface CachedEntry {
  data: unknown;
  expiresAt: number;
}

const serverCache = new Map<string, CachedEntry>();
const INDEX_TTL_MS = 60 * 60 * 1000; // 1 hour for full catalog index
const TOC_TTL_MS = 30 * 60 * 1000; // 30 min for book TOC / shape

function getCached(key: string): unknown | null {
  const entry = serverCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    serverCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key: string, data: unknown, ttlMs: number) {
  if (serverCache.size > 200) {
    const firstKey = serverCache.keys().next().value;
    if (firstKey) serverCache.delete(firstKey);
  }
  serverCache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

function jsonResponse(body: unknown, status = 200, cacheControl = "no-store") {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": cacheControl,
    },
  });
}

async function fetchUpstreamJson(
  upstreamUrl: string,
  requestSignal: AbortSignal | undefined,
  init?: RequestInit,
  timeoutMs = 15000,
): Promise<{ ok: boolean; status: number; data: unknown }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  requestSignal?.addEventListener("abort", onAbort, { once: true });

  try {
    const res = await fetch(upstreamUrl, {
      ...init,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(init?.headers || {}),
      },
    });
    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { raw: text.slice(0, 500) };
    }
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
    requestSignal?.removeEventListener("abort", onAbort);
  }
}

export const Route = createFileRoute("/api/talmud/sefaria")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (request.signal?.aborted) {
          return new Response(null, { status: 499 });
        }

        const url = new URL(request.url);
        const action = (url.searchParams.get("action") || "").trim();

        try {
          if (action === "index") {
            const cached = getCached("sefaria:index");
            if (cached) {
              return jsonResponse(cached, 200, "public, max-age=1800");
            }
            const res = await fetchUpstreamJson(
              `${SEFARIA_BASE}/api/index`,
              request.signal,
              undefined,
              20000,
            );
            if (!res.ok || !Array.isArray(res.data)) {
              return jsonResponse(
                { error: "Sefaria library index unavailable" },
                res.status || 502,
              );
            }
            setCached("sefaria:index", res.data, INDEX_TTL_MS);
            return jsonResponse(res.data, 200, "public, max-age=1800");
          }

          if (action === "toc") {
            const title = (url.searchParams.get("title") || "").trim().slice(0, 180);
            if (!title) return jsonResponse({ error: "Missing title" }, 400);

            const cacheKey = `sefaria:toc:${title}`;
            const cached = getCached(cacheKey);
            if (cached) {
              return jsonResponse(cached, 200, "public, max-age=1800");
            }

            const [indexRes, shapeRes] = await Promise.all([
              fetchUpstreamJson(
                `${SEFARIA_BASE}/api/v2/raw/index/${encodeURIComponent(title)}`,
                request.signal,
                undefined,
                14000,
              ).then((r) =>
                r.ok
                  ? r
                  : fetchUpstreamJson(
                      `${SEFARIA_BASE}/api/index/${encodeURIComponent(title)}`,
                      request.signal,
                      undefined,
                      14000,
                    ),
              ),
              fetchUpstreamJson(
                `${SEFARIA_BASE}/api/shape/${encodeURIComponent(title)}`,
                request.signal,
                undefined,
                12000,
              ).catch(() => ({ ok: false, status: 500, data: null })),
            ]);

            if (!indexRes.ok || !indexRes.data) {
              return jsonResponse(
                { error: "Book metadata not found" },
                indexRes.status || 404,
              );
            }

            const payload = {
              index: indexRes.data,
              shape: shapeRes.ok ? shapeRes.data : null,
            };
            setCached(cacheKey, payload, TOC_TTL_MS);
            return jsonResponse(payload, 200, "public, max-age=1800");
          }

          if (action === "text") {
            const ref = (url.searchParams.get("ref") || "").trim().slice(0, 220);
            if (!ref) return jsonResponse({ error: "Missing ref" }, 400);

            const res = await fetchUpstreamJson(
              `${SEFARIA_BASE}/api/texts/${encodeURIComponent(ref)}?context=0&commentary=0&pad=1`,
              request.signal,
              undefined,
              15000,
            );
            if (!res.ok || !res.data) {
              return jsonResponse(
                { error: "Text reference not found" },
                res.status || 404,
              );
            }
            return jsonResponse(res.data, 200, "public, max-age=300");
          }

          if (action === "links") {
            const ref = (url.searchParams.get("ref") || "").trim().slice(0, 220);
            if (!ref) return jsonResponse({ error: "Missing ref" }, 400);

            const res = await fetchUpstreamJson(
              `${SEFARIA_BASE}/api/links/${encodeURIComponent(ref)}?with_text=1`,
              request.signal,
              undefined,
              15000,
            );
            if (!res.ok) {
              return jsonResponse(
                { error: "Links unavailable" },
                res.status || 502,
              );
            }
            return jsonResponse(Array.isArray(res.data) ? res.data : [], 200, "public, max-age=300");
          }

          return jsonResponse({ error: "Unknown action" }, 400);
        } catch {
          if (request.signal?.aborted) {
            return new Response(null, { status: 499 });
          }
          return jsonResponse({ error: "Sefaria upstream request failed" }, 504);
        }
      },

      POST: async ({ request }) => {
        if (request.signal?.aborted) {
          return new Response(null, { status: 499 });
        }

        interface SearchReqBody {
          action?: unknown;
          query?: unknown;
          filters?: unknown;
          size?: unknown;
          start?: unknown;
        }
        interface SearchHitSource {
          ref?: unknown;
          heRef?: unknown;
          categories?: unknown;
          path?: unknown;
          lang?: unknown;
          version?: unknown;
          exact?: unknown;
        }
        interface SearchHitHighlight {
          naive_lemmatizer?: unknown;
          exact?: unknown;
        }
        interface SearchRawHit {
          _id?: unknown;
          _source?: SearchHitSource;
          highlight?: SearchHitHighlight;
        }
        interface SearchWrapperData {
          hits?: {
            hits?: SearchRawHit[];
            total?: number | { value?: number };
          };
        }

        try {
          const body = (await request.json().catch(() => ({}))) as SearchReqBody;
          const action = typeof body.action === "string" ? body.action.trim() : "search";
          if (action !== "search") {
            return jsonResponse({ error: "Unsupported POST action" }, 400);
          }

          const query = typeof body.query === "string" ? body.query.trim().slice(0, 240) : "";
          if (!query) {
            return jsonResponse({ hits: [], total: 0 }, 200);
          }

          const rawFilters = Array.isArray(body.filters)
            ? body.filters.filter((f): f is string => typeof f === "string" && f.trim().length > 0).slice(0, 5)
            : [];
          const size = Math.min(40, Math.max(5, Number(body.size) || 20));
          const start = Math.max(0, Number(body.start) || 0);

          const hasGeorgian = /[\u10A0-\u10FF]/.test(query);
          const candidateQueries = hasGeorgian
            ? await resolveGeorgianSearchQueries(query, request)
            : [query];

          if (candidateQueries.length === 0) {
            return jsonResponse({ hits: [], total: 0, resolvedQueries: [] }, 200);
          }

          const executeWrapperQuery = async (q: string, qSize: number, qStart: number) => {
            const payload: {
              query: string;
              type: string;
              field: string;
              size: number;
              start: number;
              sort_type: string;
              source_proj: boolean;
              filters?: string[];
              filter_fields?: string[];
            } = {
              query: q,
              type: "text",
              field: "naive_lemmatizer",
              size: qSize,
              start: qStart,
              sort_type: "relevance",
              source_proj: true,
            };
            if (rawFilters.length > 0) {
              payload.filters = rawFilters;
              payload.filter_fields = rawFilters.map(() => "path");
            }

            const res = await fetchUpstreamJson(
              `${SEFARIA_BASE}/api/search-wrapper`,
              request.signal,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              },
              15000,
            );

            if (!res.ok || !res.data || typeof res.data !== "object") {
              return { ok: false, status: res.status || 502, hits: [] as Array<{
                ref: string;
                heRef: string;
                categories: string[];
                path: string;
                lang: string;
                versionTitle: string;
                snippet: string;
              }>, total: 0 };
            }

            const dataObj = res.data as SearchWrapperData;
            const hitsWrapper = dataObj.hits ?? {};
            const rawHits = Array.isArray(hitsWrapper.hits) ? hitsWrapper.hits : [];
            const totalRaw = hitsWrapper.total;
            const total =
              typeof totalRaw === "number"
                ? totalRaw
                : typeof totalRaw === "object" && totalRaw !== null && "value" in totalRaw
                  ? Number(totalRaw.value) || rawHits.length
                  : rawHits.length;

            const normalizedHits = rawHits.map((h) => {
              const src = h._source ?? {};
              const hl = h.highlight ?? {};
              const hlArr =
                (Array.isArray(hl.naive_lemmatizer) && hl.naive_lemmatizer) ||
                (Array.isArray(hl.exact) && hl.exact) ||
                [];
              const snippet =
                typeof hlArr[0] === "string"
                  ? hlArr[0]
                  : typeof src.exact === "string"
                    ? src.exact.slice(0, 260)
                    : "";
              return {
                ref: String(src.ref || h._id || ""),
                heRef: String(src.heRef || ""),
                categories: Array.isArray(src.categories) ? src.categories.map(String) : [],
                path: String(src.path || ""),
                lang: String(src.lang || ""),
                versionTitle: String(src.version || ""),
                snippet,
              };
            });

            return { ok: true, status: 200, hits: normalizedHits, total };
          };

          if (!hasGeorgian) {
            const single = await executeWrapperQuery(candidateQueries[0] || query, size, start);
            if (!single.ok) {
              return jsonResponse({ error: "Search unavailable" }, single.status);
            }
            return jsonResponse({ hits: single.hits, total: single.total }, 200);
          }

          const perQuerySize = candidateQueries.length > 1 ? Math.max(8, Math.ceil(size * 0.7)) : size;
          const settled = await Promise.all(
            candidateQueries.map((q) => executeWrapperQuery(q, perQuerySize, start)),
          );
          const successful = settled.filter((r) => r.ok);
          if (successful.length === 0) {
            return jsonResponse({ error: "Search unavailable" }, settled[0]?.status || 502);
          }

          const dedupMap = new Map<string, typeof successful[number]["hits"][number]>();
          let maxTotal = 0;
          for (const res of successful) {
            maxTotal = Math.max(maxTotal, res.total);
            for (const hit of res.hits) {
              if (!hit.ref) continue;
              if (!dedupMap.has(hit.ref)) {
                dedupMap.set(hit.ref, hit);
              }
            }
          }

          const mergedHits = Array.from(dedupMap.values()).slice(0, size);
          return jsonResponse(
            {
              hits: mergedHits,
              total: Math.max(maxTotal, mergedHits.length),
              resolvedQueries: candidateQueries,
            },
            200,
          );
        } catch {
          if (request.signal?.aborted) {
            return new Response(null, { status: 499 });
          }
          return jsonResponse({ error: "Sefaria search request failed" }, 504);
        }
      },
    },
  },
});
