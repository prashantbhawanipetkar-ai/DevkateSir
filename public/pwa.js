(function () {
  "use strict";

  var card = document.getElementById("install-card");
  var installButton = document.getElementById("install-app");
  var helpButton = document.getElementById("install-help");
  var closeButton = document.getElementById("install-close");
  var guide = document.getElementById("install-guide");
  var guideTitle = document.getElementById("install-guide-title");
  var guideText = document.getElementById("install-guide-text");

  // Register only on the public website. API routes are deliberately not cached.
  if ("serviceWorker" in navigator && location.pathname !== "/admin") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(function () {
        // The website still works normally when service workers are unavailable.
      });
    });
  }

  if (!card || !installButton || !helpButton || !closeButton) return;

  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var isInstalled = window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  var deferredPrompt = null;
  var dismissedUntil = 0;

  try {
    dismissedUntil = Number(localStorage.getItem("devkatte-install-dismissed-until") || 0);
  } catch (error) {}

  if (isInstalled || dismissedUntil > Date.now()) return;

  function showGuide(title, message) {
    guideTitle.textContent = title;
    guideText.textContent = message;
    guide.hidden = false;
  }

  if (isIOS) {
    installButton.textContent = "How to install";
    showGuide(
      "Install on iPhone or iPad",
      "In Safari, tap the Share button, scroll down and choose Add to Home Screen, then tap Add."
    );
  } else {
    installButton.textContent = "Install app";
    showGuide(
      "Add to your Android home screen",
      "Tap Install app when your browser offers it. Otherwise open Chrome's ⋮ menu and choose Install app or Add to Home screen."
    );
  }

  card.hidden = false;

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferredPrompt = event;
    installButton.textContent = "Install app";
    guide.hidden = true;
  });

  installButton.addEventListener("click", async function () {
    if (!deferredPrompt) {
      guide.hidden = !guide.hidden;
      return;
    }

    installButton.disabled = true;
    try {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
    } catch (error) {
      showGuide(
        "Install from your browser",
        "Open your browser menu and choose Install app or Add to Home screen."
      );
    } finally {
      installButton.disabled = false;
    }
  });

  helpButton.addEventListener("click", function () {
    if (isIOS) {
      showGuide(
        "Install on iPhone or iPad",
        "In Safari, tap the Share button, scroll down and choose Add to Home Screen, then tap Add."
      );
    } else {
      showGuide(
        "Install on Android",
        "In Chrome, tap Install app when prompted. You can also open the ⋮ menu and choose Install app or Add to Home screen."
      );
    }
  });

  closeButton.addEventListener("click", function () {
    card.hidden = true;
    try {
      localStorage.setItem("devkatte-install-dismissed-until", String(Date.now() + 14 * 24 * 60 * 60 * 1000));
    } catch (error) {}
  });

  window.addEventListener("appinstalled", function () {
    card.hidden = true;
    deferredPrompt = null;
    try { localStorage.removeItem("devkatte-install-dismissed-until"); } catch (error) {}
  });
})();
