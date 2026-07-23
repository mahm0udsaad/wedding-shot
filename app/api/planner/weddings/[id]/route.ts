import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

type WeddingRouteProps = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: WeddingRouteProps) {
  try {
    const { id } = await params;
    const body = await request.json();
    const updates: Record<string, string | boolean | null> = {};
    const allowedThemes = new Set(["classic", "garden", "midnight"]);

    if (typeof body.isUploadOpen === "boolean") {
      updates.is_upload_open = body.isUploadOpen;
    }

    if (typeof body.coupleNames === "string") {
      const coupleNames = body.coupleNames.trim();
      if (!coupleNames || coupleNames.length > 80) {
        return NextResponse.json(
          { error: "Enter a wedding name between 1 and 80 characters." },
          { status: 400 },
        );
      }
      updates.couple_names = coupleNames;
    }

    if (body.eventDate === null || typeof body.eventDate === "string") {
      if (
        body.eventDate &&
        !/^\d{4}-\d{2}-\d{2}$/.test(body.eventDate)
      ) {
        return NextResponse.json(
          { error: "Enter a valid wedding date." },
          { status: 400 },
        );
      }
      updates.event_date = body.eventDate || null;
    }

    if (typeof body.galleryTheme === "string") {
      if (!allowedThemes.has(body.galleryTheme)) {
        return NextResponse.json({ error: "Invalid gallery theme." }, { status: 400 });
      }
      updates.gallery_theme = body.galleryTheme;
    }

    if (typeof body.cameraTheme === "string") {
      if (!allowedThemes.has(body.cameraTheme)) {
        return NextResponse.json({ error: "Invalid camera theme." }, { status: 400 });
      }
      updates.camera_theme = body.cameraTheme;
    }

    if (!Object.keys(updates).length) {
      return NextResponse.json(
        { error: "No wedding changes were provided." },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdmin();
    const result = await supabase
      .from("weddings")
      .update(updates)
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
      { error: "Could not save the wedding settings." },
      { status: 500 },
    );
  }
}
