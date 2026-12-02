import { createFileRoute } from "@tanstack/react-router";
import { readUserGemini } from "@/server/geminiRouter";
import { readJsonBody, str, type AiCtx } from "@/server/talmudAi";
import { executeShasSearch, fetchShasContextPreview } from "@/server/shasSearch";

export const Route = createFileRoute("/api/talmud/shas-search")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const body = (await readJsonBody(request)) as Record<string, unknown>;
        const action = str(body["action"], 20);

        if (action === "preview") {
          const sefariaRef = str(body["sefariaRef"], 140);
          try {
            const preview = await fetchShasContextPreview(sefariaRef, request.signal);
            return Response.json(preview);
          } catch {
            return Response.json(
              { hebrewParagraphs: [], englishParagraphs: [], referenceHe: sefariaRef, fallback: true },
              { status: 200 },
            );
          }
        }

        const ctx: AiCtx = { user: readUserGemini(request), tier: "balanced" };
        try {
          const response = await executeShasSearch(body, ctx, request.signal);
          return Response.json(response);
        } catch (err) {
          console.error("shas-search route error", err);
          return Response.json(
            {
              items: [],
              totalHits: 0,
              countsBySection: { mishnah: 0, gemara: 0, rashi: 0, tosafot: 0 },
              hasMore: false,
              degradedOffline: true,
            },
            { status: 200 },
          );
        }
      },
    },
  },
});
