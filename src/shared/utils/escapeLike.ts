/**
 * `%` và `_` là ký tự đại diện của LIKE/ILIKE nên phải escape để tìm đúng chữ user gõ
 * (gõ "50%" mà không escape thì thành "khớp mọi chuỗi bắt đầu bằng 50").
 * Mọi service dùng `.ilike(...)` đều phải đi qua đây.
 */
export function escapeLike(keyword: string): string {
  return keyword.replace(/[\\%_]/g, (char) => `\\${char}`);
}
