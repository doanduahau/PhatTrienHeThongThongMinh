import type { ReactNode } from "react";
import { Container } from "./ui";

export function SupportPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <Container className="max-w-5xl py-12 sm:py-16 lg:py-20">
      <header className="mb-10 space-y-4 sm:mb-14">
        <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">{title}</h1>
        <p className="max-w-lg text-sm leading-relaxed text-muted sm:text-base">{intro}</p>
      </header>
      <div className="space-y-10 sm:space-y-12">{children}</div>
    </Container>
  );
}

export function SupportDetails({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group border-b border-line">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-5 text-sm font-medium [&::-webkit-details-marker]:hidden">
        {title}
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-4 shrink-0 text-muted transition-transform group-open:rotate-45"><path d="M10 4v12M4 10h12" /></svg>
      </summary>
      <div className="max-w-2xl space-y-3 pb-6 text-sm leading-relaxed text-muted">{children}</div>
    </details>
  );
}
