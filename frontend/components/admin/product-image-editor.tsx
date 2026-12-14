"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { resolveImage } from "@/lib/format";
import { Button } from "@/components/ui";
import { ErrorNote, Modal, Note, Select, errorMessage } from "./ui";

const WIDTH = 600;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
type Point = { x: number; y: number };

export function ProductImageEditor({
  src,
  onClose,
  onApply,
  inline = false,
}: {
  src: string;
  onClose?: () => void;
  onApply: (url: string) => void;
  inline?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<(Point & { offset: Point }) | null>(null);
  const [localUrl, setLocalUrl] = useState<string | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [ratio, setRatio] = useState("1");
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(resolveImage(src)));
  const [saving, setSaving] = useState(false);
  const source = localUrl ?? resolveImage(src);

  useEffect(() => () => { if (localUrl) URL.revokeObjectURL(localUrl); }, [localUrl]);

  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    const next = new window.Image();
    next.crossOrigin = "anonymous";
    next.onload = () => {
      if (cancelled) return;
      setImage(next);
      setLoading(false);
      setError(null);
    };
    let retried = false;
    next.onerror = () => {
      if (cancelled) return;
      // The existing Next image endpoint makes remote images without CORS editable.
      if (!localUrl && !retried) {
        retried = true;
        next.src = `/_next/image?${new URLSearchParams({ url: source, w: "1920", q: "75" })}`;
        return;
      }
      setLoading(false);
      setError("Không mở được ảnh này. Bạn có thể chọn ảnh từ máy để chỉnh sửa.");
    };
    next.src = source;
    return () => { cancelled = true; };
  }, [source, localUrl]);

  const rotated = rotation % 180 !== 0;
  const imageWidth = image ? (rotated ? image.naturalHeight : image.naturalWidth) : WIDTH;
  const imageHeight = image ? (rotated ? image.naturalWidth : image.naturalHeight) : WIDTH;
  const aspect = ratio === "original" ? imageWidth / imageHeight : Number(ratio);
  const height = Math.round(WIDTH / aspect);
  const scale = Math.max(WIDTH / imageWidth, height / imageHeight) * zoom;
  const maxX = Math.max(0, (imageWidth * scale - WIDTH) / 2);
  const maxY = Math.max(0, (imageHeight * scale - height) / 2);
  const position = { x: Math.max(-maxX, Math.min(maxX, offset.x)), y: Math.max(-maxY, Math.min(maxY, offset.y)) };

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !image) return;
    ctx.clearRect(0, 0, WIDTH, height);
    ctx.save();
    ctx.translate(WIDTH / 2 + position.x, height / 2 + position.y);
    ctx.rotate(rotation * Math.PI / 180);
    ctx.drawImage(image, -image.naturalWidth * scale / 2, -image.naturalHeight * scale / 2, image.naturalWidth * scale, image.naturalHeight * scale);
    ctx.restore();
  }, [image, height, position.x, position.y, rotation, scale]);

  const reset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    setRatio("1");
  };

  const apply = async () => {
    if (!image || saving) return;
    setSaving(true);
    setError(null);
    try {
      const output = document.createElement("canvas");
      // Keep the original resolution up to 1600px, without enlarging small crops.
      output.width = Math.max(1, Math.min(1600, Math.round(WIDTH / scale)));
      output.height = Math.max(1, Math.round(output.width / aspect));
      const ctx = output.getContext("2d");
      if (!ctx) throw new Error("Trình duyệt không hỗ trợ chỉnh ảnh.");
      const factor = output.width / WIDTH;
      ctx.translate(output.width / 2 + position.x * factor, output.height / 2 + position.y * factor);
      ctx.rotate(rotation * Math.PI / 180);
      ctx.drawImage(image, -image.naturalWidth * scale * factor / 2, -image.naturalHeight * scale * factor / 2, image.naturalWidth * scale * factor, image.naturalHeight * scale * factor);
      const blob = await new Promise<Blob>((resolve, reject) => {
        output.toBlob((value) => value ? resolve(value) : reject(new Error("Không xuất được ảnh.")), "image/webp", 0.92);
      });
      if (blob.size > MAX_FILE_SIZE) throw new Error("Ảnh sau khi cắt quá lớn. Hãy thu nhỏ vùng ảnh.");
      const result = await api.admin.uploadProductImage(blob);
      onApply(result.url);
    } catch (err) {
      setError(errorMessage(err, "Không lưu được ảnh. Vui lòng thử lại."));
    } finally {
      setSaving(false);
    }
  };

  const content = (
      <div className="space-y-4">
        <div className="mx-auto w-fit max-w-full overflow-hidden rounded-card border border-line bg-subtle">
          {image && !loading ? (
            <div className="relative">
              <canvas
                ref={canvas}
                width={WIDTH}
                height={height}
                role="img"
                aria-label="Vùng cắt ảnh. Kéo để di chuyển hoặc dùng các phím mũi tên."
                tabIndex={0}
                className="block h-auto max-h-[40dvh] w-auto max-w-full touch-none cursor-move focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                onPointerDown={(event) => {
                  if (saving) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  drag.current = { x: event.clientX, y: event.clientY, offset: position };
                }}
                onPointerMove={(event) => {
                  if (!drag.current) return;
                  const factor = WIDTH / event.currentTarget.getBoundingClientRect().width;
                  setOffset({
                    x: Math.max(-maxX, Math.min(maxX, drag.current.offset.x + (event.clientX - drag.current.x) * factor)),
                    y: Math.max(-maxY, Math.min(maxY, drag.current.offset.y + (event.clientY - drag.current.y) * factor)),
                  });
                }}
                onPointerUp={() => { drag.current = null; }}
                onPointerCancel={() => { drag.current = null; }}
                onLostPointerCapture={() => { drag.current = null; }}
                onKeyDown={(event) => {
                  const directions: Record<string, Point> = { ArrowLeft: { x: -10, y: 0 }, ArrowRight: { x: 10, y: 0 }, ArrowUp: { x: 0, y: -10 }, ArrowDown: { x: 0, y: 10 } };
                  const delta = directions[event.key];
                  if (!delta || saving) return;
                  event.preventDefault();
                  setOffset({ x: Math.max(-maxX, Math.min(maxX, position.x + delta.x)), y: Math.max(-maxY, Math.min(maxY, position.y + delta.y)) });
                }}
              />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }, (_, i) => <span key={i} className="border border-bg/40" />)}
              </div>
            </div>
          ) : <p className="px-4 py-16 text-center text-sm text-muted" role="status">{loading ? "Đang mở ảnh…" : "Chọn một ảnh để bắt đầu."}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-2 text-sm font-medium">
            <span>Tỷ lệ khung</span>
            <Select value={ratio} disabled={saving} onChange={(event) => { setRatio(event.target.value); setOffset({ x: 0, y: 0 }); }}>
              <option value="1">Vuông (1:1)</option>
              <option value={4 / 3}>Ngang (4:3)</option>
              <option value={3 / 4}>Dọc (3:4)</option>
              <option value="original">Tỷ lệ ảnh gốc</option>
            </Select>
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium">
            <span>Phóng to · {zoom.toFixed(1)}×</span>
            <input type="range" min="1" max="4" step="0.05" value={zoom} disabled={saving || !image} onChange={(event) => { setZoom(Number(event.target.value)); setOffset({ x: 0, y: 0 }); }} className="h-6 w-full cursor-pointer accent-accent" />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" disabled={saving || !image} onClick={() => { setRotation((value) => (value + 90) % 360); setOffset({ x: 0, y: 0 }); }}>Xoay 90°</Button>
          <Button type="button" variant="ghost" size="sm" disabled={saving || !image} onClick={reset}>Đặt lại</Button>
          <label className={`inline-flex min-h-9 items-center rounded-btn border border-line px-3 text-sm font-medium hover:bg-subtle ${saving ? "pointer-events-none opacity-50" : "cursor-pointer"}`}>
            Chọn ảnh khác
            <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={saving} onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              if (!new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]).has(file.type)) { setError("Chọn ảnh JPG, PNG, WebP hoặc GIF."); return; }
              if (file.size > MAX_FILE_SIZE) { setError("Chọn ảnh tối đa 5 MB."); return; }
              setImage(null);
              setLoading(true);
              setError(null);
              reset();
              setLocalUrl(URL.createObjectURL(file));
            }} />
          </label>
        </div>
        <ErrorNote message={error} />
        {!inline ? (
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            {onClose ? (
              <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={onClose}>Huỷ</Button>
            ) : null}
            <Button type="button" size="sm" disabled={!image || loading || saving} onClick={() => void apply()}>{saving ? "Đang lưu ảnh…" : "Áp dụng ảnh"}</Button>
          </div>
        ) : null}
      </div>
  );

  if (inline) return content;

  return (
    <Modal title="Cắt và chỉnh ảnh sản phẩm" onClose={() => { if (!saving && onClose) onClose(); }} className="max-w-2xl">
      {content}
    </Modal>
  );
}
