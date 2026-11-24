/* Studio YONA Homepage YONASUN Hero Scene Controller
   Scoped strictly to index.html. Manages one-time entrance choreography,
   controlled smiling resting state (01_anticipation), expressive tap exchanges,
   visibility/offscreen cleanup, and asset fallback. */
(() => {
  const STAGE_SELECTOR = "[data-yonasun-stage]";
  const DEFAULT_EXPR = "smile";
  const EXPRESSIONS = ["smile", "happy", "laugh", "surprised", "wink"];
  const ASSET_BASE = "/assets/yonasun";
  const ASSET_FILES = {
    smile: "default_dot_smile.svg",
    happy: "42_neutral_smile.svg",
    laugh: "43_neutral_laugh.svg",
    surprised: "44_neutral_surprised.svg",
    wink: "48_neutral_wink.svg",
  };
  const REST_ROTATE = {
    yo: "-4deg",
    na: "6deg",
    sun: "-5deg",
  };

  function createYonaHeroScene(stage) {
    const actors = new Map();
    const timers = new Set();
    const activeAnimations = new Set();
    const listeners = [];
    const motionQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    let state = "idle"; // "entrance" | "idle" | "reacting" | "disposed"
    let hasPlayedEntrance = false;
    let observer = null;
    let resizeTimer = null;

    const setStageState = (next) => {
      state = next;
      stage.dataset.sceneState = next;
    };

    const isReducedMotion = () => Boolean(motionQuery && motionQuery.matches);

    const schedule = (fn, delayMs) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        if (state === "disposed") return;
        fn();
      }, delayMs);
      timers.add(id);
      return id;
    };

    const clearTimers = () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };

    const cancelAnimations = () => {
      activeAnimations.forEach((anim) => {
        try {
          anim.cancel();
        } catch {
          // Ignore already-finished animation cancellation errors.
        }
      });
      activeAnimations.clear();
      actors.forEach(({ body, shadow }) => {
        body.style.transform = "";
        body.style.opacity = "";
        if (shadow) {
          shadow.style.transform = "";
          shadow.style.opacity = "";
        }
      });
    };

    const runAnimation = (el, keyframes, options) => {
      if (!el || typeof el.animate !== "function" || isReducedMotion()) {
        return null;
      }
      const anim = el.animate(keyframes, options);
      activeAnimations.add(anim);
      const cleanup = () => {
        activeAnimations.delete(anim);
      };
      anim.addEventListener("finish", cleanup, { once: true });
      anim.addEventListener("cancel", cleanup, { once: true });
      return anim;
    };

    const setExpression = (actorName, expr) => {
      const entry = actors.get(actorName);
      if (!entry) return;
      if (expr !== DEFAULT_EXPR && !entry.ready.has(expr)) {
        entry.el.dataset.expr = DEFAULT_EXPR;
        return;
      }
      entry.el.dataset.expr = expr;
    };

    const resetAllNeutral = () => {
      clearTimers();
      cancelAnimations();
      actors.forEach((_, name) => setExpression(name, DEFAULT_EXPR));
      if (state !== "disposed") {
        setStageState("idle");
      }
    };

    const on = (target, type, handler, opts) => {
      target.addEventListener(type, handler, opts);
      listeners.push(() => target.removeEventListener(type, handler, opts));
    };

    // Register each character button and wire asset resilience + deferred expression preloading
    stage.querySelectorAll("[data-actor]").forEach((el) => {
      const name = el.dataset.actor;
      const body = el.querySelector(".hy-actor-body");
      const shadow = el.querySelector(".hy-actor-shadow");
      const baseImg = el.querySelector(`img[data-expr="${DEFAULT_EXPR}"]`);
      if (!name || !body || !baseImg) return;

      const entry = {
        name,
        el,
        body,
        shadow,
        ready: new Set([DEFAULT_EXPR]),
      };

      const markBroken = () => {
        el.dataset.assetError = "true";
        entry.ready.delete(DEFAULT_EXPR);
      };

      on(baseImg, "error", markBroken);
      if (baseImg.complete && baseImg.naturalWidth === 0) {
        markBroken();
      }

      actors.set(name, entry);

      // Attach secondary expression SVGs asynchronously outside cancellable motion timers
      const mountSecondaryExpressions = () => {
        if (state === "disposed" || el.dataset.assetError === "true") return;
        EXPRESSIONS.forEach((expr) => {
          if (expr === DEFAULT_EXPR) return;
          if (body.querySelector(`img[data-expr="${expr}"]`)) return;
          const img = document.createElement("img");
          img.className = "hy-art";
          img.dataset.expr = expr;
          img.alt = "";
          img.width = 512;
          img.height = 512;
          img.decoding = "async";
          img.src = `${ASSET_BASE}/${name}/${ASSET_FILES[expr]}`;
          on(img, "load", () => {
            if (img.naturalWidth > 0) {
              entry.ready.add(expr);
            }
          });
          on(img, "error", () => {
            entry.ready.delete(expr);
            img.remove();
          });
          body.appendChild(img);
        });
      };

      const preloadId = window.setTimeout(mountSecondaryExpressions, 40);
      listeners.push(() => window.clearTimeout(preloadId));

      on(el, "click", () => {
        triggerTapReaction(name);
      });
    });

    const playEntrance = () => {
      if (hasPlayedEntrance || state === "disposed") return;
      hasPlayedEntrance = true;

      if (isReducedMotion() || typeof Element.prototype.animate !== "function") {
        resetAllNeutral();
        return;
      }

      setStageState("entrance");

      const yo = actors.get("yo");
      const na = actors.get("na");
      const sun = actors.get("sun");

      // 0–380 ms: Yo peeks playfully UP & inward from the bottom-right corner
      if (yo) {
        runAnimation(
          yo.body,
          [
            { opacity: 0, transform: "translate3d(26px, 68px, 0) rotate(2deg) scale(0.96)", offset: 0 },
            { opacity: 1, transform: "translate3d(-4px, -12px, 0) rotate(-6.5deg) scale(1.015)", offset: 0.56 },
            { opacity: 1, transform: "translate3d(1px, 3px, 0) rotate(-3.2deg) scale(1)", offset: 0.82 },
            { opacity: 1, transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.yo}) scale(1)`, offset: 1 },
          ],
          { duration: 390, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }
        );
      }

      // 190–640 ms: Na pops playfully UP from behind the bottom-left hero horizon edge
      if (na) {
        runAnimation(
          na.body,
          [
            { opacity: 0, transform: "translate3d(0, 64px, 0) rotate(0deg) scale(0.96)", offset: 0 },
            { opacity: 1, transform: "translate3d(0, -10px, 0) rotate(7deg) scale(1.02)", offset: 0.58 },
            { opacity: 1, transform: "translate3d(0, 3px, 0) rotate(4deg) scale(0.99)", offset: 0.82 },
            { opacity: 1, transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.na}) scale(1)`, offset: 1 },
          ],
          { delay: 190, duration: 450, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }
        );
      }

      // 430–900 ms: Sun flutters/hops down onto the upper-right perch beside Studio YONA
      if (sun) {
        runAnimation(
          sun.body,
          [
            { opacity: 0, transform: "translate3d(26px, -30px, 0) rotate(8deg) scale(0.94)", offset: 0 },
            { opacity: 1, transform: "translate3d(4px, 6px, 0) rotate(-8deg) scale(1.03, 0.96)", offset: 0.56 },
            { opacity: 1, transform: "translate3d(-1px, -7px, 0) rotate(-3deg) scale(0.99, 1.02)", offset: 0.8 },
            { opacity: 1, transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.sun}) scale(1)`, offset: 1 },
          ],
          { delay: 430, duration: 470, easing: "cubic-bezier(0.24, 0.92, 0.34, 1)", fill: "backwards" }
        );
        if (sun.shadow) {
          runAnimation(
            sun.shadow,
            [
              { opacity: 0, transform: "scaleX(0.5)", offset: 0 },
              { opacity: 0.78, transform: "scaleX(1.08)", offset: 0.56 },
              { opacity: 0.48, transform: "scaleX(0.76)", offset: 0.8 },
              { opacity: 0.72, transform: "scaleX(1)", offset: 1 },
            ],
            { delay: 430, duration: 470, easing: "ease-out", fill: "backwards" }
          );
        }
      }

      // 900–1,340 ms: Welcome beat — Sun laughs on landing, Yo winks back, then all smile
      schedule(() => {
        if (state !== "entrance") return;
        setExpression("sun", "laugh");
        setExpression("yo", "wink");
        if (yo) {
          runAnimation(
            yo.body,
            [
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.yo})` },
              { transform: "translate3d(-3px, -5px, 0) rotate(-1.5deg)", offset: 0.4 },
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.yo})` },
            ],
            { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
          );
        }
      }, 900);

      schedule(() => {
        if (state !== "entrance") return;
        resetAllNeutral();
      }, 1340);
    };

    const triggerTapReaction = (actorName) => {
      if (state !== "idle") return;
      const primary = actors.get(actorName);
      if (!primary) return;

      setStageState("reacting");

      if (isReducedMotion()) {
        if (actorName === "yo") {
          setExpression("yo", "laugh");
          schedule(() => setExpression("na", "wink"), 160);
        } else if (actorName === "na") {
          setExpression("na", "laugh");
          schedule(() => setExpression("sun", "surprised"), 160);
        } else {
          setExpression("sun", "laugh");
          schedule(() => setExpression("yo", "surprised"), 160);
        }
        schedule(() => resetAllNeutral(), 820);
        return;
      }

      if (actorName === "yo") {
        // Yo pops up higher from the bottom-right rim laughing; Na pops up winking
        const na = actors.get("na");
        setExpression("yo", "laugh");
        runAnimation(
          primary.body,
          [
            { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.yo}) scale(1)`, offset: 0 },
            { transform: "translate3d(-6px, -24px, 0) rotate(-7.5deg) scale(1.02, 0.99)", offset: 0.34 },
            { transform: "translate3d(1px, 3px, 0) rotate(-2.8deg) scale(1.01, 0.985)", offset: 0.68 },
            { transform: "translate3d(-1px, -3px, 0) rotate(-4.5deg) scale(1)", offset: 0.85 },
            { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.yo}) scale(1)`, offset: 1 },
          ],
          { duration: 480, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );

        schedule(() => {
          if (state !== "reacting" || !na) return;
          setExpression("na", "wink");
          runAnimation(
            na.body,
            [
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.na})` },
              { transform: "translate3d(2px, -18px, 0) rotate(1deg)", offset: 0.36 },
              { transform: "translate3d(0, 2px, 0) rotate(6deg)", offset: 0.74 },
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.na})` },
            ],
            { duration: 460, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
          );
        }, 170);

        schedule(() => resetAllNeutral(), 1000);
        return;
      }

      if (actorName === "na") {
        // Na pops high up from behind the hero horizon laughing; Sun perks up surprised then smiles
        const sun = actors.get("sun");
        setExpression("na", "laugh");
        runAnimation(
          primary.body,
          [
            { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.na}) scale(1)`, offset: 0 },
            { transform: "translate3d(2px, -26px, 0) rotate(-2deg) scale(0.99, 1.03)", offset: 0.36 },
            { transform: "translate3d(0, 3px, 0) rotate(6.5deg) scale(1.02, 0.98)", offset: 0.72 },
            { transform: "translate3d(0, -3px, 0) rotate(4.2deg) scale(1)", offset: 0.87 },
            { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.na}) scale(1)`, offset: 1 },
          ],
          { duration: 500, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );

        schedule(() => {
          if (state !== "reacting" || !sun) return;
          setExpression("sun", "surprised");
          runAnimation(
            sun.body,
            [
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.sun}) scale(1)`, offset: 0 },
              { transform: "translate3d(-4px, -16px, 0) rotate(-10deg) scale(0.98, 1.03)", offset: 0.38 },
              { transform: "translate3d(0, 2px, 0) rotate(-3deg) scale(1.03, 0.97)", offset: 0.72 },
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.sun}) scale(1)`, offset: 1 },
            ],
            { duration: 460, easing: "cubic-bezier(0.24, 0.92, 0.34, 1)" }
          );
          if (sun.shadow) {
            runAnimation(
              sun.shadow,
              [
                { opacity: 0.72, transform: "scaleX(1)" },
                { opacity: 0.38, transform: "scaleX(0.68)", offset: 0.38 },
                { opacity: 0.72, transform: "scaleX(1)" },
              ],
              { duration: 460, easing: "ease-out" }
            );
          }
        }, 170);

        schedule(() => {
          if (state !== "reacting") return;
          setExpression("sun", "happy");
        }, 560);

        schedule(() => resetAllNeutral(), 1020);
        return;
      }

      // Tap Sun: joyful double-hop flutter beside Studio YONA; Yo looks up surprised then grins
      const yo = actors.get("yo");
      setExpression("sun", "laugh");
      runAnimation(
        primary.body,
        [
          { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.sun}) scale(1)`, offset: 0 },
          { transform: "translate3d(-4px, -22px, 0) rotate(-11deg) scale(0.97, 1.04)", offset: 0.32 },
          { transform: "translate3d(0, 2px, 0) rotate(-3deg) scale(1.03, 0.96)", offset: 0.58 },
          { transform: "translate3d(-2px, -10px, 0) rotate(-8deg) scale(0.99, 1.02)", offset: 0.78 },
          { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.sun}) scale(1)`, offset: 1 },
        ],
        { duration: 540, easing: "cubic-bezier(0.24, 0.92, 0.34, 1)" }
      );
      if (primary.shadow) {
        runAnimation(
          primary.shadow,
          [
            { opacity: 0.72, transform: "scaleX(1)" },
            { opacity: 0.32, transform: "scaleX(0.62)", offset: 0.32 },
            { opacity: 0.78, transform: "scaleX(1.06)", offset: 0.58 },
            { opacity: 0.48, transform: "scaleX(0.78)", offset: 0.78 },
            { opacity: 0.72, transform: "scaleX(1)" },
          ],
          { duration: 540, easing: "ease-out" }
        );
      }

      schedule(() => {
        if (state !== "reacting" || !yo) return;
        setExpression("yo", "surprised");
        runAnimation(
          yo.body,
          [
            { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.yo})` },
            { transform: "translate3d(2px, -8px, 0) rotate(2.4deg)", offset: 0.36 },
            { transform: "translate3d(-1px, 1px, 0) rotate(-0.6deg)", offset: 0.74 },
            { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.yo})` },
          ],
          { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      }, 180);

      schedule(() => {
        if (state !== "reacting") return;
        setExpression("yo", "happy");
      }, 580);

      schedule(() => resetAllNeutral(), 1020);
    };

    on(document, "visibilitychange", () => {
      if (document.hidden && (state === "entrance" || state === "reacting")) {
        resetAllNeutral();
      }
    });

    if (typeof window.IntersectionObserver === "function") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          if (!entry.isIntersecting && (state === "entrance" || state === "reacting")) {
            resetAllNeutral();
          }
        },
        { threshold: 0 }
      );
      observer.observe(stage);
    }

    on(window, "resize", () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      if (state === "entrance" || state === "reacting") {
        resetAllNeutral();
      }
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
      }, 120);
    });

    if (motionQuery && typeof motionQuery.addEventListener === "function") {
      on(motionQuery, "change", () => {
        if (isReducedMotion()) {
          resetAllNeutral();
        }
      });
    }

    const dispose = () => {
      clearTimers();
      cancelAnimations();
      if (resizeTimer) {
        window.clearTimeout(resizeTimer);
        resizeTimer = null;
      }
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      listeners.forEach((off) => off());
      listeners.length = 0;
      setStageState("disposed");
    };

    if (!document.hidden) {
      playEntrance();
    } else {
      hasPlayedEntrance = true;
      resetAllNeutral();
    }

    return {
      getState: () => state,
      hasPlayedEntrance: () => hasPlayedEntrance,
      trigger: triggerTapReaction,
      reset: resetAllNeutral,
      dispose,
    };
  }

  const init = () => {
    const stage = document.querySelector(STAGE_SELECTOR);
    if (!stage) return;
    if (window.__yonaHeroScene && typeof window.__yonaHeroScene.dispose === "function") {
      window.__yonaHeroScene.dispose();
    }
    window.__yonaHeroScene = createYonaHeroScene(stage);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
