import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

type PhotoRouteProps = {
  params: Promise<{ id: string }>;
};

export async function DELETE(_: Request, { params }: PhotoRouteProps) {
  try {
    const { id } = await params;
    const supabase = getSupabaseAdmin();
    const photoResult = await supabase
      .from("photos")
      .select("id,storage_path")
      .eq("id", id)
      .maybeSingle();

    if (photoResult.error) throw photoResult.error;
    if (!photoResult.data) {
      return NextResponse.json({ error: "Photo not found." }, { status: 404 });
    }

    const storageResult = await supabase.storage
      .from("wedding-photos")
      .remove([photoResult.data.storage_path]);
    if (storageResult.error) throw storageResult.error;

    const deleteResult = await supabase.from("photos").delete().eq("id", id);
    if (deleteResult.error) throw deleteResult.error;

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Could not delete public gallery photo", error);
    return NextResponse.json(
      { error: "Could not delete the photo." },
      { status: 500 },
    );
  }
}
