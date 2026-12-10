import type { NextRequest } from "next/server";
import { analyze } from "@/lib/music/analyze";
import type { AnalysisResponse } from "@/lib/music/types";

const STATUS: Record<Extract<AnalysisResponse, { ok: false }>["code"], number> = {
  EMPTY_INPUT: 400,
  UNSUPPORTED: 400,
  NOT_FOUND: 404,
  UPSTREAM: 502,
};

/** GET /api/analyze?q=<nome da música ou link> */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q") ?? "";
  const result = await analyze(query);
  return Response.json(result, { status: result.ok ? 200 : STATUS[result.code] });
}
