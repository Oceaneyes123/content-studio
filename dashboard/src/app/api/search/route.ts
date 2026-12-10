import { searchRecords } from "@/server/search";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  return Response.json(await searchRecords(query, 3), { headers: { "Cache-Control": "private, no-store" } });
}
