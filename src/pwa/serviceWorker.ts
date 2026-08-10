/**
 * Đăng ký service worker ở tầng ứng dụng, KHÔNG gắn vào 1 component nào.
 *
 * Trước đây việc đăng ký nằm trong `PwaBanners`, mà component đó chỉ mount ở trang chủ và
 * trong layout đã đăng nhập -> vào thẳng `/login` (hay bất kỳ route nào khác) là service
 * worker không bao giờ được đăng ký, coi như mất sạch khả năng chạy offline. Ở đây gọi 1
 * lần từ `main.tsx`, còn UI chỉ đăng ký nhận thông báo "đã có bản mới".
 */

type UpdateListener = (waiting: ServiceWorker | null) => void;

const listeners = new Set<UpdateListener>();
let waitingWorker: ServiceWorker | null = null;
let started = false;

function setWaiting(worker: ServiceWorker | null) {
  waitingWorker = worker;
  for (const listener of listeners) listener(worker);
}

export function getWaitingWorker(): ServiceWorker | null {
  return waitingWorker;
}

export function subscribeToUpdates(listener: UpdateListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Cho SW đang chờ tiếp quản; `controllerchange` bên dưới sẽ tự tải lại trang. */
export function applyWaitingUpdate() {
  waitingWorker?.postMessage("SKIP_WAITING");
  setWaiting(null);
}

export function startServiceWorker() {
  if (started) return;
  started = true;

  if (!("serviceWorker" in navigator)) return;
  // Ở dev, Vite phục vụ từng module chưa bundle — để SW cache vào sẽ gây lẫn lộn khi sửa code.
  if (!import.meta.env.PROD) return;

  // Chỉ có bản đang chờ MỚI là bản cập nhật; lần cài đầu tiên (chưa có controller) thì
  // không có gì để báo cho người dùng cả.
  const trackWaiting = (registration: ServiceWorkerRegistration) => {
    if (registration.waiting && navigator.serviceWorker.controller) {
      setWaiting(registration.waiting);
    }
  };

  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  });

  window.addEventListener("load", () => {
    void navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        trackWaiting(registration);
        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed") trackWaiting(registration);
          });
        });
      })
      .catch(() => undefined);
  });
}
