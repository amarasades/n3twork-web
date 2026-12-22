// Scope the worker to this site, even when first opened on an app page.
if ("serviceWorker" in navigator && window.isSecureContext && location.protocol !== "file:") {
  const script = new URL("sw.js", document.currentScript.src);
  navigator.serviceWorker.register(script).catch(() => {});
}
