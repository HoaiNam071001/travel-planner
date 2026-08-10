import { useCallback, useEffect, useState } from "react";
import { applyWaitingUpdate, getWaitingWorker, subscribeToUpdates } from "./serviceWorker";

/**
 * `beforeinstallprompt` chưa có trong lib DOM của TypeScript nên phải tự khai báo
 * (dự án cấm dùng `any`).
 */
export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt: () => Promise<void>;
}

const INSTALL_DISMISSED_KEY = "travel-planner-install-dismissed";

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  // iOS Safari dùng `navigator.standalone` thay vì display-mode.
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone;
  return window.matchMedia("(display-mode: standalone)").matches || iosStandalone === true;
}

export function isIos(): boolean {
  if (typeof window === "undefined") return false;
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

/** Bắt sự kiện cài đặt của Chrome/Edge/Android để tự hiện lời mời cài trong app. */
export function useInstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() => isStandalone());
  const [dismissed, setDismissed] = useState(
    () => typeof window !== "undefined" && window.localStorage.getItem(INSTALL_DISMISSED_KEY) === "1"
  );

  useEffect(() => {
    function onBeforeInstall(event: Event) {
      event.preventDefault(); // chặn thanh mời cài mặc định để tự hiện đúng lúc
      setDeferred(event as BeforeInstallPromptEvent);
    }
    function onInstalled() {
      setInstalled(true);
      setDeferred(null);
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const dismiss = useCallback(() => {
    setDismissed(true);
    window.localStorage.setItem(INSTALL_DISMISSED_KEY, "1");
  }, []);

  const install = useCallback(async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    setDeferred(null);
    // Từ chối 1 lần thì thôi không mời lại, tránh làm phiền mỗi lần mở app.
    if (choice.outcome === "dismissed") dismiss();
  }, [deferred, dismiss]);

  return {
    canInstall: Boolean(deferred) && !installed && !dismissed,
    /** iOS không có API cài — chỉ hướng dẫn thao tác thủ công. */
    showIosHint: isIos() && !installed && !dismissed && !isStandalone(),
    installed,
    install,
    dismiss,
  };
}

/** Theo dõi "đã có bản build mới đang chờ" — việc đăng ký SW do `serviceWorker.ts` lo. */
export function useServiceWorker() {
  const [updateReady, setUpdateReady] = useState(() => Boolean(getWaitingWorker()));

  useEffect(() => subscribeToUpdates((waiting) => setUpdateReady(Boolean(waiting))), []);

  const applyUpdate = useCallback(() => {
    applyWaitingUpdate();
    setUpdateReady(false);
  }, []);

  return { updateReady, applyUpdate };
}

/** Trạng thái online/offline để báo cho người dùng biết vì sao dữ liệu không tải được. */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  return online;
}
