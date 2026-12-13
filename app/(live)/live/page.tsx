import type { Metadata } from "next";
import { LiveStage } from "@/components/live";

export const metadata: Metadata = { title: "Modo Atril — Cancionero" };

export default function LivePage() {
  return <LiveStage />;
}
