import { NextResponse } from "next/server";
import { resolveMediaInfo } from "@/lib/media/extractors";
import { detectMediaPlatform } from "@/lib/media/url";
import { mediaInfoRequestSchema } from "@/schemas/media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = mediaInfoRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Please provide a valid URL.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const platform = detectMediaPlatform(parsed.data.url) ?? undefined;

  try {
    const info = await resolveMediaInfo(parsed.data.url);
    return NextResponse.json(info, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Could not fetch media details for that link.";
    return NextResponse.json({ error: message, platform }, { status: 422 });
  }
}
