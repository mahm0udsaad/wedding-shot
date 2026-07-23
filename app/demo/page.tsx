import GuestCamera from "@/components/guest-camera";
import type { WeddingTheme } from "@/lib/types";

export const metadata = {
  title: "Guest camera demo",
};

type DemoPageProps = {
  searchParams: Promise<{ theme?: string }>;
};

export default async function DemoPage({ searchParams }: DemoPageProps) {
  const { theme: requestedTheme } = await searchParams;
  const theme: WeddingTheme = ["classic", "garden", "midnight"].includes(
    requestedTheme || "",
  )
    ? (requestedTheme as WeddingTheme)
    : "midnight";

  return (
    <GuestCamera
      coupleNames="Layla & Omar"
      eventDate="AUGUST 22, 2026"
      token="demo"
      demo
      theme={theme}
    />
  );
}
