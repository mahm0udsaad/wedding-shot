import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

type WeddingRouteProps = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: WeddingRouteProps) {
  try {
    const { id } = await params;
    const body = await request.json();
    if (typeof body.isUploadOpen !== "boolean") {
      return NextResponse.json(
        { error: "Upload status is required." },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdmin();
    const result = await supabase
      .from("weddings")
      .update({ is_upload_open: body.isUploadOpen })
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (result.error) throw result.error;
    if (!result.data) {
      return NextResponse.json({ error: "Wedding not found." }, { status: 404 });
    }

    return NextResponse.json({ wedding: result.data });
  } catch (error) {
    console.error("Could not change public wedding settings", error);
    return NextResponse.json(
      { error: "Could not change upload status." },
      { status: 500 },
    );
  }
}
