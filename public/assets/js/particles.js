(function () {
  "use strict";

  const PARTICLES_CDN_URL =
    "https://cdn.jsdelivr.net/npm/tsparticles-slim@2.12.0/tsparticles.slim.bundle.min.js";

  // 視覚効果の縮減設定またはデータ節約モード時は読み込み自体をスキップ
  function shouldSkipParticles() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return true;
    }
    const connection = navigator.connection;
    if (connection && connection.saveData) {
      return true;
    }
    return false;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (window.tsParticles) {
        resolve();
        return;
      }
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  async function initParticles() {
    if (shouldSkipParticles()) {
      return;
    }

    try {
      const [response] = await Promise.all([
        fetch("/particles.json"),
        loadScript(PARTICLES_CDN_URL),
      ]);
      if (!response.ok || !window.tsParticles) {
        return;
      }

      const particlesConfig = await response.json();

      // モバイル幅では描画負荷を抑えるため粒子数を半減
      if (
        window.innerWidth < 768 &&
        particlesConfig.particles &&
        particlesConfig.particles.number
      ) {
        particlesConfig.particles.number.value = 28;
      }

      await window.tsParticles.load("particles-container", particlesConfig);
    } catch {
      // 背景装飾のため、読み込み失敗時は静かにフォールバック
    }
  }

  // LCP・初期描画完了後のアイドル時間に初期化を遅延させる
  function scheduleInit() {
    if (shouldSkipParticles()) {
      return;
    }
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(
        () => {
          initParticles();
        },
        { timeout: 2000 },
      );
    } else {
      window.setTimeout(initParticles, 1200);
    }
  }

  if (document.readyState === "complete") {
    scheduleInit();
  } else {
    window.addEventListener("load", scheduleInit, { once: true });
  }
})();
