import { supabase } from "../lib/supabaseClient";
import { TABLES } from "../shared/constants/tables";
import { escapeLike } from "../shared/utils/escapeLike";
import type { Id, IsoDate, Plan } from "../shared/types/models";
import { assignUnitsToPlan, unassignUnitsFromPlan } from "./units.service";
import type { ListResult, PageResult, QueryResult, WriteResult } from "./types";

/** Danh sách nguồn của bộ lọc kế hoạch (`MultiSelectFilter`) — cuộn/tải thêm theo trang. */
export const PLANS_PAGE_SIZE = 10;

export interface PlanInput {
  name: string;
  description: string | null;
  start_date: IsoDate | null;
  end_date: IsoDate | null;
  /** `undefined` = không đụng tới quan hệ kế hoạch-chặng. */
  unitIds?: Id[];
}

export async function listPlans(): Promise<ListResult<Plan>> {
  return supabase.from(TABLES.PLANS).select("*").order("start_date", { ascending: true });
}

export async function getPlan(id: Id): Promise<QueryResult<Plan>> {
  return supabase.from(TABLES.PLANS).select("*").eq("id", id).single();
}

export interface ListPlansParams {
  /** Tìm theo tên (không phân biệt hoa thường), lọc ở tầng Postgres. */
  search?: string;
  offset?: number;
  limit?: number;
}

/** Kế hoạch có phân trang + tìm theo tên — dùng cho bộ lọc của trang Hoạt động. */
export async function listPlansPage({
  search = "",
  offset = 0,
  limit = PLANS_PAGE_SIZE,
}: ListPlansParams = {}): Promise<QueryResult<PageResult<Plan>>> {
  let query = supabase
    .from(TABLES.PLANS)
    .select("*", { count: "exact" })
    .order("start_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  const keyword = search.trim();
  if (keyword) query = query.ilike("name", `%${escapeLike(keyword)}%`);

  const { data, error, count } = await query;
  if (error) return { data: null, error };

  const total = count ?? 0;
  return { data: { rows: data ?? [], total, hasMore: offset + (data?.length ?? 0) < total }, error: null };
}

/**
 * Chỉ các kế hoạch được nêu tên — trang Hoạt động dùng để lấy nhãn "chặng nào của kế
 * hoạch nào" cho đúng những dòng đã tải, thay vì kéo cả bảng `plans` về.
 */
export async function listPlansByIds(ids: Id[]): Promise<ListResult<Plan>> {
  if (!ids.length) return { data: [], error: null };
  return supabase.from(TABLES.PLANS).select("*").in("id", ids);
}

export async function createPlan(input: PlanInput): Promise<QueryResult<Plan>> {
  const { data: plan, error } = await supabase
    .from(TABLES.PLANS)
    .insert({
      name: input.name,
      description: input.description,
      start_date: input.start_date,
      end_date: input.end_date,
    })
    .select()
    .single();
  if (error || !plan) return { data: null, error };

  const { error: assignError } = await assignUnitsToPlan(plan.id, input.unitIds ?? []);
  if (assignError) return { data: null, error: assignError };

  return { data: plan, error: null };
}

// `unitIds` để `undefined` (PlanFormModal chỉ sửa metadata — việc gán chặng làm ở
// tab "Xây dựng" của trang chi tiết kế hoạch) thì hàm không đụng tới quan hệ.
// `previousUnitIds` là danh sách chặng đang gắn với kế hoạch này TRƯỚC khi sửa.
export async function updatePlan(
  id: Id,
  input: PlanInput,
  previousUnitIds: Id[] = []
): Promise<QueryResult<Plan>> {
  const { data: plan, error } = await supabase
    .from(TABLES.PLANS)
    .update({
      name: input.name,
      description: input.description,
      start_date: input.start_date,
      end_date: input.end_date,
    })
    .eq("id", id)
    .select()
    .single();
  if (error || !plan) return { data: null, error };

  if (!input.unitIds) return { data: plan, error: null };

  const removedUnitIds = previousUnitIds.filter((unitId) => !input.unitIds?.includes(unitId));
  const { error: unassignError } = await unassignUnitsFromPlan(removedUnitIds);
  if (unassignError) return { data: null, error: unassignError };

  const { error: assignError } = await assignUnitsToPlan(id, input.unitIds);
  if (assignError) return { data: null, error: assignError };

  return { data: plan, error: null };
}

export async function deletePlan(id: Id): Promise<WriteResult> {
  return supabase.from(TABLES.PLANS).delete().eq("id", id);
}

/** Bật/tắt/đổi link xem trước công khai — tách riêng khỏi `PlanInput` vì không thuộc
 *  form metadata (`PlanFormModal`), chỉ đụng tới khi bấm nút "Chia sẻ". */
export async function setPlanShareToken(id: Id, token: string | null): Promise<WriteResult> {
  return supabase.from(TABLES.PLANS).update({ share_token: token }).eq("id", id);
}
