import { NextRequest, NextResponse } from "next/server";
import { convertDsl } from "@breakdance-ai/private-engine";
import type { ConvertDslRequest } from "@breakdance-ai/shared";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as ConvertDslRequest;
  const result = convertDsl({
    stylingMode: body.stylingMode || "local_styles",
    dsl: body.dsl || "",
    existingGlobalSettingsJson: body.existingGlobalSettingsJson
  });

  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
