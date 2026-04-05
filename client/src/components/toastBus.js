let toastId = 0;
let globalAddToast = null;

export function nextToastId() {
  toastId += 1;
  return toastId;
}

export function registerToastHandler(handler) {
  globalAddToast = handler;
}

export function unregisterToastHandler() {
  globalAddToast = null;
}

export function addToast(toast) {
  if (globalAddToast) {
    globalAddToast(toast);
  }
}
