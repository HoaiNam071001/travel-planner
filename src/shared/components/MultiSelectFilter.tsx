import { useCallback, useEffect, useRef, useState } from "react";
import { Popover } from "antd";
import { Check, ChevronDown, Loader2, Search, X, type LucideIcon } from "lucide-react";
import { useTranslation } from "../../i18n/useAppTranslation";
import Input from "./Input";
import type { Id } from "../types/models";

export interface FilterOption {
  id: Id;
  label: string;
  /** Dòng phụ nhỏ dưới nhãn (vd chặng thì ghi kèm tên kế hoạch). */
  hint?: string | null;
}

export interface FilterOptionPage {
  rows: FilterOption[];
  total: number;
  hasMore: boolean;
}

export interface MultiSelectFilterProps {
  label: string;
  icon?: LucideIcon;
  value: Id[];
  onChange: (ids: Id[]) => void;
  /** Nạp 1 trang lựa chọn. Trả về `null` coi như lỗi -> hiện danh sách rỗng. */
  loadOptions: (params: { search: string; offset: number }) => Promise<FilterOptionPage | null>;
  /**
   * Đổi chuỗi này = nguồn dữ liệu đã khác (vd bộ lọc chặng phụ thuộc kế hoạch đang
   * chọn) -> nạp lại từ trang đầu ngay cả khi từ khoá không đổi.
   */
  reloadKey?: string;
  searchPlaceholder?: string;
  emptyText?: string;
}

const SEARCH_DEBOUNCE_MS = 300;

/**
 * Bộ lọc "chọn nhiều" dùng chung: nút chip mở popover có ô tìm kiếm (debounce, lọc ở
 * tầng Postgres qua `loadOptions`) + danh sách tick chọn + nút "Tải thêm". Danh sách
 * nguồn KHÔNG tải hết một lần — mỗi lần chỉ 1 trang, nên dùng được cho cả khi số kế
 * hoạch/chặng lớn dần theo thời gian.
 */
export default function MultiSelectFilter({
  label,
  icon: Icon,
  value,
  onChange,
  loadOptions,
  reloadKey = "",
  searchPlaceholder,
  emptyText,
}: MultiSelectFilterProps) {
  const { t } = useTranslation("common");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [options, setOptions] = useState<FilterOption[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);

  // Nhãn của những mục ĐANG chọn có thể không nằm trong trang hiện tại (user đã cuộn đi,
  // hoặc vừa gõ từ khoá khác) -> nhớ lại để chip hiển thị vẫn đúng tên.
  const labelCache = useRef<Map<Id, string>>(new Map());
  // Mỗi lần đổi từ khoá/nguồn là 1 "phiên" mới; phản hồi của phiên cũ bị bỏ qua.
  const requestRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [search]);

  const fetchPage = useCallback(
    async (offset: number) => {
      const requestId = ++requestRef.current;
      setLoading(true);
      const page = await loadOptions({ search: debouncedSearch, offset });
      if (requestRef.current !== requestId) return;

      const rows = page?.rows ?? [];
      for (const option of rows) labelCache.current.set(option.id, option.label);
      setOptions((prev) => (offset === 0 ? rows : [...prev, ...rows]));
      setTotal(page?.total ?? 0);
      setHasMore(page?.hasMore ?? false);
      setLoading(false);
    },
    [loadOptions, debouncedSearch]
  );

  // Chỉ nạp khi popover đang mở — bộ lọc đóng thì không tốn request nào.
  useEffect(() => {
    if (!open) return;
    void fetchPage(0);
  }, [open, fetchPage, reloadKey]);

  function toggle(option: FilterOption) {
    labelCache.current.set(option.id, option.label);
    onChange(value.includes(option.id) ? value.filter((id) => id !== option.id) : [...value, option.id]);
  }

  // Bề rộng cố định 268px + padding của Popover tràn khỏi màn 360px -> kẹp theo viewport.
  const content = (
    <div className="w-[min(268px,calc(100vw-64px))]">
      <Input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder={searchPlaceholder ?? t("common:filter.searchPlaceholder")}
        prefix={<Search className="h-3.5 w-3.5 text-text-muted" />}
        allowClear
      />

      {value.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {value.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onChange(value.filter((selected) => selected !== id))}
              className="inline-flex max-w-full items-center gap-1 rounded-full bg-primary/12 px-2 py-0.5 text-[11px] font-medium text-primary transition hover:bg-primary/20"
            >
              <span className="truncate">{labelCache.current.get(id) ?? id}</span>
              <X className="h-3 w-3 shrink-0" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[11px] font-medium text-text-muted transition hover:text-danger"
          >
            {t("common:filter.clearAll")}
          </button>
        </div>
      )}

      <ul className="scroll-thin mt-2.5 max-h-60 overflow-y-auto">
        {options.map((option) => {
          const selected = value.includes(option.id);
          return (
            <li key={option.id}>
              <button
                type="button"
                onClick={() => toggle(option)}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-surface-secondary ${
                  selected ? "bg-primary/8" : ""
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    selected ? "border-primary bg-primary text-white" : "border-border/60"
                  }`}
                >
                  {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-text-primary">{option.label}</span>
                  {option.hint && (
                    <span className="block truncate text-[11px] text-text-muted">{option.hint}</span>
                  )}
                </span>
              </button>
            </li>
          );
        })}

        {options.length === 0 && !loading && (
          <li className="px-2 py-6 text-center text-xs text-text-muted">
            {emptyText ?? t("common:filter.empty")}
          </li>
        )}
      </ul>

      <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-border/10 pt-2">
        <span className="text-[11px] text-text-muted tnum">
          {t("common:filter.loadedCount", { loaded: options.length, total })}
        </span>
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-text-muted" />
        ) : (
          hasMore && (
            <button
              type="button"
              onClick={() => void fetchPage(options.length)}
              className="text-[11px] font-medium text-primary hover:underline"
            >
              {t("common:filter.loadMore")}
            </button>
          )
        )}
      </div>
    </div>
  );

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger="click"
      placement="bottomLeft"
      content={content}
    >
      <button
        type="button"
        className={`pressable inline-flex max-w-[220px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
          value.length > 0
            ? "gradient-brand text-white shadow-xs"
            : "bg-surface-elevated text-text-secondary hover:bg-surface-secondary hover:text-text-primary"
        }`}
      >
        {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
        <span className="truncate">{label}</span>
        {value.length > 0 && (
          <span className="shrink-0 rounded-full bg-white/24 px-1.5 text-[10px] font-semibold tnum">
            {value.length}
          </span>
        )}
        <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
      </button>
    </Popover>
  );
}
