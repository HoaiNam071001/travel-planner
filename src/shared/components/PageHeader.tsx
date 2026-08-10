import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import Card from "./Card";

export interface PageHeaderProps {
  icon?: LucideIcon;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}

export default function PageHeader({
  icon: Icon,
  title,
  subtitle,
  actions,
  children,
}: PageHeaderProps) {
  return (
    <Card className="relative mb-5 overflow-hidden p-4 sm:p-6" elevated>
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgb(var(--color-primary)/0.1),transparent_36%),radial-gradient(circle_at_top_right,rgb(var(--color-accent)/0.07),transparent_30%)]"
      />
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
            {Icon && (
              <div className="gradient-brand flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-xs">
                <Icon className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="truncate text-[18px] font-bold leading-tight text-text-primary sm:text-[19px]">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 line-clamp-2 max-w-2xl text-[13px] leading-6 text-text-secondary sm:line-clamp-none">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {/* Ở mobile nút hành động xuống hàng và chiếm hết chiều ngang cho dễ bấm. */}
          {actions && (
            <div className="flex w-full items-center gap-2 [&>*]:flex-1 sm:w-auto sm:[&>*]:flex-none">
              {actions}
            </div>
          )}
        </div>

        {children && <div className="mt-4">{children}</div>}
      </div>
    </Card>
  );
}
