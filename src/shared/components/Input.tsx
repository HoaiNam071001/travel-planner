import { Input as AntInput } from "antd";

const inputClassName =
  "!rounded-xl !border-border/70 !bg-surface/90 !text-text-primary shadow-xs transition-all duration-200 placeholder:!text-text-muted hover:!border-border-hover focus-within:!border-primary/40 focus-within:!bg-surface-elevated";

// ⚠️ `className` phải đặt SAU `{...props}`: để trước thì `props.className` của chỗ gọi
// ghi đè nguyên cụm, mất sạch style design system (ô tìm kiếm trang Hoạt động/Địa điểm
// từng bị đúng lỗi này -> input trơ về giao diện antd mặc định).
export const TextArea = (props: React.ComponentProps<typeof AntInput.TextArea>) => (
  <AntInput.TextArea {...props} className={`${inputClassName} ${props.className ?? ""}`} />
);

export default function Input(props: React.ComponentProps<typeof AntInput>) {
  return <AntInput {...props} className={`${inputClassName} ${props.className ?? ""}`} />;
}
