import type { Metadata } from "next";
import PasswordRecoveryForm from "./password-recovery-form";

export const metadata: Metadata = { title: "Quên mật khẩu", referrer: "no-referrer" };

export default async function PasswordRecoveryPage({ searchParams }: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  return <PasswordRecoveryForm token={typeof token === "string" ? token : ""} />;
}
