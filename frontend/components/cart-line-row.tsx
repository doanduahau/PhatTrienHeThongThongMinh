"use client";

import Image from "next/image";
import Link from "next/link";
import type { CartLineView } from "./store";
import { money, resolveImage } from "@/lib/format";
import { CategoryArt } from "./category-art";

function Thumb({
  line,
  className = "size-20",
}: {
  line: CartLineView;
  className?: string;
}) {
  const image = resolveImage(line.imageUrl);
  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-card bg-subtle ${className}`}
    >
      {image ? (
        <Image
          src={image}
          unoptimized={image.startsWith("http:")}
          alt={line.name}
          width={88}
          height={88}
          className="size-full object-cover"
        />
      ) : (
        <CategoryArt slug={line.categorySlug} className="size-9 text-muted" />
      )}
    </div>
  );
}

function Stepper({
  line,
  onStep,
  compact = false,
}: {
  line: CartLineView;
  onStep: (productId: number, delta: number) => void;
  compact?: boolean;
}) {
  const hit = compact ? "size-9" : "size-10 sm:size-11";
  return (
    <div className="inline-flex shrink-0 items-center rounded-btn border border-line">
      <button
        type="button"
        aria-label={`Giảm số lượng ${line.name}`}
        onClick={() => onStep(line.productId, -1)}
        className={`flex ${hit} items-center justify-center hover:bg-subtle`}
      >
        −
      </button>
      <output aria-live="polite" className="w-7 text-center text-sm tabular-nums">
        {line.quantity}
      </output>
      <button
        type="button"
        aria-label={`Tăng số lượng ${line.name}`}
        onClick={() => onStep(line.productId, 1)}
        className={`flex ${hit} items-center justify-center hover:bg-subtle`}
      >
        +
      </button>
    </div>
  );
}

/** Dòng giỏ đầy đủ cho trang /gio-hang. */
export function CartLineRow({
  line,
  onStep,
  onRemove,
}: {
  line: CartLineView;
  onStep: (productId: number, delta: number) => void;
  onRemove: (productId: number) => void;
}) {
  return (
    <article className="grid grid-cols-[72px_1fr] items-start gap-3 border-b border-line py-4 last:border-0 sm:grid-cols-[88px_1fr_auto] sm:items-center sm:gap-4">
      <Thumb line={line} className="size-[72px] sm:size-[88px]" />
      <div className="min-w-0">
        <Link
          href={`/san-pham/${line.productId}`}
          className="line-clamp-2 font-medium hover:text-accent"
        >
          {line.name}
        </Link>
        <p className="mt-0.5 text-sm text-muted">{money(line.price)} mỗi cái</p>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex items-center gap-3 sm:gap-4">
            <Stepper line={line} onStep={onStep} />
            <button
              type="button"
              onClick={() => onRemove(line.productId)}
              className="inline-flex min-h-10 items-center px-1 text-sm text-muted hover:text-danger"
            >
              Xoá
            </button>
          </div>
          <p className="font-semibold tabular-nums sm:hidden">{money(line.lineTotal)}</p>
        </div>
      </div>
      <p className="hidden text-right font-semibold tabular-nums sm:block">
        {money(line.lineTotal)}
      </p>
    </article>
  );
}

/** Dòng giỏ gọn cho drawer. */
export function CartLineCompact({
  line,
  onStep,
  onRemove,
}: {
  line: CartLineView;
  onStep: (productId: number, delta: number) => void;
  onRemove: (productId: number) => void;
}) {
  return (
    <article className="flex items-start gap-3 border-b border-line py-4 last:border-0">
      <Thumb line={line} className="size-16 sm:size-20" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/san-pham/${line.productId}`}
            className="line-clamp-2 text-sm font-medium hover:text-accent"
          >
            {line.name}
          </Link>
          <button
            type="button"
            onClick={() => onRemove(line.productId)}
            className="shrink-0 py-0.5 text-xs text-muted hover:text-danger sm:text-sm"
          >
            Xoá
          </button>
        </div>
        <p className="mt-0.5 text-xs text-muted sm:text-sm">{money(line.price)}</p>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <Stepper line={line} onStep={onStep} compact />
          <p className="text-sm font-semibold tabular-nums">{money(line.lineTotal)}</p>
        </div>
      </div>
    </article>
  );
}
