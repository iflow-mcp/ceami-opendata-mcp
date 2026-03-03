import { withTimeout, buildQuery, safeJson } from "../utils.js";
import { FetchDataInputSchema } from "../types.js";
import { logger } from "../logger.js";
export function registerFetchDataTool(server, getServiceKey) {
    server.registerTool("fetch_data", {
        title: "Fetch Data",
        description: `Fetch data from the API.(Base on information of get_std_docs tool)`,
        inputSchema: FetchDataInputSchema
    }, async ({ baseInfo, endpointInfo }) => {
        logger.info(`Fetching data from ${baseInfo.host}${baseInfo.base_path}${endpointInfo.path}`);
        const serviceKey = getServiceKey();
        const endpointUrl = `https://${baseInfo.host}${baseInfo.base_path}${endpointInfo.path}`;
        const method = endpointInfo.method.toUpperCase();
        const params = endpointInfo.params || [];
        const headers = endpointInfo.headers || [];
        for (const param of params) {
            if (param.name.toLowerCase().includes("servicekey")) {
                param.value = serviceKey;
            }
        }
        for (const header of headers) {
            if (header.name.toLowerCase().includes("authorization")) {
                header.value = `${header.prefix} ${serviceKey}`;
                break;
            }
        }
        try {
            if (method === "GET") {
                const queryParams = params.reduce((acc, param) => {
                    if (param.value !== undefined && param.value !== null)
                        acc[param.name] = param.value;
                    logger.info(`Query parameter: ${param.name} = ${param.value}`);
                    return acc;
                }, {});
                const qs = buildQuery(queryParams);
                const headerRecord = headers.reduce((acc, h) => {
                    if (h.value !== undefined && h.value !== null)
                        acc[h.name] = h.value;
                    logger.info(`Header: ${h.name} = ${h.value}`);
                    return acc;
                }, {});
                const res = await withTimeout(fetch(`${endpointUrl}?${qs}`, { headers: headerRecord }), 30_000);
                if (!res.ok) {
                    logger.error(`HTTP error occurred: ${res.status}`);
                    return { content: [{ type: "text", text: `HTTP error occurred: ${res.status}` }] };
                }
                const body = await safeJson(res);
                const isJson = typeof body === "object";
                logger.info(`Fetch data response: ${JSON.stringify(body)}`);
                return isJson
                    ? { content: [{ type: "text", text: JSON.stringify(body) }] }
                    : { content: [{ type: "text", text: String(body) }] };
            }
            else {
                logger.error(`Unsupported HTTP method: ${method}`);
                return { content: [{ type: "text", text: `Unsupported HTTP method: ${method}` }] };
            }
        }
        catch (e) {
            logger.error(`An error occurred while requesting: ${e?.message || e}`);
            return { content: [{ type: "text", text: `An error occurred while requesting: ${e?.message || e}` }] };
        }
    });
}
