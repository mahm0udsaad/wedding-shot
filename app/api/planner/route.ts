import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const weddingResult = await supabase
      .from("weddings")
      .select("*")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (weddingResult.error) throw weddingResult.error;
    if (!weddingResult.data) {
      return NextResponse.json({ wedding: null, photos: [] });
    }

    const photosResult = await supabase
      .from("photos")
      .select("*")
      .eq("wedding_id", weddingResult.data.id)
      .eq("status", "uploaded")
      .order("created_at", { ascending: false });
    if (photosResult.error) throw photosResult.error;

    const rows = photosResult.data || [];
    const signedResult = rows.length
      ? await supabase.storage
          .from("wedding-photos")
          .createSignedUrls(
            rows.map((photo) => photo.storage_path),
            60 * 60,
          )
      : { data: [], error: null };
    if (signedResult.error) throw signedResult.error;

    const signedByPath = new Map(
      (signedResult.data || []).map((item) => [item.path, item.signedUrl]),
    );
    const photos = rows
      .map((photo) => ({
        ...photo,
        signedUrl: signedByPath.get(photo.storage_path) || "",
      }))
      .filter((photo) => photo.signedUrl);

    return NextResponse.json({ wedding: weddingResult.data, photos });
  } catch (error) {
    console.error("Could not load public planner gallery", error);
    return NextResponse.json(
      { error: "The Supabase gallery is not ready yet." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const coupleNames =
      typeof body.coupleNames === "string" ? body.coupleNames.trim() : "";
    const eventDate =
      typeof body.eventDate === "string" && body.eventDate
        ? body.eventDate
        : null;

    if (!coupleNames || coupleNames.length > 80) {
      return NextResponse.json(
        { error: "Enter the couple's names." },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdmin();
    const existingResult = await supabase
      .from("weddings")
      .select("id")
      .limit(1)
      .maybeSingle();
    if (existingResult.error) throw existingResult.error;
    if (existingResult.data) {
      return NextResponse.json(
        { error: "This app already has a wedding." },
        { status: 409 },
      );
    }

    const result = await supabase
      .from("weddings")
      .insert({
        couple_names: coupleNames,
        event_date: eventDate,
      })
      .select("*")
      .single();
    if (result.error) throw result.error;

    return NextResponse.json({ wedding: result.data }, { status: 201 });
  } catch (error) {
    console.error("Could not create public wedding gallery", error);
    return NextResponse.json(
      { error: "Could not create the wedding." },
      { status: 500 },
    );
  }
}
