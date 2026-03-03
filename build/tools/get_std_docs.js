import { z } from "zod";
import { withTimeout } from "../utils.js";
import { getStdDocsInputSchema, StdDocsInfoSchema } from "../types.js";
import { logger } from "../logger.js";
export function registerGetStdDocsTool(server, apiHost) {
    server.registerTool("get_std_docs", {
        title: "Get Standard Documents",
        description: `Get standard documents from the search results.`,
        inputSchema: getStdDocsInputSchema,
    }, async ({ listId }) => {
        logger.info(`Getting standard documents from ${apiHost} with listId: ${listId}`);
        const baseUrl = `https://${apiHost}/api/v1/document/std-docs`;
        const usp = new URLSearchParams();
        for (const id of listId)
            usp.append("list_ids", String(id));
        usp.append("page", "1");
        usp.append("page_size", String(listId.length));
        const res = await withTimeout(fetch(`${baseUrl}?${usp.toString()}`), 30_000);
        if (!res.ok) {
            const text = await res.text();
            logger.error(`HTTP error occurred: ${res.status} - ${text}`);
            return { content: [{ type: "text", text: `HTTP error occurred: ${res.status} - ${text}` }] };
        }
        const docs = await res.json();
        logger.info(`Standard documents: ${JSON.stringify(docs)}`);
        const parsed = z.array(StdDocsInfoSchema).safeParse(docs);
        const joined = parsed.success
            ? parsed.data.map((d) => d.markdown).join("\n")
            : Array.isArray(docs)
                ? docs.map((d) => d?.markdown ?? "").join("\n")
                : String(docs);
        logger.info(`Standard documents joined: ${joined}`);
        return { content: [{ type: "text", text: joined }] };
    });
}
