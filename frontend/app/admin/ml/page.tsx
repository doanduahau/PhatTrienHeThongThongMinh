import type { Metadata } from "next";
import MlClient from "./ml-client";

export const metadata: Metadata = { title: "Tự động học" };
export const instant = false;

export default function AdminMlPage() {
  return <MlClient />;
}
