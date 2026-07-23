import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 15 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

type UploadRouteProps = {
  params: Promise<{ token: string }>;
};

function extensionFor(fileName: string, fileType: string) {
  const supplied = fileName.split(".").pop()?.toLowerCase();
  if (supplied && /^[a-z0-9]{2,5}$/.test(supplied)) return supplied;

  const mimeExtension: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/heic": "heic",
    "image/heif": "heif",
  };
  return mimeExtension[fileType] || "jpg";
}

export async function POST(request: Request, { params }: UploadRouteProps) {
  try {
    const { token } = await params;
    const body = await request.json();
    const fileName =
      typeof body.fileName === "string" ? body.fileName.slice(0, 180) : "photo";
    const fileType = typeof body.fileType === "string" ? body.fileType : "";
    const fileSize = Number(body.fileSize);

    if (!ALLOWED_TYPES.has(fileType)) {
      return NextResponse.json(
        { error: "Please use a JPG, PNG, WebP, HEIC, or HEIF image." },
        { status: 400 },
      );
    }

    if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "The photo must be smaller than 15 MB." },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdmin();
    const weddingResult = await supabase
      .from("weddings")
      .select("id,is_upload_open")
      .eq("public_token", token)
      .maybeSingle();

    if (weddingResult.error) throw weddingResult.error;
    if (!weddingResult.data) {
      return NextResponse.json({ error: "Wedding not found." }, { status: 404 });
    }
    if (!weddingResult.data.is_upload_open) {
      return NextResponse.json(
        { error: "Photo submissions are closed." },
        { status: 403 },
      );
    }

    const extension = extensionFor(fileName, fileType);
    const storagePath = `${weddingResult.data.id}/${new Date()
      .toISOString()
      .slice(0, 10)}/${crypto.randomUUID()}.${extension}`;

    const signedResult = await supabase.storage
      .from("wedding-photos")
      .createSignedUploadUrl(storagePath);
    if (signedResult.error) throw signedResult.error;

    const photoResult = await supabase
      .from("photos")
      .insert({
        wedding_id: weddingResult.data.id,
        storage_path: storagePath,
        original_name: fileName,
        mime_type: fileType,
        size_bytes: fileSize,
        status: "pending",
      })
      .select("id")
      .single();

    if (photoResult.error) throw photoResult.error;

    return NextResponse.json({
      photoId: photoResult.data.id,
      path: signedResult.data.path,
      signedToken: signedResult.data.token,
    });
  } catch (error) {
    console.error("Could not prepare wedding photo upload", error);
    return NextResponse.json(
      { error: "Could not prepare the upload. Please try again." },
      { status: 500 },
    );
  }
}
