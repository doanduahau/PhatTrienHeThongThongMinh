import type { Metadata } from "next";
import { MlCurationSection } from "../ml-curation";

export const metadata: Metadata = { title: "Dạy gợi ý" };
export const instant = false;

export default function AdminMlCurationPage() {
  return <MlCurationSection />;
}
