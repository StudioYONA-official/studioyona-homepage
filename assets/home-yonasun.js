/* Studio YONA Homepage YONASUN Hero Scene Controller
   Scoped strictly to index.html. Manages one-time entrance choreography,
   controlled smiling resting state (01_anticipation), expressive tap exchanges,
   visibility/offscreen cleanup, and asset fallback. */
(() => {
  const STAGE_SELECTOR = "[data-yonasun-stage]";
  const DEFAULT_EXPR = "smile";
  const EXPRESSIONS = ["smile", "happy", "laugh", "surprised", "wink"];
  const ASSET_BASE = "/assets/yonasun";
  const ASSET_VERSION = "20261125b";
  const ASSET_FILES = {
    smile: "default_dot_smile.svg",
    happy: "42_neutral_smile.svg",
    laugh: "43_neutral_laugh.svg",
    surprised: "44_neutral_surprised.svg",
    wink: "48_neutral_wink.svg",
  };
  const NOTE_SVGS = [
    `<svg viewBox="0 0 28 28" width="22" height="22" fill="none" aria-hidden="true"><path d="M11 20.5V7.5L21 5.2V17.8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="8.2" cy="20.8" rx="3.4" ry="2.5" transform="rotate(-18 8.2 20.8)" fill="currentColor"/><ellipse cx="18.2" cy="18.2" rx="3.4" ry="2.5" transform="rotate(-18 18.2 18.2)" fill="currentColor"/></svg>`,
    `<svg viewBox="0 0 24 28" width="19" height="22" fill="none" aria-hidden="true"><path d="M12.5 20.5V6.5C15.5 7 18.2 8.8 18.6 11.6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="9.2" cy="20.8" rx="3.6" ry="2.6" transform="rotate(-18 9.2 20.8)" fill="currentColor"/></svg>`,
  ];
  const REST_ROTATE = {
    yo: "-4deg",
    na: "6deg",
    sun: "-5deg",
  };

  function createYonaHeroScene(stage) {
    const actors = new Map();
    const timers = new Set();
    const activeAnimations = new Set();
    const activeNotes = new Set();
    const listeners = [];
    const motionQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    let state = "idle"; // "entrance" | "idle" | "reacting" | "disposed"
    let hasPlayedEntrance = false;
    let observer = null;
    let resizeTimer = null;
    let notesLayer = null;

    const getNotesLayer = () => {
      if (notesLayer && notesLayer.isConnected) return notesLayer;
      notesLayer = document.createElement("div");
      notesLayer.className = "hy-dance-notes";
      notesLayer.setAttribute("aria-hidden", "true");
      stage.appendChild(notesLayer);
      return notesLayer;
    };

    const clearNotes = () => {
      activeNotes.forEach((node) => node.remove());
      activeNotes.clear();
    };

    const spawnDanceNote = (actorEntry, { dx = 0, dy = 0, driftX = 12, glyph = 0, gold = false, duration = 1380 } = {}) => {
      if (!actorEntry || isReducedMotion() || state !== "reacting") return;
      const stageRect = stage.getBoundingClientRect();
      const actorRect = actorEntry.el.getBoundingClientRect();
      if (!stageRect.width || !actorRect.width) return;

      const note = document.createElement("span");
      note.className = gold ? "hy-dance-note is-gold" : "hy-dance-note";
      note.innerHTML = NOTE_SVGS[glyph % NOTE_SVGS.length];

      const leftPx = actorRect.left - stageRect.left + actorRect.width * 0.5 + dx;
      const topPx = actorRect.top - stageRect.top + actorRect.height * 0.12 + dy;
      note.style.left = `${Math.round(leftPx)}px`;
      note.style.top = `${Math.round(topPx)}px`;

      getNotesLayer().appendChild(note);
      activeNotes.add(note);

      const rotA = driftX >= 0 ? "10deg" : "-10deg";
      const rotB = driftX >= 0 ? "-7deg" : "7deg";
      const anim = runAnimation(
        note,
        [
          { opacity: 0, transform: "translate3d(-50%, 6px, 0) scale(0.55) rotate(-8deg)", offset: 0, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          { opacity: 0.92, transform: `translate3d(calc(-50% + ${Math.round(driftX * 0.4)}px), -16px, 0) scale(1.04) rotate(${rotA})`, offset: 0.22, easing: "cubic-bezier(0.37, 0, 0.63, 1)" },
          { opacity: 0.85, transform: `translate3d(calc(-50% + ${Math.round(driftX * 0.85)}px), -40px, 0) scale(0.98) rotate(${rotB})`, offset: 0.62, easing: "cubic-bezier(0.37, 0, 0.63, 1)" },
          { opacity: 0, transform: `translate3d(calc(-50% + ${Math.round(driftX * 1.15)}px), -64px, 0) scale(0.8) rotate(${rotA})`, offset: 1 },
        ],
        { duration, easing: "linear", fill: "forwards" }
      );
      if (anim) {
        anim.addEventListener("finish", () => {
          note.remove();
          activeNotes.delete(note);
        }, { once: true });
      } else {
        note.remove();
        activeNotes.delete(note);
      }
    };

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
      clearNotes();
      actors.forEach(({ body, shadow }) => {
        body.style.transform = "";
        body.style.opacity = "";
        if (shadow) {
          shadow.style.transform = "";
          shadow.style.opacity = "";
        }
      });
    };

    const runAnimation = (el, keyframes, options, keepUntilCancel = false) => {
      if (!el || typeof el.animate !== "function" || isReducedMotion()) {
        return null;
      }
      const anim = el.animate(keyframes, options);
      activeAnimations.add(anim);
      const cleanup = () => {
        activeAnimations.delete(anim);
      };
      if (!keepUntilCancel) {
        anim.addEventListener("finish", cleanup, { once: true });
      }
      anim.addEventListener("cancel", cleanup, { once: true });
      return anim;
    };

    const stopAnimation = (anim) => {
      if (!anim) return;
      activeAnimations.delete(anim);
      try {
        anim.cancel();
      } catch {
        // Ignore already-finished animation cancellation errors.
      }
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
          img.src = `${ASSET_BASE}/${name}/${ASSET_FILES[expr]}?v=${ASSET_VERSION}`;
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

      const yo = actors.get("yo");
      const na = actors.get("na");
      const sun = actors.get("sun");

      if (isReducedMotion()) {
        if (actorName === "sun") {
          primary.body.style.opacity = "0";
          setExpression("yo", "surprised");
          setExpression("na", "surprised");
          schedule(() => {
            if (state !== "reacting") return;
            primary.body.style.opacity = "1";
            setExpression("sun", "laugh");
            setExpression("yo", "laugh");
            setExpression("na", "laugh");
          }, 1100);
          schedule(() => resetAllNeutral(), 2300);
          return;
        }
        if (actorName === "na") {
          setExpression("na", "wink");
          schedule(() => {
            if (state !== "reacting") return;
            setExpression("sun", "laugh");
            setExpression("yo", "laugh");
          }, 320);
          schedule(() => resetAllNeutral(), 1800);
          return;
        }
        // Yo dance (reduced motion: happy closed-eye smile exchange)
        setExpression("yo", "happy");
        schedule(() => {
          if (state !== "reacting") return;
          setExpression("na", "happy");
          setExpression("sun", "happy");
        }, 360);
        schedule(() => resetAllNeutral(), 1900);
        return;
      }

      const SINE = "cubic-bezier(0.37, 0, 0.63, 1)";
      const SILK_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
      const ARC_IN = "cubic-bezier(0.45, 0.04, 0.82, 0.38)";

      if (actorName === "yo") {
        // Tap Yo: Yo closes eyes and sways in a smooth rhythmic dance;
        // Na joins IN PLACE (no rising up) and Sun floats along, with musical notes drifting upward.
        setExpression("yo", "happy");
        runAnimation(
          primary.body,
          [
            { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.yo}) scale(1)`, offset: 0, easing: SINE },
            { transform: "translate3d(-3px, 2px, 0) rotate(-6deg) scale(1.015, 0.985)", offset: 0.08, easing: SINE },
            { transform: "translate3d(-10px, -8px, 0) rotate(-12deg) scale(0.99, 1.015)", offset: 0.22, easing: SINE },
            { transform: "translate3d(1px, -2px, 0) rotate(-2deg) scale(1.01, 0.99)", offset: 0.34, easing: SINE },
            { transform: "translate3d(10px, -7px, 0) rotate(5.5deg) scale(0.99, 1.015)", offset: 0.48, easing: SINE },
            { transform: "translate3d(-1px, -2px, 0) rotate(-3.5deg) scale(1.01, 0.99)", offset: 0.6, easing: SINE },
            { transform: "translate3d(-9px, -8px, 0) rotate(-11.5deg) scale(0.99, 1.015)", offset: 0.74, easing: SINE },
            { transform: "translate3d(6px, -4px, 0) rotate(2.5deg) scale(1, 1.005)", offset: 0.87, easing: SILK_OUT },
            { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.yo}) scale(1)`, offset: 1 },
          ],
          { duration: 3000, easing: "linear" }
        );

        // Musical notes drifting gently above Yo, Na, and Sun
        schedule(() => spawnDanceNote(yo, { dx: -26, dy: 14, driftX: -14, glyph: 0, gold: false, duration: 1420 }), 140);
        schedule(() => spawnDanceNote(yo, { dx: 18, dy: 10, driftX: 16, glyph: 1, gold: true, duration: 1380 }), 860);
        schedule(() => spawnDanceNote(yo, { dx: -14, dy: 12, driftX: -12, glyph: 0, gold: false, duration: 1360 }), 1640);

        schedule(() => {
          if (state !== "reacting" || !na) return;
          setExpression("na", "happy");
          // Na sways in place (anchored at peeking depth, no rising up)
          runAnimation(
            na.body,
            [
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.na}) scale(1)`, offset: 0, easing: SINE },
              { transform: "translate3d(5px, 1px, 0) rotate(13deg) scale(1.015, 0.985)", offset: 0.16, easing: SINE },
              { transform: "translate3d(0, -2px, 0) rotate(6deg) scale(0.995, 1.01)", offset: 0.3, easing: SINE },
              { transform: "translate3d(-6px, 1px, 0) rotate(-2deg) scale(1.015, 0.985)", offset: 0.46, easing: SINE },
              { transform: "translate3d(0, -2px, 0) rotate(6deg) scale(0.995, 1.01)", offset: 0.6, easing: SINE },
              { transform: "translate3d(5px, 1px, 0) rotate(13deg) scale(1.015, 0.985)", offset: 0.76, easing: SINE },
              { transform: "translate3d(-3px, 0, 0) rotate(1.5deg) scale(1)", offset: 0.89, easing: SILK_OUT },
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.na}) scale(1)`, offset: 1 },
            ],
            { duration: 2480, easing: "linear" }
          );
          spawnDanceNote(na, { dx: 16, dy: 12, driftX: 14, glyph: 1, gold: false, duration: 1360 });
          schedule(() => spawnDanceNote(na, { dx: -14, dy: 14, driftX: -12, glyph: 0, gold: true, duration: 1340 }), 860);
        }, 520);

        schedule(() => {
          if (state !== "reacting" || !sun) return;
          setExpression("sun", "happy");
          runAnimation(
            sun.body,
            [
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.sun}) scale(1)`, offset: 0, easing: SINE },
              { transform: "translate3d(-10px, -8px, 0) rotate(-13deg) scale(0.99, 1.015)", offset: 0.19, easing: SINE },
              { transform: "translate3d(0, 2px, 0) rotate(-4deg) scale(1.015, 0.985)", offset: 0.34, easing: SINE },
              { transform: "translate3d(11px, -7px, 0) rotate(5deg) scale(0.99, 1.015)", offset: 0.51, easing: SINE },
              { transform: "translate3d(0, 2px, 0) rotate(-5deg) scale(1.015, 0.985)", offset: 0.66, easing: SINE },
              { transform: "translate3d(-9px, -8px, 0) rotate(-12deg) scale(0.99, 1.015)", offset: 0.82, easing: SILK_OUT },
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.sun}) scale(1)`, offset: 1 },
            ],
            { duration: 2260, easing: "linear" }
          );
          spawnDanceNote(sun, { dx: -12, dy: 2, driftX: -14, glyph: 0, gold: true, duration: 1320 });
          schedule(() => spawnDanceNote(sun, { dx: 14, dy: 4, driftX: 12, glyph: 1, gold: false, duration: 1280 }), 820);
        }, 760);

        schedule(() => resetAllNeutral(), 3320);
        return;
      }

      if (actorName === "na") {
        // Tap Na: Soft anticipation tuck -> warm fluid peek-up & wink -> cushioned settle; Sun & Yo chuckle warmly
        setExpression("na", "wink");
        runAnimation(
          primary.body,
          [
            { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.na}) scale(1)`, offset: 0, easing: SINE },
            { transform: "translate3d(0, 4px, 0) rotate(7.5deg) scale(1.02, 0.98)", offset: 0.12, easing: SILK_OUT },
            { transform: "translate3d(3px, -16px, 0) rotate(-1deg) scale(0.99, 1.02)", offset: 0.38, easing: SINE },
            { transform: "translate3d(4px, -13px, 0) rotate(0.5deg) scale(1)", offset: 0.68, easing: SINE },
            { transform: "translate3d(0, 2px, 0) rotate(6.8deg) scale(1.01, 0.99)", offset: 0.89, easing: SILK_OUT },
            { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.na}) scale(1)`, offset: 1 },
          ],
          { duration: 1460, easing: "linear" }
        );

        schedule(() => {
          if (state !== "reacting" || !sun) return;
          setExpression("sun", "laugh");
          runAnimation(
            sun.body,
            [
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.sun}) scale(1)`, offset: 0, easing: SINE },
              { transform: "translate3d(0, 3px, 0) rotate(-3.5deg) scale(1.02, 0.98)", offset: 0.12, easing: SINE },
              { transform: "translate3d(-3px, -11px, 0) rotate(-10deg) scale(0.99, 1.02)", offset: 0.32, easing: SINE },
              { transform: "translate3d(2px, -1px, 0) rotate(-2.5deg) scale(1.015, 0.985)", offset: 0.56, easing: SINE },
              { transform: "translate3d(-2px, -8px, 0) rotate(-8.5deg) scale(0.995, 1.015)", offset: 0.78, easing: SILK_OUT },
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.sun}) scale(1)`, offset: 1 },
            ],
            { duration: 1440, easing: "linear" }
          );
        }, 440);

        schedule(() => {
          if (state !== "reacting" || !yo) return;
          setExpression("yo", "laugh");
          runAnimation(
            yo.body,
            [
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.yo}) scale(1)`, offset: 0, easing: SINE },
              { transform: "translate3d(0, 3px, 0) rotate(-3deg) scale(1.015, 0.985)", offset: 0.12, easing: SINE },
              { transform: "translate3d(-4px, -13px, 0) rotate(-7.5deg) scale(0.995, 1.015)", offset: 0.34, easing: SINE },
              { transform: "translate3d(1px, -3px, 0) rotate(-2.5deg) scale(1.01, 0.99)", offset: 0.58, easing: SINE },
              { transform: "translate3d(-3px, -10px, 0) rotate(-6.5deg) scale(0.995, 1.01)", offset: 0.8, easing: SILK_OUT },
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.yo}) scale(1)`, offset: 1 },
            ],
            { duration: 1420, easing: "linear" }
          );
        }, 580);

        schedule(() => resetAllNeutral(), 2560);
        return;
      }

      // Tap Sun: Sun crouches softly, arcs gracefully upward out of frame ->
      // Yo & Na look surprised and glance around ->
      // Sun glides smoothly back in from the right in one fluid bird-swoop -> Yo & Na laugh warmly
      const clipHost = stage.closest("#home, .link-hub-hero") || stage;
      const clipRect = clipHost.getBoundingClientRect();
      const sunRect = primary.el.getBoundingClientRect();
      const flyUpY = -Math.max(190, Math.round(sunRect.bottom - clipRect.top + 56));
      const enterRightX = Math.max(240, Math.round(clipRect.right - sunRect.left + 60));

      setExpression("sun", "happy");
      const sunTakeoffAnim = runAnimation(
        primary.body,
        [
          { opacity: 1, transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.sun}) scale(1)`, offset: 0, easing: SINE },
          { opacity: 1, transform: "translate3d(2px, 8px, 0) rotate(-1.5deg) scale(1.045, 0.945)", offset: 0.2, easing: ARC_IN },
          { opacity: 1, transform: `translate3d(-5px, ${Math.round(flyUpY * 0.32)}px, 0) rotate(-9deg) scale(0.97, 1.035)`, offset: 0.52, easing: "ease-in" },
          { opacity: 0.95, transform: `translate3d(-12px, ${Math.round(flyUpY * 0.86)}px, 0) rotate(-14deg) scale(0.94)`, offset: 0.88, easing: "linear" },
          { opacity: 0, transform: `translate3d(-14px, ${flyUpY}px, 0) rotate(-16deg) scale(0.91)`, offset: 1 },
        ],
        { duration: 1080, easing: "linear", fill: "forwards" },
        true
      );

      let yoSurprisedAnim = null;
      let naSurprisedAnim = null;

      schedule(() => {
        if (state !== "reacting") return;
        if (yo) {
          setExpression("yo", "surprised");
          yoSurprisedAnim = runAnimation(
            yo.body,
            [
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.yo}) scale(1)`, offset: 0, easing: SILK_OUT },
              { transform: "translate3d(-2px, -11px, 0) rotate(0.5deg) scale(0.99, 1.015)", offset: 0.24, easing: SINE },
              { transform: "translate3d(-5px, -10px, 0) rotate(-6.5deg) scale(1)", offset: 0.56, easing: SINE },
              { transform: "translate3d(2px, -9px, 0) rotate(0deg) scale(1)", offset: 0.82, easing: SINE },
              { transform: "translate3d(0, -8px, 0) rotate(-3deg) scale(1)", offset: 1 },
            ],
            { duration: 1260, easing: "linear", fill: "forwards" },
            true
          );
        }
        if (na) {
          setExpression("na", "surprised");
          naSurprisedAnim = runAnimation(
            na.body,
            [
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.na}) scale(1)`, offset: 0, easing: SILK_OUT },
              { transform: "translate3d(2px, -11px, 0) rotate(0.5deg) scale(0.99, 1.015)", offset: 0.24, easing: SINE },
              { transform: "translate3d(5px, -10px, 0) rotate(9.5deg) scale(1)", offset: 0.56, easing: SINE },
              { transform: "translate3d(-2px, -9px, 0) rotate(2deg) scale(1)", offset: 0.82, easing: SINE },
              { transform: "translate3d(0, -8px, 0) rotate(5deg) scale(1)", offset: 1 },
            ],
            { duration: 1260, easing: "linear", fill: "forwards" },
            true
          );
        }
      }, 540);

      schedule(() => {
        if (state !== "reacting") return;
        stopAnimation(sunTakeoffAnim);
        setExpression("sun", "laugh");
        runAnimation(
          primary.body,
          [
            { opacity: 0, transform: `translate3d(${enterRightX}px, -22px, 0) rotate(-13deg) scale(0.94)`, offset: 0, easing: "linear" },
            { opacity: 1, transform: `translate3d(${Math.round(enterRightX * 0.88)}px, -20px, 0) rotate(-11deg) scale(0.98)`, offset: 0.1, easing: SINE },
            { opacity: 1, transform: `translate3d(${Math.round(enterRightX * 0.45)}px, 6px, 0) rotate(-7deg) scale(1.01, 0.99)`, offset: 0.48, easing: SILK_OUT },
            { opacity: 1, transform: "translate3d(-7px, -7px, 0) rotate(-2deg) scale(0.995, 1.015)", offset: 0.78, easing: SINE },
            { opacity: 1, transform: "translate3d(1px, 2px, 0) rotate(-5.8deg) scale(1.01, 0.99)", offset: 0.91, easing: SILK_OUT },
            { opacity: 1, transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.sun}) scale(1)`, offset: 1 },
          ],
          { duration: 1420, easing: "linear" }
        );
      }, 1680);

      schedule(() => {
        if (state !== "reacting") return;
        stopAnimation(yoSurprisedAnim);
        stopAnimation(naSurprisedAnim);
        if (yo) {
          setExpression("yo", "laugh");
          runAnimation(
            yo.body,
            [
              { transform: "translate3d(0, -8px, 0) rotate(-3deg) scale(1)", offset: 0, easing: SINE },
              { transform: "translate3d(-4px, -16px, 0) rotate(-7deg) scale(0.995, 1.015)", offset: 0.3, easing: SINE },
              { transform: "translate3d(1px, -5px, 0) rotate(-2.5deg) scale(1.01, 0.99)", offset: 0.56, easing: SINE },
              { transform: "translate3d(-2px, -11px, 0) rotate(-6deg) scale(0.995, 1.01)", offset: 0.78, easing: SILK_OUT },
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.yo}) scale(1)`, offset: 1 },
            ],
            { duration: 1180, easing: "linear" }
          );
        }
        if (na) {
          setExpression("na", "laugh");
          runAnimation(
            na.body,
            [
              { transform: "translate3d(0, -8px, 0) rotate(5deg) scale(1)", offset: 0, easing: SINE },
              { transform: "translate3d(3px, -16px, 0) rotate(1.5deg) scale(0.995, 1.015)", offset: 0.3, easing: SINE },
              { transform: "translate3d(-1px, -5px, 0) rotate(6.8deg) scale(1.01, 0.99)", offset: 0.56, easing: SINE },
              { transform: "translate3d(2px, -11px, 0) rotate(2.5deg) scale(0.995, 1.01)", offset: 0.78, easing: SILK_OUT },
              { transform: `translate3d(0, 0, 0) rotate(${REST_ROTATE.na}) scale(1)`, offset: 1 },
            ],
            { duration: 1180, easing: "linear" }
          );
        }
      }, 2720);

      schedule(() => resetAllNeutral(), 4020);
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
