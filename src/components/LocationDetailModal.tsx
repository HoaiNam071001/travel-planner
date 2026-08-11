import { ExternalLink, ImageOff, Locate, MapPin, Pencil } from "lucide-react";
import { useTranslation } from "../i18n/useAppTranslation";
import Modal from "../shared/components/Modal";
import Button from "../shared/components/Button";
import Badge from "../shared/components/Badge";
import MediaPreview from "../shared/components/MediaPreview";
import type { Id, ItemLocation, LocationRow } from "../shared/types/models";

/**
 * Modal này mở được từ 2 nguồn: trang Địa điểm (có `LocationRow` đầy đủ) và các màn
 * kế hoạch/hoạt động (chỉ có `ItemLocation` rút gọn từ join). Nhận cả 2 để không phải
 * gọi thêm 1 vòng mạng chỉ để mở xem nhanh — `onEdit`/`onFocusMap` là tuỳ chọn, chỗ nào
 * không sửa được thì đơn giản là không truyền vào.
 */
export type LocationDetailTarget = ItemLocation | LocationRow;

export interface LocationDetailModalProps {
  open: boolean;
  location: LocationDetailTarget | null;
  onClose: () => void;
  onEdit?: (location: LocationRow) => void;
  onFocusMap?: (id: Id) => void;
}

/** Chỉ dạng đầy đủ mới sửa được (form cần `description`/`user_id`/`created_at`). */
function asLocationRow(location: LocationDetailTarget): LocationRow | null {
  return "created_at" in location ? location : null;
}

export default function LocationDetailModal({
  open,
  location,
  onClose,
  onEdit,
  onFocusMap,
}: LocationDetailModalProps) {
  const { t } = useTranslation(["locations", "common"]);
  const editable = location ? asLocationRow(location) : null;
  const images = location?.images ?? [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={location?.name}
      footer={
        location && (
          <div className="flex justify-end gap-2">
            <Button onClick={onClose}>{t("common:actions.close")}</Button>
            {onFocusMap && (
              <Button
                icon={<Locate className="h-4 w-4" />}
                onClick={() => {
                  onFocusMap(location.id);
                  onClose();
                }}
              >
                {t("locations:card.focus")}
              </Button>
            )}
            {onEdit && editable && (
              <Button
                variant="primary"
                icon={<Pencil className="h-4 w-4" />}
                onClick={() => onEdit(editable)}
              >
                {t("locations:card.edit")}
              </Button>
            )}
          </div>
        )
      }
    >
      {location && (
        <div className="pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="amber" icon={MapPin} numeric>
              {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
            </Badge>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${location.lat},${location.lng}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              {t("locations:detail.openInGoogleMaps")}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          {location.description && (
            <p className="mt-3.5 text-sm leading-relaxed text-text-secondary">{location.description}</p>
          )}

          {images.length > 0 ? (
            <div className="mt-4 grid grid-cols-3 gap-2">
              {images.map((src, index) => (
                <MediaPreview
                  key={`${src}-${index}`}
                  sources={images}
                  index={index}
                  className="aspect-square w-full rounded-xl border border-border/10 bg-surface-secondary/76"
                />
              ))}
            </div>
          ) : (
            <p className="mt-4 flex items-center gap-1.5 text-xs text-text-muted">
              <ImageOff className="h-3.5 w-3.5" />
              {t("locations:detail.noImages")}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
