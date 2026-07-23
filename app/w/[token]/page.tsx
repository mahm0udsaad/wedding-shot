import { notFound } from "next/navigation";
import GuestCamera from "@/components/guest-camera";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

type GuestPageProps = {
  params: Promise<{ token: string }>;
};

export default async function GuestPage({ params }: GuestPageProps) {
  const { token } = await params;

  let wedding;
  try {
    const supabase = getSupabaseAdmin();
    const result = await supabase
      .from("weddings")
      .select("couple_names,event_date,is_upload_open,camera_theme")
      .eq("public_token", token)
      .maybeSingle();

    if (result.error) throw result.error;
    wedding = result.data;
  } catch {
    return (
      <main className="guest-message-page">
        <div>
          <p className="eyebrow light">WEDDING DROP</p>
          <h1>This gallery is not ready yet.</h1>
          <p>Please ask the wedding planner to finish the Supabase setup.</p>
        </div>
      </main>
    );
  }

  if (!wedding) notFound();

  const dateLabel = wedding.event_date
    ? new Intl.DateTimeFormat("en", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
        .format(new Date(`${wedding.event_date}T12:00:00`))
        .toUpperCase()
    : undefined;

  return (
    <GuestCamera
      coupleNames={wedding.couple_names}
      eventDate={dateLabel}
      token={token}
      uploadOpen={wedding.is_upload_open}
      theme={wedding.camera_theme}
    />
  );
}
