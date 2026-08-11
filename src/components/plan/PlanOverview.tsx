import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Dayjs } from "dayjs";
import {
  CalendarClock,
  Clock,
  Layers,
  Map as MapIcon,
  MapPin,
  Pencil,
  Receipt,
  Route as RouteIcon,
  Sparkles,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "../../i18n/useAppTranslation";
import Badge from "../../shared/components/Badge";
import Button from "../../shared/components/Button";
import EmptyState from "../../shared/components/EmptyState";
import MediaPreview from "../../shared/components/MediaPreview";
import StatTile from "../../shared/components/StatTile";
import {
  dayCount,
  formatDateRange,
  formatDateTimeRange,
  formatDistance,
  formatDuration,
  formatPrice,
  formatPriceShort,
} from "../../shared/utils/format";
import { expenseColor, expenseColorIndex, planTotals, unitStats } from "../../shared/utils/planStats";
import { computeItemSchedule, itemDurationMinutes, unitRange } from "../../shared/utils/schedule";
import { itemTransitionLegs, locationSequenceSignature, unitLocationSequence } from "../../shared/utils/unitRoute";
import type { Id, Item, ItemLocation, Plan, PlanExpense, Unit } from "../../shared/types/models";
import { fetchRoute, type RouteLeg, type RouteResult } from "../../services/openRouteService";
import { resolveUnitRoute } from "../../services/unitRoutes.service";
import { unitColor, type UnitColor } from "./timeline/colors";
import { ExpenseCard } from "./PlanExpenses";
import RouteMapModal from "./RouteMapModal";
import ItemDetailModal from "../ItemDetailModal";
import LocationDetailModal from "../LocationDetailModal";

export interface VisitedLocation extends ItemLocation {
  visits: number;
}

type MapModalState =
  | { kind: "unit"; unit: Unit; items: Item[] }
  | { kind: "connector"; fromUnit: Unit; toUnit: Unit; fromItems: Item[]; toItems: Item[] }
  /** Đoạn đường giữa 2 hoạt động liên tiếp — mở khi bấm vào dòng "thời gian di chuyển". */
  | { kind: "leg"; from: ItemLocation; to: ItemLocation }
  | null;

export interface PlanOverviewProps {
  plan: Plan | null;
  planUnits: Unit[];
  itemsByUnit: Map<Id, Item[]>;
  /** "Chi phí khác" của kế hoạch — cộng vào tổng chi phí, hiện thêm 1 dòng ở "Phân bổ chi
   *  phí" và 1 khu vực liệt kê từng khoản (tên/giá/giờ/địa điểm/link/ghi chú nếu có). */
  expenses: PlanExpense[];
  onStartBuilding: () => void;
  onEditUnit: (unit: Unit) => void;
  onEditExpense: (expense: PlanExpense) => void;
  /** Không truyền = modal chi tiết hoạt động ở chế độ chỉ-xem (ẩn nút "Sửa"). */
  onEditItem?: (item: Item) => void;
}

export default function PlanOverview({
  plan,
  planUnits,
  itemsByUnit,
  expenses,
  onStartBuilding,
  onEditUnit,
  onEditExpense,
  onEditItem,
}: PlanOverviewProps) {
  const { t } = useTranslation(["planDetail"]);
  const totals = useMemo(
    () => planTotals(planUnits, itemsByUnit, expenses),
    [planUnits, itemsByUnit, expenses]
  );
  const expensesCost = useMemo(
    () => expenses.reduce((sum, e) => sum + (Number(e.price) || 0), 0),
    [expenses]
  );
  const expenseColorIndexById = useMemo(() => expenseColorIndex(expenses), [expenses]);
  const days = dayCount(plan?.start_date, plan?.end_date);
  const range = formatDateRange(plan?.start_date, plan?.end_date);

  // Địa điểm ghé qua trong cả kế hoạch + số lần xuất hiện, sắp theo số lần giảm dần.
  const visitedLocations = useMemo<VisitedLocation[]>(() => {
    const byId = new Map<Id, VisitedLocation>();
    for (const unit of planUnits) {
      for (const item of itemsByUnit.get(unit.id) ?? []) {
        for (const loc of item.locations ?? []) {
          const entry = byId.get(loc.id) ?? { ...loc, visits: 0 };
          entry.visits += 1;
          byId.set(loc.id, entry);
        }
      }
    }
    return [...byId.values()].sort((a, b) => b.visits - a.visits);
  }, [planUnits, itemsByUnit]);

  // Quãng đường trong từng chặng — tính nền (dùng cache `unit_routes`), phục vụ badge
  // quãng đường ngay trong timeline mà không cần bấm gì.
  const [unitRoutes, setUnitRoutes] = useState<Map<Id, RouteResult>>(new Map());
  const resolvedSignatures = useRef<Map<Id, string>>(new Map());

  useEffect(() => {
    let cancelled = false;

    async function run() {
      for (const unit of planUnits) {
        const items = itemsByUnit.get(unit.id) ?? [];
        const sequence = unitLocationSequence(items);
        if (sequence.length < 2) continue;

        const signature = locationSequenceSignature(sequence);
        if (resolvedSignatures.current.get(unit.id) === signature) continue;
        resolvedSignatures.current.set(unit.id, signature);

        const route = await resolveUnitRoute(unit, items);
        if (cancelled) return;
        if (route) setUnitRoutes((prev) => new Map(prev).set(unit.id, route));
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [planUnits, itemsByUnit]);

  // Quãng đường nối giữa 2 chặng liên tiếp — tính nền y hệt route trong từng chặng ở
  // trên, để hiện badge ngay trên đường nối (nút RouteIcon giữa 2 card) mà không cần mở
  // modal. Key = `fromUnitId:toUnitId`.
  const [connectorRoutes, setConnectorRoutes] = useState<Map<string, RouteResult>>(new Map());
  const resolvedConnectorSignatures = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    let cancelled = false;

    async function run() {
      for (let i = 0; i < planUnits.length - 1; i++) {
        const unit = planUnits[i];
        const nextUnit = planUnits[i + 1];
        if (!unit || !nextUnit) continue;

        const from = unitLocationSequence(itemsByUnit.get(unit.id) ?? []).at(-1);
        const to = unitLocationSequence(itemsByUnit.get(nextUnit.id) ?? [])[0];
        if (!from || !to) continue;

        const key = `${unit.id}:${nextUnit.id}`;
        const signature = `${from.id}:${to.id}`;
        if (resolvedConnectorSignatures.current.get(key) === signature) continue;
        resolvedConnectorSignatures.current.set(key, signature);

        const route = await fetchRoute([from, to]);
        if (cancelled) return;
        setConnectorRoutes((prev) => new Map(prev).set(key, route));
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [planUnits, itemsByUnit]);

  // Modal bản đồ dùng chung cho "xem địa điểm trong 1 chặng" và "quãng đường giữa 2 chặng".
  // Không tự tìm đường khi mở modal nữa — chờ người dùng tick địa điểm rồi bấm "Tìm đường"
  // (xem `RouteMapModal`), nên chỉ cần dọn route cũ mỗi khi đổi mục tiêu.
  const [mapModal, setMapModal] = useState<MapModalState>(null);
  const [modalRoute, setModalRoute] = useState<RouteResult | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    setModalRoute(null);
    setModalLoading(false);
  }, [mapModal]);

  async function handleFindRoute(selected: ItemLocation[]) {
    if (!mapModal || selected.length < 2) return;
    setModalLoading(true);
    try {
      const isFullDefaultSelection =
        selected.length === modalPoints.length && selected.every((p, i) => p.id === modalPoints[i]?.id);

      let route: RouteResult | null;
      if (mapModal.kind === "unit" && isFullDefaultSelection) {
        route = unitRoutes.get(mapModal.unit.id) ?? (await resolveUnitRoute(mapModal.unit, mapModal.items));
      } else if (mapModal.kind === "connector" && isFullDefaultSelection) {
        const key = `${mapModal.fromUnit.id}:${mapModal.toUnit.id}`;
        route = connectorRoutes.get(key) ?? (await fetchRoute(selected));
      } else {
        route = await fetchRoute(selected);
      }
      setModalRoute(route);
    } finally {
      setModalLoading(false);
    }
  }

  const modalPoints = useMemo<ItemLocation[]>(() => {
    if (!mapModal) return [];
    if (mapModal.kind === "unit") return unitLocationSequence(mapModal.items);
    if (mapModal.kind === "leg") return [mapModal.from, mapModal.to];
    const from = unitLocationSequence(mapModal.fromItems).at(-1);
    const to = unitLocationSequence(mapModal.toItems)[0];
    return [from, to].filter((p): p is ItemLocation => Boolean(p));
  }, [mapModal]);

  const modalTitle = !mapModal
    ? ""
    : mapModal.kind === "unit"
      ? t("planDetail:overview.locationsInUnit", { name: mapModal.unit.name })
      : mapModal.kind === "leg"
        ? t("planDetail:overview.routeBetweenLocations", { from: mapModal.from.name, to: mapModal.to.name })
        : t("planDetail:overview.routeBetweenUnits", { from: mapModal.fromUnit.name, to: mapModal.toUnit.name });

  /* `RouteMapModal` giữ state chọn điểm/đã-tìm-đường bên trong nó, mà `destroyOnHidden`
     của antd chỉ huỷ phần thân modal chứ không unmount component -> đổi mục tiêu mà
     không remount thì danh sách tick vẫn là của mục tiêu cũ. Đổi `key` để remount sạch. */
  const mapModalKey = !mapModal
    ? "none"
    : mapModal.kind === "unit"
      ? `unit:${mapModal.unit.id}`
      : mapModal.kind === "leg"
        ? `leg:${mapModal.from.id}:${mapModal.to.id}`
        : `connector:${mapModal.fromUnit.id}:${mapModal.toUnit.id}`;

  // Modal chi tiết mở chồng từ Tổng quan: hoạt động -> địa điểm bên trong nó.
  const [viewingItem, setViewingItem] = useState<Item | null>(null);
  const [viewingLocation, setViewingLocation] = useState<ItemLocation | null>(null);

  const unitNameByItemId = useMemo(() => {
    const byItem = new Map<Id, string>();
    for (const unit of planUnits) {
      for (const item of itemsByUnit.get(unit.id) ?? []) byItem.set(item.id, unit.name);
    }
    return byItem;
  }, [planUnits, itemsByUnit]);

  return (
    <div className="animate-fade-up space-y-6">
      {/* ------------------------------------------------------------- hero */}
      <section className="surface-highlight relative overflow-hidden rounded-3xl px-6 py-5 sm:px-8 sm:py-6">
        <div aria-hidden className="hero-grid absolute inset-0 opacity-50" />
        <div
          aria-hidden
          className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
        />

        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                </span>
                <h1 className="max-w-2xl truncate font-display text-2xl font-extrabold leading-tight text-text-primary sm:text-[30px]">
                  {plan?.name}
                </h1>
              </div>
              {plan?.description && (
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-text-secondary">{plan.description}</p>
              )}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {range && (
                <Badge tone="brand" icon={CalendarClock} numeric>
                  {range}
                </Badge>
              )}
              {days > 0 && <Badge tone="neutral">{days} ngày</Badge>}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              icon={RouteIcon}
              label={t("planDetail:overview.unitLabel")}
              value={totals.unitCount}
              sub={days > 0 ? t("planDetail:overview.inDays", { count: days }) : undefined}
            />
            <StatTile
              icon={Sparkles}
              label={t("planDetail:overview.itemsLabel")}
              value={totals.itemCount}
              sub={t("planDetail:overview.locationsCount", { count: totals.locationCount })}
            />
            <StatTile
              icon={Wallet}
              label={t("planDetail:overview.costLabel")}
              value={formatPriceShort(totals.cost)}
              sub={totals.cost > 0 ? formatPrice(totals.cost) : t("planDetail:overview.noCostYet")}
            />
            <StatTile
              icon={Clock}
              label={t("planDetail:overview.durationLabel")}
              value={formatDuration(totals.minutes) ?? "—"}
              sub={totals.minutes > 0 ? t("planDetail:overview.byScheduledTime") : t("planDetail:overview.noTimeYet")}
            />
          </div>
        </div>
      </section>

      {planUnits.length === 0 ? (
        <EmptyState
          icon={RouteIcon}
          title={t("planDetail:overview.emptyTitle")}
          hint={t("planDetail:overview.emptyHint")}
          action={
            <Button variant="primary" onClick={onStartBuilding}>
              {t("planDetail:overview.startBuilding")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* ------------------------------------------------- lịch trình */}
          <div className="space-y-4 lg:col-span-2">
            <SectionLabel icon={Layers}>{t("planDetail:overview.schedule")}</SectionLabel>

            <div>
              {planUnits.map((unit, index) => {
                const items = itemsByUnit.get(unit.id) ?? [];
                const nextUnit = planUnits[index + 1];
                const nextItems = nextUnit ? itemsByUnit.get(nextUnit.id) ?? [] : [];
                const canConnect =
                  Boolean(nextUnit) &&
                  unitLocationSequence(items).length > 0 &&
                  unitLocationSequence(nextItems).length > 0;
                const connectorRoute = nextUnit ? connectorRoutes.get(`${unit.id}:${nextUnit.id}`) : null;

                return (
                  <div
                    key={unit.id}
                    className="animate-fade-up"
                    style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
                  >
                    <UnitTimelineCard
                      unit={unit}
                      index={index}
                      color={unitColor(index)}
                      items={items}
                      onEdit={onEditUnit}
                      route={unitRoutes.get(unit.id) ?? null}
                      onViewMap={() => setMapModal({ kind: "unit", unit, items })}
                      onOpenItem={setViewingItem}
                      onViewLeg={(from, to) => setMapModal({ kind: "leg", from, to })}
                    />

                    {nextUnit && (
                      <div className="relative flex h-10 items-center justify-center gap-2">
                        <span aria-hidden className="absolute inset-y-0 left-9 w-px bg-border/50" />
                        {canConnect && (
                          <>
                            {connectorRoute && connectorRoute.distanceKm > 0.01 && (
                              <Badge size="sm" icon={RouteIcon} numeric className="relative z-10">
                                {formatDistance(connectorRoute.distanceKm * 1000)}
                              </Badge>
                            )}
                            <button
                              type="button"
                              title={t("planDetail:overview.viewRouteToNext")}
                              onClick={() =>
                                setMapModal({
                                  kind: "connector",
                                  fromUnit: unit,
                                  toUnit: nextUnit,
                                  fromItems: items,
                                  toItems: nextItems,
                                })
                              }
                              className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full bg-surface-elevated/96 text-text-secondary shadow-xs transition hover:-translate-y-0.5 hover:bg-surface-elevated hover:text-primary hover:shadow-card"
                            >
                              <RouteIcon className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ---------------------------------------------------- sidebar */}
          <div className="space-y-6">
            <CostBreakdown
              planUnits={planUnits}
              itemsByUnit={itemsByUnit}
              expensesCost={expensesCost}
              total={totals.cost}
            />
            <VisitedLocations locations={visitedLocations} onOpenLocation={setViewingLocation} />
          </div>
        </div>
      )}

      {/* "Chi phí khác" độc lập với chặng — hiện bất kể kế hoạch đã có chặng hay chưa. */}
      {expenses.length > 0 && (
        <div className="space-y-4">
          <SectionLabel icon={Receipt}>{t("planDetail:overview.otherExpenses")}</SectionLabel>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {expenses.map((expense) => (
              <ExpenseCard
                key={expense.id}
                expense={expense}
                color={expenseColor(expenseColorIndexById.get(expense.id) ?? 0)}
                onEdit={() => onEditExpense(expense)}
              />
            ))}
          </div>
        </div>
      )}

      <RouteMapModal
        key={mapModalKey}
        open={Boolean(mapModal)}
        onClose={() => setMapModal(null)}
        title={modalTitle}
        points={modalPoints}
        route={modalRoute}
        loading={modalLoading}
        onFindRoute={handleFindRoute}
        // Đoạn giữa 2 hoạt động chỉ có đúng 2 điểm, không có gì để chọn -> tìm đường luôn.
        autoFindRoute={mapModal?.kind === "leg"}
      />

      <ItemDetailModal
        open={Boolean(viewingItem)}
        item={viewingItem}
        unitName={viewingItem ? (unitNameByItemId.get(viewingItem.id) ?? null) : null}
        planName={plan?.name}
        onClose={() => setViewingItem(null)}
        onEdit={
          onEditItem
            ? (item) => {
                setViewingItem(null);
                onEditItem(item);
              }
            : undefined
        }
        onOpenLocation={setViewingLocation}
      />

      <LocationDetailModal
        open={Boolean(viewingLocation)}
        location={viewingLocation}
        onClose={() => setViewingLocation(null)}
      />
    </div>
  );
}

function SectionLabel({
  icon: Icon,
  children,
  action,
}: {
  icon?: LucideIcon;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-text-muted">
        {Icon && <Icon className="h-4 w-4" />}
        {children}
      </h2>
      {action}
    </div>
  );
}

export interface UnitTimelineCardProps {
  unit: Unit;
  index: number;
  color: UnitColor;
  items: Item[];
  /** Không truyền = ẩn nút "Sửa" (dùng cho trang preview công khai, chỉ-xem). */
  onEdit?: (unit: Unit) => void;
  /** Quãng đường đã tính cho chặng (null = chưa có/đang tính, không hiện badge). */
  route?: RouteResult | null;
  /** Không truyền = ẩn nút "Bản đồ" (dùng cho trang preview công khai, chỉ-xem). */
  onViewMap?: () => void;
  /** Truyền vào thì mỗi dòng hoạt động bấm được để mở modal chi tiết hoạt động. */
  onOpenItem?: (item: Item) => void;
  /** Bấm vào dòng "di chuyển" giữa 2 hoạt động -> xem đoạn đường giữa 2 địa điểm. */
  onViewLeg?: (from: ItemLocation, to: ItemLocation) => void;
}

export function UnitTimelineCard({
  unit,
  index,
  color,
  items,
  onEdit,
  route,
  onViewMap,
  onOpenItem,
  onViewLeg,
}: UnitTimelineCardProps) {
  const { t } = useTranslation("planDetail");
  const stats = unitStats(items, unit.break_minutes);
  const range = unitRange(unit);
  const rangeLabel = range ? formatDateTimeRange(range.start, range.end) : null;
  const schedule = computeItemSchedule(unit, items, unit.break_minutes);
  const rows = items.map((item, i) => {
    const scheduled = schedule[i];
    return {
      item,
      start: scheduled?.start ?? null,
      end: scheduled?.end ?? null,
      inferred: scheduled ? scheduled.inferred : true,
    };
  });
  const transitionLegs = itemTransitionLegs(items, route?.legs ?? []);
  const hasLocations = items.some((item) => item.locations?.length);

  return (
    <article className="surface relative overflow-hidden">
      <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${color.dot}`} />

      <header className="flex items-start gap-3.5 border-b border-border/40 px-5 py-4">
        <span
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-display text-[13px] font-bold text-white tnum ${color.solidChip}`}
        >
          {String(index + 1).padStart(2, "0")}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-[15px] font-bold">{unit.name}</h3>
            <div className="flex shrink-0 items-center gap-1">
              {hasLocations && onViewMap && (
                <button
                  type="button"
                  onClick={onViewMap}
                  className="flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs font-medium text-text-muted transition hover:bg-surface-elevated/60 hover:text-text-primary"
                >
                  <MapIcon className="h-3.5 w-3.5" />
                  {t("planDetail:overview.viewMap")}
                </button>
              )}
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(unit)}
                  className="flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs font-medium text-text-muted transition hover:bg-surface-elevated/60 hover:text-text-primary"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {t("planDetail:overview.edit")}
                </button>
              )}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {unit.unit_type && (
              <Badge tone="brand" size="sm">
                {unit.unit_type.name}
              </Badge>
            )}
            {rangeLabel ? (
              <Badge size="sm" icon={CalendarClock} numeric>
                {rangeLabel}
              </Badge>
            ) : (
              <Badge size="sm" icon={CalendarClock}>
                {t("planDetail:overview.notScheduled")}
              </Badge>
            )}
            <Badge size="sm" icon={Sparkles} tone="violet" numeric>
              {t("planDetail:timeline.itemsCount", { count: stats.itemCount })}
            </Badge>
            {stats.minutes > 0 && (
              <Badge size="sm" icon={Clock} numeric>
                {formatDuration(stats.minutes)}
              </Badge>
            )}
            {stats.cost > 0 && (
              <Badge size="sm" tone="emerald" icon={Wallet} numeric>
                {formatPrice(stats.cost)}
              </Badge>
            )}
            {route && route.distanceKm > 0.01 && (
              <Badge size="sm" icon={RouteIcon} numeric>
                {formatDistance(route.distanceKm * 1000)}
              </Badge>
            )}
          </div>

          {unit.description && (
            <p className="mt-2.5 text-sm leading-relaxed text-text-secondary">{unit.description}</p>
          )}
        </div>
      </header>

      {items.length === 0 ? (
        <p className="px-5 py-6 text-center text-xs text-text-muted">
          {t("planDetail:overview.unitEmpty")}
        </p>
      ) : (
        <ol className="divide-y divide-border/25">
          {rows.map(({ item, start, end, inferred }, rowIndex) => {
            // Đoạn di chuyển thật sự là "địa điểm cuối của hoạt động này -> địa điểm đầu
            // của hoạt động kế tiếp"; thiếu 1 trong 2 thì không có gì để vẽ đường.
            const legFrom = item.locations?.at(-1) ?? null;
            const legTo = rows[rowIndex + 1]?.item.locations?.[0] ?? null;

            return (
              <div key={item.id}>
                <ItemTimelineRow
                  item={item}
                  color={color}
                  start={start}
                  end={end}
                  inferred={inferred}
                  onOpen={onOpenItem}
                />
                {rowIndex < rows.length - 1 && (
                  <TransitionRow
                    breakMinutes={unit.break_minutes}
                    start={end}
                    leg={transitionLegs[rowIndex] ?? null}
                    onViewLeg={onViewLeg && legFrom && legTo ? () => onViewLeg(legFrom, legTo) : undefined}
                  />
                )}
              </div>
            );
          })}
        </ol>
      )}
    </article>
  );
}

export interface ItemTimelineRowProps {
  item: Item;
  color: UnitColor;
  start: Dayjs | null;
  end: Dayjs | null;
  inferred: boolean;
  /** Không truyền = dòng chỉ để đọc (trang preview công khai). */
  onOpen?: (item: Item) => void;
}

export function ItemTimelineRow({ item, color, start, end, inferred, onOpen }: ItemTimelineRowProps) {
  const duration = formatDuration(itemDurationMinutes(item));
  const gallery = item.locations?.find((l) => l.images?.length)?.images ?? [];

  return (
    <li
      role={onOpen ? "button" : undefined}
      tabIndex={onOpen ? 0 : undefined}
      onClick={onOpen ? () => onOpen(item) : undefined}
      onKeyDown={
        onOpen
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onOpen(item);
              }
            }
          : undefined
      }
      className={`group flex gap-4 px-5 py-3.5 transition hover:bg-surface-elevated/42 ${
        onOpen ? "cursor-pointer" : ""
      }`}
    >
      {/* Cột giờ + đường nối dọc tạo cảm giác timeline. */}
      <div className="flex w-[68px] shrink-0 flex-col items-end pt-0.5">
        {start && end ? (
          <>
            <span
              className={`font-mono text-[13px] font-medium tnum ${
                inferred ? "text-text-muted" : "text-text-secondary"
              }`}
            >
              {start.format("HH:mm")}
            </span>
            <span className="font-mono text-[11px] text-text-muted tnum">{end.format("HH:mm")}</span>
          </>
        ) : (
          <span className="text-[11px] text-text-muted/70">--:--</span>
        )}
      </div>

      <div className="relative flex flex-col items-center pt-1.5">
        <span
          className={`h-2 w-2 shrink-0 rounded-full ring-4 ring-surface ${
            inferred ? "bg-surface-elevated" : color.dot
          }`}
        />
        <span className="mt-1 w-px flex-1 bg-border/40" />
      </div>

      <div className={`min-w-0 flex-1 border-l-2 pl-3 ${inferred ? "border-border/40" : color.accentBorder}`}>
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-semibold text-text-primary transition-colors group-hover:text-primary">
            {item.name}
          </p>
          {item.price != null && Number(item.price) > 0 && (
            <span className="shrink-0 text-sm font-semibold text-text-secondary tnum">
              {formatPrice(item.price)}
            </span>
          )}
        </div>

        {item.locations?.length > 0 && (
          <p className="mt-1 flex items-start gap-1.5 text-xs text-text-secondary">
            <MapPin className="mt-px h-3.5 w-3.5 shrink-0 text-text-muted" />
            <span>{item.locations.map((l) => l.name).join(" → ")}</span>
          </p>
        )}

        {item.note && <p className="mt-1.5 text-xs leading-relaxed text-text-muted">{item.note}</p>}

        {duration && (
          <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-text-muted tnum">
            <Clock className="h-3 w-3" />
            {duration}
          </span>
        )}
      </div>

      {gallery.length > 0 && (
        <MediaPreview
          sources={gallery}
          className="hidden h-14 w-20 shrink-0 rounded-xl border border-border/10 transition duration-200 group-hover:shadow-card sm:block"
        />
      )}
    </li>
  );
}

interface TransitionRowProps {
  breakMinutes: number;
  start: Dayjs | null;
  /** Quãng đường tới hoạt động kế tiếp — null khi 1 trong 2 hoạt động chưa có địa điểm. */
  leg: RouteLeg | null;
  /** Có 2 đầu địa điểm thì cả dòng bấm được để xem đoạn đường trên bản đồ. */
  onViewLeg?: () => void;
}

function TransitionRow({ breakMinutes, start, leg, onViewLeg }: TransitionRowProps) {
  const { t } = useTranslation("planDetail");
  const showBreak = breakMinutes > 0 && Boolean(start);
  const showDistance = Boolean(leg && leg.distanceKm > 0.01);
  if (!showBreak && !showDistance) return null;

  const breakEnd = showBreak && start ? start.add(breakMinutes, "minute") : null;

  return (
    <li
      role={onViewLeg ? "button" : undefined}
      tabIndex={onViewLeg ? 0 : undefined}
      title={onViewLeg ? t("planDetail:overview.viewLegRoute") : undefined}
      onClick={
        onViewLeg
          ? (event) => {
              event.stopPropagation();
              onViewLeg();
            }
          : undefined
      }
      onKeyDown={
        onViewLeg
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onViewLeg();
              }
            }
          : undefined
      }
      className={`group/leg flex gap-4 px-5 py-2 transition hover:bg-surface-elevated/42 ${
        onViewLeg ? "cursor-pointer" : ""
      }`}
    >
      <div className="flex w-[68px] shrink-0 flex-col items-end pt-0.5">
        {start && breakEnd && (
          <>
            <span className="font-mono text-[11px] italic text-text-muted tnum">{start.format("HH:mm")}</span>
            <span className="font-mono text-[11px] italic text-text-muted tnum">{breakEnd.format("HH:mm")}</span>
          </>
        )}
      </div>

      <div className="relative flex flex-col items-center pt-1.5">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-surface-elevated" />
        <span className="mt-1 w-px flex-1 bg-border/40" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-text-muted">
          {showBreak && (
            <span className="italic">
              {t("planDetail:overview.breakMinutes", { count: breakMinutes })}
            </span>
          )}
          {showBreak && showDistance && <span className="text-text-muted/70">·</span>}
          {showDistance && leg && (
            <span className="inline-flex items-center gap-1">
              <RouteIcon className="h-3 w-3" />
              {formatDistance(leg.distanceKm * 1000)}
              {leg.durationMin != null && ` · ${formatDuration(leg.durationMin)}`}
            </span>
          )}
          {onViewLeg && (
            <span className="inline-flex items-center gap-1 text-primary transition group-hover/leg:underline">
              <MapIcon className="h-3 w-3" />
              {t("planDetail:overview.viewLegRoute")}
            </span>
          )}
        </p>
      </div>
    </li>
  );
}

export interface CostBreakdownProps {
  planUnits: Unit[];
  itemsByUnit: Map<Id, Item[]>;
  /** Tổng "Chi phí khác" của kế hoạch — hiện thêm 1 dòng riêng nếu > 0. */
  expensesCost?: number;
  total: number;
}

export function CostBreakdown({ planUnits, itemsByUnit, expensesCost = 0, total }: CostBreakdownProps) {
  const { t } = useTranslation("planDetail");
  const rows = planUnits
    .map((unit) => ({
      key: unit.id,
      label: unit.name,
      cost: unitStats(itemsByUnit.get(unit.id) ?? []).cost,
    }))
    .concat(
      expensesCost > 0
        ? [{ key: "expenses", label: t("planDetail:overview.otherExpenses"), cost: expensesCost }]
        : []
    )
    .filter((row) => row.cost > 0)
    .sort((a, b) => b.cost - a.cost);

  return (
    <section className="surface p-5">
      <SectionLabel icon={Wallet}>{t("planDetail:overview.costBreakdown")}</SectionLabel>

      {rows.length === 0 ? (
        <p className="mt-4 text-xs text-text-muted">{t("planDetail:overview.costBreakdownEmpty")}</p>
      ) : (
        <>
          <p className="mt-3 font-display text-2xl font-bold text-text-primary tnum">
            {formatPrice(total)}
          </p>
          <ul className="mt-4 space-y-3">
            {rows.map(({ key, label, cost }) => {
              const percent = total > 0 ? Math.round((cost / total) * 100) : 0;
              return (
                <li key={key}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2">
                    <span className="truncate text-xs font-medium text-text-secondary">{label}</span>
                    <span className="shrink-0 text-xs text-text-secondary tnum">
                      {formatPrice(cost)}
                      <span className="ml-1.5 text-text-muted">{percent}%</span>
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-secondary">
                    <div
                      className="h-full rounded-full !bg-[image:var(--gradient-brand)]"
                      style={{ width: `${Math.max(percent, 2)}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

export function VisitedLocations({
  locations,
  onOpenLocation,
}: {
  locations: VisitedLocation[];
  /** Truyền vào thì mỗi dòng bấm được để mở modal chi tiết địa điểm. */
  onOpenLocation?: (location: ItemLocation) => void;
}) {
  const { t } = useTranslation("planDetail");
  return (
    <section className="surface p-5">
      <SectionLabel icon={MapPin}>{t("planDetail:overview.visitedLocations")}</SectionLabel>

      {locations.length === 0 ? (
        <p className="mt-4 text-xs text-text-muted">{t("planDetail:overview.visitedLocationsEmpty")}</p>
      ) : (
        <ul className="mt-3.5 space-y-1">
          {locations.map((loc) => (
            <li key={loc.id}>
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
                className={`-mx-1.5 flex items-center gap-3 rounded-xl px-1.5 py-1.5 ${
                  onOpenLocation
                    ? "pressable cursor-pointer transition hover:bg-surface-elevated/72"
                    : ""
                }`}
              >
                {loc.images?.[0] ? (
                  <img
                    src={loc.images[0]}
                    alt=""
                    className="h-9 w-9 shrink-0 rounded-xl border border-border/10 object-cover"
                  />
                ) : (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-secondary/80 text-text-muted">
                    <MapPin className="h-4 w-4" />
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-sm text-text-secondary">{loc.name}</span>
                {loc.visits > 1 && (
                  <Badge size="sm" numeric>
                    {t("planDetail:overview.visitCount", { count: loc.visits })}
                  </Badge>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
