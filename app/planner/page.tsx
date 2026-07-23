import type { Metadata } from "next";
import PlannerDashboard from "@/components/planner-dashboard";

export const metadata: Metadata = {
  title: "Planner gallery",
};

export default function PlannerPage() {
  return <PlannerDashboard />;
}
