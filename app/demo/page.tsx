import GuestCamera from "@/components/guest-camera";

export const metadata = {
  title: "Guest camera demo",
};

export default function DemoPage() {
  return (
    <GuestCamera
      coupleNames="Layla & Omar"
      eventDate="AUGUST 22, 2026"
      token="demo"
      demo
    />
  );
}
