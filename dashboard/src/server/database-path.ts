import { isAbsolute, resolve } from "node:path";

const customPath = process.env.CONTENT_STUDIO_DB;
if (customPath && !isAbsolute(customPath)) throw new Error("CONTENT_STUDIO_DB must be an absolute path.");
export const databasePath = customPath || resolve("content-studio.sqlite");
export const databaseUrl = "file:" + databasePath.replaceAll("\\", "/");
