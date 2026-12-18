import { NextResponse } from "next/server";
import { BROWSER_USER_AGENT } from "@/constants/media";
import { isSafeRemoteUrl, sanitizeFilename } from "@/lib/media/url";
import { mediaDownloadQuerySchema } from "@/schemas/media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function inferExtensionFromContentType(contentType: string): string {
  const normalized = contentType.toLowerCase();
  if (normalized.includes("video/webm")) return "webm";
  if (normalized.includes("video/quicktime")) return "mov";
  if (normalized.includes("video/mp4")) return "mp4";
  if (normalized.includes("audio/mpeg")) return "mp3";
  if (normalized.includes("audio/mp4")) return "m4a";
  if (normalized.includes("audio/webm")) return "webm";
  if (normalized.includes("image/png")) return "png";
  if (normalized.includes("image/webp")) return "webp";
  if (normalized.includes("image/gif")) return "gif";
  if (normalized.includes("image/avif")) return "avif";
  if (normalized.includes("image/jpeg")) return "jpg";
  return "bin";
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = mediaDownloadQuerySchema.safeParse({
    url: searchParams.get("url") ?? "",
    filename: searchParams.get("filename") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid download request." },
      { status: 400 },
    );
  }

  const targetUrl = parsed.data.url;
  if (!isSafeRemoteUrl(targetUrl)) {
    return NextResponse.json({ error: "Blocked unsafe or private URL." }, { status: 400 });
  }

  try {
    const upstream = await fetch(targetUrl, {
      headers: {
        "user-agent": BROWSER_USER_AGENT,
        accept: "*/*",
      },
      redirect: "follow",
    });

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        { error: `Upstream server returned ${upstream.status}. The media link may have expired.` },
        { status: 502 },
      );
    }

    const contentType = upstream.headers.get("content-type") ?? "application/octet-stream";
    const fallbackExt = inferExtensionFromContentType(contentType);
    const filename = sanitizeFilename(parsed.data.filename ?? "media-download", fallbackExt);

    const headers = new Headers();
    headers.set("content-type", contentType);
    headers.set("content-disposition", `attachment; filename="${filename}"`);
    headers.set("cache-control", "no-store");
    const contentLength = upstream.headers.get("content-length");
    if (contentLength) {
      headers.set("content-length", contentLength);
    }

    return new NextResponse(upstream.body, {
      status: 200,
      headers,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to download the remote media stream. Please try again." },
      { status: 502 },
    );
  }
}
