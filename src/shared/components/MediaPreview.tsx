import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Maximize2, Minus, Plus, RotateCcw, X } from "lucide-react";
import { useTranslation } from "../../i18n/useAppTranslation";

// Lightbox xem ảnh/video dùng chung. Cố tình KHÔNG dùng antd Modal: viewer cần phủ kín
// màn hình, nền tối và tự xử lý kéo/zoom — bọc trong Modal thì bị giới hạn theo `width`
// và chồng z-index với các modal chi tiết đang mở (địa điểm/hoạt động) rất khó kiểm soát.

export interface MediaItem {
  src: string;
  /** Bỏ trống = tự đoán theo đuôi file (xem `mediaType`). */
  type?: "image" | "video";
  alt?: string;
}

/** Truyền thẳng mảng url (vd `location.images`) hoặc mảng `MediaItem` khi cần alt/type. */
export type MediaSource = string | MediaItem;

const VIDEO_EXTENSION = /\.(mp4|webm|ogg|ogv|mov|m4v)(\?|#|$)/i;

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 6;
const ZOOM_STEP = 0.25;

export function toMediaItems(sources: MediaSource[]): MediaItem[] {
  return sources.map((source) => (typeof source === "string" ? { src: source } : source));
}

export function mediaType(item: MediaItem): "image" | "video" {
  return item.type ?? (VIDEO_EXTENSION.test(item.src) ? "video" : "image");
}

function clampZoom(value: number): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Number(value.toFixed(2))));
}

export interface MediaViewerProps {
  open: boolean;
  sources: MediaSource[];
  /** Mở tại đúng tấm vừa bấm; đổi giá trị khi đang mở sẽ nhảy sang tấm đó. */
  initialIndex?: number;
  onClose: () => void;
}

export function MediaViewer({ open, sources, initialIndex = 0, onClose }: MediaViewerProps) {
  const { t } = useTranslation("common");
  const items = useMemo(() => toMediaItems(sources), [sources]);
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);
  // Gốc của cú kéo (toạ độ chuột + offset lúc bắt đầu) — pan khi đang phóng to.
  const panRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const count = items.length;
  const current = items[Math.min(index, count - 1)];

  const step = useCallback((delta: number) => {
    setIndex((prev) => {
      const next = prev + delta;
      return next < 0 ? count - 1 : next >= count ? 0 : next;
    });
  }, [count]);

  const zoomBy = useCallback((delta: number) => {
    setZoom((prev) => {
      const next = clampZoom(prev + delta);
      if (next <= 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  }, []);

  function resetZoom() {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }

  // Mỗi lần mở lại (hoặc đổi tấm) thì về đúng tấm được bấm, zoom về 100%.
  useEffect(() => {
    if (open) setIndex(initialIndex);
  }, [open, initialIndex]);

  useEffect(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, [index, open]);

  // Khoá cuộn nền khi viewer đang mở (viewer phủ kín màn hình).
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Bắt ở pha CAPTURE + chặn lan truyền: viewer hay mở đè lên antd Modal (chi tiết địa
  // điểm/hoạt động), để bubble bình thường thì 1 phím Esc đóng luôn cả modal bên dưới.
  useEffect(() => {
    if (!open) return;
    function handleKey(event: KeyboardEvent) {
      const handled = ["Escape", "ArrowRight", "ArrowLeft", "+", "=", "-", "_", "0"].includes(event.key);
      if (!handled) return;
      event.stopPropagation();

      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowRight") step(1);
      else if (event.key === "ArrowLeft") step(-1);
      else if (event.key === "+" || event.key === "=") zoomBy(ZOOM_STEP);
      else if (event.key === "-" || event.key === "_") zoomBy(-ZOOM_STEP);
      else if (event.key === "0") resetZoom();
    }
    window.addEventListener("keydown", handleKey, true);
    return () => window.removeEventListener("keydown", handleKey, true);
  }, [open, onClose, step, zoomBy]);

  if (!open || !current) return null;

  const kind = mediaType(current);

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (zoom <= 1) return;
    panRef.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y };
    setPanning(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const origin = panRef.current;
    if (!origin) return;
    setOffset({ x: origin.ox + (event.clientX - origin.x), y: origin.oy + (event.clientY - origin.y) });
  }

  function handlePointerUp() {
    panRef.current = null;
    setPanning(false);
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[2000] flex flex-col bg-black/92 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* -------------------------------------------------------- thanh công cụ */}
      <div
        className="safe-top flex items-center justify-between gap-3 px-3 py-3 sm:px-5"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="min-w-0 truncate text-sm font-medium text-white/70">
          {current.alt ?? (count > 1 ? t("common:media.counter", { current: index + 1, total: count }) : "")}
        </span>

        <div className="flex shrink-0 items-center gap-1">
          <ViewerButton icon={Minus} label={t("common:media.zoomOut")} onClick={() => zoomBy(-ZOOM_STEP)} disabled={zoom <= ZOOM_MIN} />
          <button
            type="button"
            onClick={resetZoom}
            className="min-w-[54px] rounded-lg px-2 py-1.5 font-mono text-xs text-white/80 transition hover:bg-white/10 tnum"
            title={t("common:media.reset")}
          >
            {Math.round(zoom * 100)}%
          </button>
          <ViewerButton icon={Plus} label={t("common:media.zoomIn")} onClick={() => zoomBy(ZOOM_STEP)} disabled={zoom >= ZOOM_MAX} />
          <ViewerButton icon={RotateCcw} label={t("common:media.reset")} onClick={resetZoom} />
          <ViewerButton icon={X} label={t("common:media.close")} onClick={onClose} />
        </div>
      </div>

      {/* ------------------------------------------------------------ nội dung */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        {count > 1 && (
          <ViewerNav side="left" label={t("common:media.previous")} onClick={() => step(-1)} />
        )}

        <div
          className="flex h-full w-full items-center justify-center p-3 sm:p-8"
          onClick={(event) => event.stopPropagation()}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={() => (zoom > 1 ? resetZoom() : setZoom(2))}
          style={{ cursor: zoom > 1 ? (panning ? "grabbing" : "grab") : "default", touchAction: "none" }}
        >
          <div
            className={`max-h-full max-w-full ${panning ? "" : "transition-transform duration-150"}`}
            style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}
          >
            {kind === "video" ? (
              <video
                src={current.src}
                controls
                autoPlay
                playsInline
                className="max-h-[76vh] max-w-full rounded-xl bg-black shadow-pop"
              />
            ) : (
              <img
                src={current.src}
                alt={current.alt ?? ""}
                draggable={false}
                className="max-h-[76vh] max-w-full select-none rounded-xl object-contain shadow-pop"
              />
            )}
          </div>
        </div>

        {count > 1 && <ViewerNav side="right" label={t("common:media.next")} onClick={() => step(1)} />}
      </div>

      {/* ------------------------------------------------------------ thumbnail */}
      {count > 1 && (
        <div
          className="safe-bottom no-scrollbar flex shrink-0 items-center justify-start gap-2 overflow-x-auto px-3 py-3 sm:justify-center sm:px-5"
          onClick={(event) => event.stopPropagation()}
        >
          {items.map((item, i) => (
            <button
              key={`${item.src}-${i}`}
              type="button"
              onClick={() => setIndex(i)}
              className={`h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                i === index ? "border-white" : "border-white/16 opacity-60 hover:opacity-100"
              }`}
              aria-label={t("common:media.counter", { current: i + 1, total: count })}
            >
              <Thumb item={item} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body
  );
}

function ViewerButton({
  icon: Icon,
  label,
  onClick,
  disabled,
}: {
  icon: typeof X;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="flex h-9 w-9 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent"
    >
      <Icon className="h-4.5 w-4.5" strokeWidth={2} />
    </button>
  );
}

function ViewerNav({ side, label, onClick }: { side: "left" | "right"; label: string; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className={`absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 ${
        side === "left" ? "left-2 sm:left-4" : "right-2 sm:right-4"
      }`}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}

function Thumb({ item, className }: { item: MediaItem; className: string }) {
  return mediaType(item) === "video" ? (
    <video src={item.src} muted playsInline preload="metadata" className={className} />
  ) : (
    <img src={item.src} alt={item.alt ?? ""} className={className} />
  );
}

export interface MediaPreviewProps {
  /** Cả bộ media của khối này — viewer cho chuyển qua lại giữa chúng. */
  sources: MediaSource[];
  /** Tấm sẽ mở đầu tiên khi bấm (mặc định tấm đầu). */
  index?: number;
  className?: string;
  /** Markup ảnh/video đã style sẵn; bỏ trống thì tự render thumbnail của `sources[index]`. */
  children?: ReactNode;
  /** Chỉ dùng khi không truyền `children`. */
  thumbClassName?: string;
  title?: string;
}

/**
 * Bọc 1 ảnh/video sẵn có để bấm vào là mở `MediaViewer`. Luôn `stopPropagation` vì
 * thumbnail hay nằm trong thẻ/hàng đã có onClick riêng (mở modal chi tiết) — không chặn
 * thì bấm xem ảnh sẽ kéo theo cả hành vi của thẻ cha.
 */
export default function MediaPreview({
  sources,
  index = 0,
  className = "",
  children,
  thumbClassName = "h-full w-full object-cover",
  title,
}: MediaPreviewProps) {
  const { t } = useTranslation("common");
  const [open, setOpen] = useState(false);
  const items = useMemo(() => toMediaItems(sources), [sources]);
  const item = items[index];

  if (!item) return null;

  function handleClick(event: ReactMouseEvent) {
    event.stopPropagation();
    event.preventDefault();
    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title={title ?? t("common:media.open")}
        aria-label={title ?? t("common:media.open")}
        className={`group relative block overflow-hidden ${className}`}
      >
        {children ?? <Thumb item={item} className={thumbClassName} />}
        <span className="hover-reveal pointer-events-none absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-md bg-black/45 text-white transition group-hover:bg-black/65">
          <Maximize2 className="h-3 w-3" />
        </span>
      </button>

      <MediaViewer open={open} sources={items} initialIndex={index} onClose={() => setOpen(false)} />
    </>
  );
}
