import type { PostgrestError } from "@supabase/supabase-js";

// Mọi service trả về cùng một hình dạng `{ data, error }` như supabase-js để các
// trang xử lý lỗi theo một cách duy nhất.

export type ServiceError = PostgrestError | Error;

export interface QueryResult<T> {
  data: T | null;
  error: ServiceError | null;
}

export interface ListResult<T> {
  data: T[] | null;
  error: ServiceError | null;
}

export interface WriteResult {
  error: ServiceError | null;
}

/**
 * 1 trang dữ liệu — hình dạng chung cho mọi danh sách có phân trang / "tải thêm"
 * (địa điểm, hoạt động, và các danh sách nguồn của bộ lọc kế hoạch/chặng).
 */
export interface PageResult<T> {
  rows: T[];
  /** Tổng số bản ghi khớp bộ lọc (không phải số dòng của trang này). */
  total: number;
  hasMore: boolean;
}
