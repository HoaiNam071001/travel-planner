import { MouseSensor, TouchSensor, useSensor, useSensors } from "@dnd-kit/core";

/**
 * Bộ sensor dùng chung cho mọi chỗ kéo-thả bằng dnd-kit (lưới Hoạt động, DualListPicker,
 * Plan Builder).
 *
 * Vì sao KHÔNG dùng `PointerSensor`: pointer event gộp cả chuột lẫn chạm, nên trên điện
 * thoại mọi cú vuốt để cuộn danh sách đều bị hiểu thành bắt đầu kéo (hoặc ngược lại,
 * trình duyệt giành lấy gesture để cuộn và bắn `pointercancel` làm hỏng cú kéo). Cách
 * chuẩn là tách 2 sensor:
 * - Chuột: kéo ngay sau khi đi được 5px.
 * - Chạm: phải GIỮ 220ms mới vào chế độ kéo, nên vuốt nhanh vẫn cuộn trang bình thường;
 *   `tolerance` cho phép ngón tay rung nhẹ trong lúc giữ mà không huỷ.
 */
export function useDragSensors() {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } })
  );
}
