import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

type CompleteRouteProps = {
  params: Promise<{ token: string }>;
};

export async function POST(request: Request, { params }: CompleteRouteProps) {
  try {
    const { token } = await params;
    const body = await request.json();
    const photoId = typeof body.photoId === "string" ? body.photoId : "";

    if (!/^[0-9a-f-]{36}$/i.test(photoId)) {
      return NextResponse.json({ error: "Invalid photo." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const photoResult = await supabase
      .from("photos")
      .select("id,storage_path,weddings!inner(public_token)")
      .eq("id", photoId)
      .eq("weddings.public_token", token)
      .eq("status", "pending")
      .maybeSingle();

    if (photoResult.error) throw photoResult.error;
    if (!photoResult.data) {
      return NextResponse.json({ error: "Photo not found." }, { status: 404 });
    }

    const pathParts = photoResult.data.storage_path.split("/");
    const fileName = pathParts.pop();
    const folder = pathParts.join("/");
    if (!fileName) throw new Error("Photo path is invalid.");

    const objectResult = await supabase.storage
      .from("wedding-photos")
      .list(folder, { search: fileName, limit: 1 });

    if (
      objectResult.error ||
      !objectResult.data?.some((object) => object.name === fileName)
    ) {
      return NextResponse.json(
        { error: "The uploaded file could not be verified." },
        { status: 400 },
      );
    }

    const updateResult = await supabase
      .from("photos")
      .update({ status: "uploaded" })
      .eq("id", photoId);
    if (updateResult.error) throw updateResult.error;

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Could not complete wedding photo upload", error);
    return NextResponse.json(
      { error: "Could not finish the upload. Please try again." },
      { status: 500 },
    );
  }
}
