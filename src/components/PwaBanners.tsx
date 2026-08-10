import { useEffect, useState, type ReactNode } from "react";
import { Download, RefreshCw, Share, WifiOff, X } from "lucide-react";
import { useTranslation } from "../i18n/useAppTranslation";
import Button from "../shared/components/Button";
import { useInstallPrompt, useOnlineStatus, useServiceWorker } from "../pwa/usePwa";

/**
 * Ba thông báo vòng đời PWA, xếp chồng ở đáy màn hình:
 * mất mạng / có bản build mới / mời cài app. Nằm trên thanh nav dưới của mobile
 * (`bottom-[...]` cộng thêm vùng an toàn của iPhone).
 */
export default function PwaBanners({
  aboveBottomNav = false,
}: {
  /** Bật ở trong app (có `BottomNav` cố định ở đáy) để banner không nằm đè lên thanh nav. */
  aboveBottomNav?: boolean;
}) {
  const { t } = useTranslation("common");
  const online = useOnlineStatus();
  const { updateReady, applyUpdate } = useServiceWorker();
  const { canInstall, showIosHint, install, dismiss } = useInstallPrompt();
  const [iosHintOpen, setIosHintOpen] = useState(false);

  // Chỉ mời cài trên iOS sau khi người dùng đã dùng thử một lúc, không chặn ngay lúc vào.
  useEffect(() => {
    if (!showIosHint) return;
    const timer = setTimeout(() => setIosHintOpen(true), 20_000);
    return () => clearTimeout(timer);
  }, [showIosHint]);

  const hasAny = !online || updateReady || canInstall || iosHintOpen;
  if (!hasAny) return null;

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-[1200] flex flex-col items-center gap-2 px-3 xl:bottom-6 ${
        aboveBottomNav
          ? "bottom-[calc(4.75rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(1rem+env(safe-area-inset-bottom))]"
      }`}
    >
      {!online && (
        <div className="pointer-events-auto flex animate-fade-up items-center gap-2 rounded-full border border-warning/30 bg-warning/12 px-4 py-2 text-xs font-semibold text-warning shadow-card backdrop-blur-xl">
          <WifiOff className="h-3.5 w-3.5" />
          {t("common:pwa.offline")}
        </div>
      )}

      {updateReady && (
        <BannerCard
          icon={<RefreshCw className="h-4 w-4" />}
          title={t("common:pwa.updateTitle")}
          body={t("common:pwa.updateBody")}
          action={
            <Button variant="primary" size="small" onClick={applyUpdate}>
              {t("common:pwa.update")}
            </Button>
          }
        />
      )}

      {canInstall && (
        <BannerCard
          icon={<Download className="h-4 w-4" />}
          title={t("common:pwa.installTitle")}
          body={t("common:pwa.installBody")}
          onDismiss={dismiss}
          action={
            <Button variant="primary" size="small" onClick={() => void install()}>
              {t("common:pwa.install")}
            </Button>
          }
        />
      )}

      {iosHintOpen && !canInstall && (
        <BannerCard
          icon={<Share className="h-4 w-4" />}
          title={t("common:pwa.iosTitle")}
          body={t("common:pwa.iosBody")}
          onDismiss={() => {
            setIosHintOpen(false);
            dismiss();
          }}
        />
      )}
    </div>
  );
}

function BannerCard({
  icon,
  title,
  body,
  action,
  onDismiss,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
  onDismiss?: () => void;
}) {
  const { t } = useTranslation("common");

  return (
    <div className="pointer-events-auto w-full max-w-md animate-fade-up rounded-2xl border border-border/60 bg-surface-elevated/95 p-3 shadow-pop backdrop-blur-xl">
      <div className="flex items-start gap-3">
        <span className="gradient-brand mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-text-primary">{title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">{body}</p>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={t("common:actions.close")}
            className="-mr-1 -mt-1 rounded-lg p-1.5 text-text-muted transition hover:bg-surface-secondary hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {action && <div className="mt-3 flex justify-end gap-2">{action}</div>}
    </div>
  );
}
