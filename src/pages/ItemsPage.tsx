import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Segmented } from "antd";
import { Layers, Map as MapIcon, Route as RouteIcon, Sparkles, Plus, Search } from "lucide-react";
import {
  DndContext,
  closestCenter,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import { useDragSensors } from "../shared/hooks/useDragSensors";
import {
  listItemsPage,
  createItem,
  updateItem,
  deleteItem,
  reorderItems,
  ITEMS_PAGE_SIZE,
  type ItemInput,
} from "../services/items.service";
import { listLocations } from "../services/locations.service";
import { listUnitsPage, listUnitsByIds, listUnitIdsForPlans } from "../services/units.service";
import { listPlansPage, listPlansByIds } from "../services/plans.service";
import { useTranslation } from "../i18n/useAppTranslation";
import { formatDateRange } from "../shared/utils/format";
import type { Id, Item, ItemLocation, LocationRow, Plan, Unit } from "../shared/types/models";
import Button from "../shared/components/Button";
import EmptyState from "../shared/components/EmptyState";
import Input from "../shared/components/Input";
import PageHeader from "../shared/components/PageHeader";
import MultiSelectFilter, { type FilterOptionPage } from "../shared/components/MultiSelectFilter";
import Badge from "../shared/components/Badge";
import ItemCard from "../components/ItemCard";
import ItemFormModal from "../components/ItemFormModal";
import ItemDetailModal from "../components/ItemDetailModal";
import LocationDetailModal from "../components/LocationDetailModal";

/** Cách gom nhóm lưới hoạt động — chỉ ảnh hưởng cách hiển thị, không đổi truy vấn. */
type GroupMode = "none" | "plan" | "unit";

const SEARCH_DEBOUNCE_MS = 300;
const UNGROUPED_KEY = "__none__";

interface FormModalState {
  open: boolean;
  mode: "create" | "edit";
  item: Item | null;
  cloneFrom: Item | null;
}

interface ItemGroup {
  key: string;
  title: string;
  subtitle: string | null;
  items: Item[];
}

export default function ItemsPage() {
  const { t } = useTranslation(["items", "common"]);
  const [items, setItems] = useState<Item[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [locations, setLocations] = useState<LocationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [planIds, setPlanIds] = useState<Id[]>([]);
  const [unitIds, setUnitIds] = useState<Id[]>([]);
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);
  const [groupMode, setGroupMode] = useState<GroupMode>("none");

  const [formModal, setFormModal] = useState<FormModalState>({
    open: false,
    mode: "create",
    item: null,
    cloneFrom: null,
  });
  const [detailItem, setDetailItem] = useState<Item | null>(null);
  const [detailLocation, setDetailLocation] = useState<ItemLocation | null>(null);
  const sensors = useDragSensors();

  // Chặng/kế hoạch KHÔNG tải hết một lần nữa (bộ lọc đã phân trang riêng) — chỉ nạp đúng
  // những bản ghi được các hoạt động đang hiển thị nhắc tới, để dựng nhãn "chặng nào của
  // kế hoạch nào". Giữ trong ref + đếm phiên bản để không tạo vòng lặp effect.
  const unitCache = useRef<Map<Id, Unit>>(new Map());
  const planCache = useRef<Map<Id, Plan>>(new Map());
  const [labelVersion, setLabelVersion] = useState(0);
  // Mỗi lần đổi bộ lọc là 1 "phiên" mới; phản hồi của phiên cũ bị bỏ qua.
  const requestRef = useRef(0);

  useEffect(() => {
    void listLocations().then(({ data }) => setLocations(data ?? []));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [search]);

  const ensurePlans = useCallback(async (ids: (Id | null)[]) => {
    const missing = [...new Set(ids.filter((id): id is Id => Boolean(id) && !planCache.current.has(id!)))];
    if (!missing.length) return planCache.current;
    const { data } = await listPlansByIds(missing);
    for (const plan of data ?? []) planCache.current.set(plan.id, plan);
    setLabelVersion((version) => version + 1);
    return planCache.current;
  }, []);

  const ensureUnits = useCallback(
    async (ids: (Id | null)[]) => {
      const missing = [...new Set(ids.filter((id): id is Id => Boolean(id) && !unitCache.current.has(id!)))];
      if (!missing.length) return;
      const { data } = await listUnitsByIds(missing);
      for (const unit of data ?? []) unitCache.current.set(unit.id, unit);
      setLabelVersion((version) => version + 1);
      await ensurePlans((data ?? []).map((unit) => unit.plan_id));
    },
    [ensurePlans]
  );

  /**
   * `items.unit_id` là móc nối duy nhất tới kế hoạch, nên lọc "theo kế hoạch" phải quy về
   * danh sách chặng trước (`listUnitIdsForPlans`). Bộ lọc chặng nếu có thì thắng — danh
   * sách chọn chặng vốn đã bị giới hạn trong các kế hoạch đang chọn.
   */
  const resolveUnitFilter = useCallback(async (): Promise<Id[] | null | undefined> => {
    if (onlyUnassigned) return null;
    if (unitIds.length) return unitIds;
    if (planIds.length) {
      const { data } = await listUnitIdsForPlans(planIds);
      return data ?? [];
    }
    return undefined;
  }, [onlyUnassigned, unitIds, planIds]);

  const loadItems = useCallback(
    async (offset: number) => {
      const requestId = ++requestRef.current;
      if (offset === 0) setLoading(true);
      else setLoadingMore(true);

      const unitFilter = await resolveUnitFilter();
      const { data, error: loadError } = await listItemsPage({
        search: debouncedSearch,
        unitIds: unitFilter,
        offset,
      });
      if (requestRef.current !== requestId) return;

      if (loadError) {
        setError(t("items:errors.load", { message: loadError.message }));
      } else {
        const rows = data?.rows ?? [];
        setItems((prev) => (offset === 0 ? rows : [...prev, ...rows]));
        setTotal(data?.total ?? 0);
        setHasMore(data?.hasMore ?? false);
        setError("");
        void ensureUnits(rows.map((row) => row.unit_id));
      }
      setLoading(false);
      setLoadingMore(false);
    },
    [resolveUnitFilter, debouncedSearch, ensureUnits, t]
  );

  useEffect(() => {
    void loadItems(0);
  }, [loadItems]);

  // "Tải thêm" tự động: 1 ô mồi ở cuối lưới, lọt vào khung nhìn là nạp trang kế tiếp.
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || loading || loadingMore) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) void loadItems(items.length);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, items.length, loadItems]);

  const loadPlanOptions = useCallback(
    async ({ search: keyword, offset }: { search: string; offset: number }): Promise<FilterOptionPage | null> => {
      const { data } = await listPlansPage({ search: keyword, offset });
      if (!data) return null;
      for (const plan of data.rows) planCache.current.set(plan.id, plan);
      return {
        rows: data.rows.map((plan) => ({
          id: plan.id,
          label: plan.name,
          hint: formatDateRange(plan.start_date, plan.end_date) || null,
        })),
        total: data.total,
        hasMore: data.hasMore,
      };
    },
    []
  );

  const loadUnitOptions = useCallback(
    async ({ search: keyword, offset }: { search: string; offset: number }): Promise<FilterOptionPage | null> => {
      const { data } = await listUnitsPage({ search: keyword, offset, planIds });
      if (!data) return null;
      for (const unit of data.rows) unitCache.current.set(unit.id, unit);
      const plans = await ensurePlans(data.rows.map((unit) => unit.plan_id));
      return {
        rows: data.rows.map((unit) => ({
          id: unit.id,
          label: unit.name,
          hint: unit.plan_id
            ? (plans.get(unit.plan_id)?.name ?? null)
            : t("items:filters.noPlan"),
        })),
        total: data.total,
        hasMore: data.hasMore,
      };
    },
    [planIds, ensurePlans, t]
  );

  function handlePlanFilterChange(ids: Id[]) {
    setPlanIds(ids);
    // Chặng đã chọn có thể không còn thuộc kế hoạch nào đang lọc -> bỏ để không "lọc rỗng".
    setUnitIds((prev) => prev.filter((id) => !ids.length || ids.includes(unitCache.current.get(id)?.plan_id ?? "")));
    if (ids.length) setOnlyUnassigned(false);
  }

  function handleUnitFilterChange(ids: Id[]) {
    setUnitIds(ids);
    if (ids.length) setOnlyUnassigned(false);
  }

  function toggleUnassigned() {
    setOnlyUnassigned((prev) => {
      if (!prev) {
        setPlanIds([]);
        setUnitIds([]);
      }
      return !prev;
    });
  }

  function clearFilters() {
    setPlanIds([]);
    setUnitIds([]);
    setOnlyUnassigned(false);
    setSearch("");
  }

  const hasFilters = Boolean(debouncedSearch.trim()) || planIds.length > 0 || unitIds.length > 0 || onlyUnassigned;

  function unitOf(item: Item): Unit | null {
    return item.unit_id ? (unitCache.current.get(item.unit_id) ?? null) : null;
  }

  function planOf(item: Item): Plan | null {
    const planId = unitOf(item)?.plan_id;
    return planId ? (planCache.current.get(planId) ?? null) : null;
  }

  // `labelVersion` không được dùng trực tiếp trong công thức nhưng phải nằm trong deps:
  // nhãn chặng/kế hoạch nằm ở cache dạng ref nên chỉ nó mới báo được "cache vừa đầy thêm".
  const groups = useMemo<ItemGroup[]>(() => {
    void labelVersion;
    if (groupMode === "none") return [];

    const byKey = new Map<string, ItemGroup>();
    for (const item of items) {
      const unit = item.unit_id ? (unitCache.current.get(item.unit_id) ?? null) : null;
      const plan = unit?.plan_id ? (planCache.current.get(unit.plan_id) ?? null) : null;

      let key: string;
      let title: string;
      let subtitle: string | null = null;

      if (groupMode === "unit") {
        key = unit?.id ?? UNGROUPED_KEY;
        title = unit?.name ?? t("items:groups.noUnit");
        subtitle = unit ? (plan?.name ?? t("items:filters.noPlan")) : null;
      } else {
        key = plan?.id ?? UNGROUPED_KEY;
        title = plan?.name ?? (unit ? t("items:groups.noPlan") : t("items:groups.noUnit"));
      }

      const group = byKey.get(key) ?? { key, title, subtitle, items: [] };
      group.items.push(item);
      byKey.set(key, group);
    }
    return [...byKey.values()];
  }, [items, groupMode, labelVersion, t]);

  // Kéo-thả ghi đè `order_index` của TOÀN BỘ danh sách, nên chỉ bật khi đang xem trọn vẹn
  // danh sách gốc: không lọc, không nhóm, và đã tải hết (không còn trang sau).
  const canReorder = groupMode === "none" && !hasFilters && !hasMore;

  function openCreateModal() {
    setFormModal({ open: true, mode: "create", item: null, cloneFrom: null });
  }

  function openEditModal(item: Item) {
    setDetailItem(null);
    setFormModal({ open: true, mode: "edit", item, cloneFrom: null });
  }

  function openCloneModal(item: Item) {
    setDetailItem(null);
    setFormModal({ open: true, mode: "create", item: null, cloneFrom: item });
  }

  function closeFormModal() {
    setFormModal((prev) => ({ ...prev, open: false }));
  }

  async function handleDelete(id: Id) {
    const { error: deleteError } = await deleteItem(id);
    if (deleteError) {
      setError(t("items:errors.delete", { message: deleteError.message }));
      return;
    }
    setItems((prev) => prev.filter((i) => i.id !== id));
    setTotal((prev) => Math.max(0, prev - 1));
    if (detailItem?.id === id) setDetailItem(null);
  }

  async function handleFormSubmit(values: ItemInput) {
    if (formModal.mode === "edit" && formModal.item) {
      const { data, error: updateError } = await updateItem(formModal.item.id, values);
      if (updateError || !data) {
        return { error: t("items:errors.save", { message: updateError?.message ?? "" }) };
      }
      setItems((prev) => prev.map((i) => (i.id === data.id ? { ...i, ...data } : i)));
    } else {
      const { error: insertError } = await createItem(values);
      if (insertError) {
        return { error: t("items:errors.create", { message: insertError.message }) };
      }
      // Hoạt động mới nằm ở CUỐI danh sách (order_index lớn nhất) nên có thể rơi ngoài
      // các trang đã tải -> nạp lại từ trang đầu thay vì tự vá vào state.
      void loadItems(0);
    }
    closeFormModal();
    return {};
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;

    setItems((prev) => {
      const oldIndex = prev.findIndex((i) => i.id === active.id);
      const newIndex = prev.findIndex((i) => i.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return prev;

      const next = arrayMove(prev, oldIndex, newIndex);
      void reorderItems(next.map((i) => i.id)).then(({ error: reorderError }) => {
        if (reorderError) setError(t("items:errors.reorder", { message: reorderError.message }));
      });
      return next;
    });
  }

  function renderGrid(list: Item[]) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((item) => (
          <ItemCard
            key={item.id}
            item={item}
            unitName={unitOf(item)?.name ?? null}
            planName={planOf(item)?.name ?? null}
            sortable={canReorder}
            onOpenDetail={setDetailItem}
            onEdit={openEditModal}
            onClone={openCloneModal}
            onDelete={handleDelete}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl pb-10">
      <PageHeader
        icon={Sparkles}
        title={t("items:title")}
        subtitle={t("items:subtitle")}
        actions={
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
            {t("items:create")}
          </Button>
        }
      >
        {/*
          Hàng lọc phải chịu được khổ 360px: `PageHeader` là Card `overflow-hidden` nên
          bất cứ thứ gì rộng quá đều bị CẮT chứ không cuộn được. Vì thế `Segmented` (3 mức
          nhóm, không tự xuống dòng) nằm trong khung cuộn ngang riêng, còn ô search xuống
          hàng và chiếm trọn chiều ngang ở mobile thay vì ép cứng 210px.
        */}
        <div className="space-y-2.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="no-scrollbar -mx-0.5 max-w-full overflow-x-auto px-0.5 sm:mx-0 sm:px-0">
              <Segmented<GroupMode>
                value={groupMode}
                onChange={setGroupMode}
                options={[
                  { value: "none", label: <SegmentLabel icon={Layers}>{t("items:group.none")}</SegmentLabel> },
                  { value: "plan", label: <SegmentLabel icon={MapIcon}>{t("items:group.plan")}</SegmentLabel> },
                  { value: "unit", label: <SegmentLabel icon={RouteIcon}>{t("items:group.unit")}</SegmentLabel> },
                ]}
              />
            </div>

            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("items:searchPlaceholder")}
              prefix={<Search className="h-3.5 w-3.5 text-text-muted" />}
              allowClear
              className="w-full sm:ml-auto sm:w-[210px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <MultiSelectFilter
              label={t("items:filters.plans")}
              icon={MapIcon}
              value={planIds}
              onChange={handlePlanFilterChange}
              loadOptions={loadPlanOptions}
              searchPlaceholder={t("items:filters.searchPlans")}
            />

            <MultiSelectFilter
              label={t("items:filters.units")}
              icon={RouteIcon}
              value={unitIds}
              onChange={handleUnitFilterChange}
              loadOptions={loadUnitOptions}
              // Đổi kế hoạch đang lọc = danh sách chặng nguồn đã khác -> nạp lại từ đầu.
              reloadKey={planIds.join(",")}
              searchPlaceholder={t("items:filters.searchUnits")}
            />

            <FilterChip active={onlyUnassigned} onClick={toggleUnassigned}>
              {t("items:filters.unassignedShort")}
            </FilterChip>

            <span className="ml-auto flex items-center gap-2 text-xs text-text-muted">
              <span className="tnum">{t("items:counts.shown", { loaded: items.length, total })}</span>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="font-medium text-primary transition hover:underline"
                >
                  {t("items:filters.clear")}
                </button>
              )}
            </span>
          </div>
        </div>
      </PageHeader>

      {error && <p className="mb-4 rounded-xl bg-danger/10 px-3.5 py-2.5 text-xs text-danger">{error}</p>}

      {!loading && locations.length === 0 && (
        <p className="mb-4 rounded-xl bg-warning/10 px-3.5 py-2.5 text-xs text-warning">
          {t("items:warnings.missingLocations")}
        </p>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="surface-soft h-48 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title={hasFilters ? t("items:empty.filteredTitle") : t("items:empty.defaultTitle")}
          hint={hasFilters ? t("items:empty.filteredHint") : t("items:empty.defaultHint")}
          action={
            hasFilters ? (
              <Button onClick={clearFilters}>{t("items:filters.clear")}</Button>
            ) : (
              <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
                {t("items:create")}
              </Button>
            )
          }
        />
      ) : groupMode !== "none" ? (
        <div className="space-y-7">
          {groups.map((group) => (
            <section key={group.key} className="animate-fade-up">
              <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <h2 className="text-[15px] font-bold text-text-primary">{group.title}</h2>
                {group.subtitle && <span className="text-xs text-text-muted">· {group.subtitle}</span>}
                <Badge size="sm" numeric className="ml-auto">
                  {t("items:groups.count", { count: group.items.length })}
                </Badge>
              </div>
              {renderGrid(group.items)}
            </section>
          ))}
        </div>
      ) : canReorder ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={items.map((i) => i.id)} strategy={rectSortingStrategy}>
            {renderGrid(items)}
          </SortableContext>
        </DndContext>
      ) : (
        renderGrid(items)
      )}

      {!loading && items.length > 0 && (
        <div ref={sentinelRef} className="py-6 text-center text-xs text-text-muted">
          {loadingMore
            ? t("items:loadMore.loading")
            : hasMore
              ? t("items:loadMore.more", { size: ITEMS_PAGE_SIZE })
              : t("items:loadMore.done")}
        </div>
      )}

      <ItemFormModal
        open={formModal.open}
        mode={formModal.mode}
        item={formModal.item}
        cloneFrom={formModal.cloneFrom}
        locations={locations}
        onClose={closeFormModal}
        onSubmit={handleFormSubmit}
      />

      <ItemDetailModal
        open={!!detailItem}
        item={detailItem}
        unitName={detailItem ? (unitOf(detailItem)?.name ?? null) : null}
        planName={detailItem ? (planOf(detailItem)?.name ?? null) : null}
        onClose={() => setDetailItem(null)}
        onEdit={openEditModal}
        onClone={openCloneModal}
        onOpenLocation={setDetailLocation}
      />

      <LocationDetailModal
        open={!!detailLocation}
        location={detailLocation}
        onClose={() => setDetailLocation(null)}
      />
    </div>
  );
}

function SegmentLabel({ icon: Icon, children }: { icon: typeof Layers; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 px-0.5 font-medium">
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {children}
    </span>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`pressable max-w-[190px] truncate rounded-xl px-3 py-1.5 text-xs font-medium transition ${
        active
          ? "gradient-brand text-white shadow-xs"
          : "bg-surface-elevated text-text-secondary hover:bg-surface-secondary hover:text-text-primary"
      }`}
    >
      {children}
    </button>
  );
}
