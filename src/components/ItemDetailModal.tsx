import {
  CalendarClock,
  ChevronRight,
  Clock,
  Copy,
  Map as MapIcon,
  MapPin,
  Pencil,
  Route as RouteIcon,
  Wallet,
} from "lucide-react";
import { useTranslation } from "../i18n/useAppTranslation";
import Modal from "../shared/components/Modal";
import Button from "../shared/components/Button";
import Badge from "../shared/components/Badge";
import MediaPreview from "../shared/components/MediaPreview";
import { formatDateTimeRange, formatDuration, formatPrice } from "../shared/utils/format";
import { itemDurationMinutes, itemRange } from "../shared/utils/schedule";
import type { Item, ItemLocation } from "../shared/types/models";

export interface ItemDetailModalProps {
  open: boolean;
  item: Item | null;
  unitName?: string | null;
  /** Kế hoạch chứa chặng của hoạt động — hiện thêm 1 badge khi biết. */
  planName?: string | null;
  onClose: () => void;
  /** Không truyền = ẩn nút "Sửa" (mở từ màn chỉ-xem, vd Tổng quan kế hoạch). */
  onEdit?: (item: Item) => void;
  onClone?: (item: Item) => void;
  /** Truyền vào thì mỗi địa điểm trong danh sách bấm được để mở modal chi tiết địa điểm. */
  onOpenLocation?: (location: ItemLocation) => void;
}

export default function ItemDetailModal({
  open,
  item,
  unitName,
  planName,
  onClose,
  onEdit,
  onClone,
  onOpenLocation,
}: ItemDetailModalProps) {
  const { t } = useTranslation(["items", "common"]);
  const duration = item ? formatDuration(itemDurationMinutes(item)) : null;
  const range = itemRange(item);
  const rangeLabel = range ? formatDateTimeRange(range.start, range.end) : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item?.name}
      footer={
        item && (
          <div className="flex justify-end gap-2">
            <Button onClick={onClose}>{t("common:actions.close")}</Button>
            {onClone && (
              <Button icon={<Copy className="h-4 w-4" />} onClick={() => onClone(item)}>
                {t("items:card.clone")}
              </Button>
            )}
            {onEdit && (
              <Button variant="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => onEdit(item)}>
                {t("items:card.edit")}
              </Button>
            )}
          </div>
        )
      }
    >
      {item && (
        <div className="pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {rangeLabel && (
              <Badge tone="brand" icon={CalendarClock} numeric>
                {rangeLabel}
              </Badge>
            )}
            {duration && (
              <Badge icon={Clock} numeric>
                {duration}
              </Badge>
            )}
            {item.price != null && Number(item.price) > 0 && (
              <Badge tone="emerald" icon={Wallet} numeric>
                {formatPrice(item.price)}
              </Badge>
            )}
            <Badge tone={unitName ? "violet" : "neutral"} icon={RouteIcon}>
              {unitName ?? t("items:detail.unassignedUnit")}
            </Badge>
            {planName && (
              <Badge tone="brand" icon={MapIcon}>
                {planName}
              </Badge>
            )}
          </div>

          {item.note && <p className="mt-4 text-sm leading-relaxed text-text-secondary">{item.note}</p>}

          <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-text-muted">
            {t("items:detail.locationsHeading", { count: item.locations?.length ?? 0 })}
          </p>

          {(item.locations?.length ?? 0) === 0 ? (
            <p className="rounded-xl border border-dashed border-border/16 bg-surface-secondary/40 py-6 text-center text-xs text-text-muted">
              {t("items:detail.locationsEmpty")}
            </p>
          ) : (
            <ol className="space-y-2">
              {item.locations.map((loc, index) => (
                <li key={loc.id}>
                  {/* Cả dòng là nút mở chi tiết địa điểm; riêng ảnh bấm vào thì mở
                      lightbox (MediaPreview tự stopPropagation). */}
                  <div
                    role={onOpenLocation ? "button" : undefined}
                    tabIndex={onOpenLocation ? 0 : undefined}
                    onClick={onOpenLocation ? () => onOpenLocation(loc) : undefined}
                    onKeyDown={
                      onOpenLocation
                        ? (event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              onOpenLocation(loc);
                            }
                          }
                        : undefined
                    }
                    className={`flex items-center gap-3 rounded-xl border border-border/10 bg-surface-elevated/64 p-2 ${
                      onOpenLocation
                        ? "pressable cursor-pointer transition hover:border-primary/24 hover:bg-surface-elevated"
                        : ""
                    }`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-surface-secondary text-[11px] font-semibold text-text-primary tnum">
                      {index + 1}
                    </span>

                    {loc.images?.length ? (
                      <MediaPreview
                        sources={loc.images}
                        className="h-14 w-14 shrink-0 rounded-lg border border-border/10"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-border/10 bg-surface-secondary/80 text-text-muted">
                        <MapPin className="h-5 w-5" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-text-primary">{loc.name}</p>
                      <p className="font-mono text-xs text-text-muted tnum">
                        {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}
                      </p>
                    </div>

                    {onOpenLocation && <ChevronRight className="h-4 w-4 shrink-0 text-text-muted" />}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </Modal>
  );
}
