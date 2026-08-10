import { useEffect, useState } from "react";

/**
 * Theo dõi 1 media query từ JS. Chỉ dùng khi kích thước phải vào TÍNH TOÁN (vd bề rộng
 * cột nhãn của gantt tham gia công thức pixel↔thời gian) — còn lại thì ưu tiên breakpoint
 * của Tailwind ngay trong className.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window === "undefined" ? false : window.matchMedia(query).matches
  );

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);

  return matches;
}

/** Khớp với breakpoint `lg` của Tailwind (1024px). */
export function useIsCompact(): boolean {
  return useMediaQuery("(max-width: 1023px)");
}
