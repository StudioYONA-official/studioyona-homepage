# 2026-11-24 Worklog — Studio YONA Homepage YONASUN Redesign

## Goal & Scope

- Implement the Studio YONA homepage redesign in an isolated worktree (`/Users/Captain/Projects/VibeCoding/Homepage-wt-yonasun-hero-20261124`, branch `feat/yonasun-homepage-redesign` from `9e32561`) based on `/Users/Captain/Projects/VibeCoding/thread/docs/2026-11-24-yona-homepage-antigravity-handoff.md`.
- Deliver one warm, playful YONASUN interactive hero scene followed by clean, intuitive app and studio information while keeping the buildless HTML/CSS/JS architecture, preserving all current KO/EN copy, links, notices, and leaving shared pages untouched.
- No commit, merge, push, PR, GitHub Actions trigger, or deployment performed (held for user review).

## Changed Files

- `index.html` — Reordered homepage IA (Header → Hero + YONASUN stage → `#apps` → `#about` → `#support`/`#contact` → Footer), added `home-yonasun` body hook and homepage-only stylesheet/script references, preserved existing KO/EN copy, policy notice (`notice2612`), mobile menu, and all 46 internal links + store links verbatim.
- `assets/home-yonasun.css` — Homepage-only stylesheet scoped strictly to `body.home-page.home-yonasun` (warm paper palette, restrained `#ffcd00` Sun-yellow hero CTA, grounded YONASUN stage, featured EDSN Frame spotlight + 2-column open hairline app index, warm paper About band, split Support/Contact band, harmonized policy notice, responsive layouts down to 360px).
- `assets/home-yonasun.js` — Homepage-only scene controller (`window.__yonaHeroScene`) with explicit state machine (`entrance` → `idle` → `reacting` → `idle`), spring-settled one-time entrance choreography (0–1,300 ms prototype timings), non-queuing tap exchanges for Yo/Na/Sun, `IntersectionObserver` / `visibilitychange` / `resize` cleanup, `prefers-reduced-motion: reduce` support, asset-error fallback, and `dispose()`.
- `assets/yonasun/{yo,na,sun}/{41_neutral_calm,42_neutral_smile,44_neutral_surprised}.svg` — 9 unmodified web-derivative SVGs copied from the approved 2026-10-23 canonical YONASUN package.
- `docs/design.md` — Added Section 8 documenting the scoped homepage adaptation and material sheet.
- `docs/worklog-2026-11-24-yonasun-homepage.md` — This worklog.

`assets/site.css` and `assets/site.js` were intentionally left unmodified so shared pages have zero regression surface.

## Canonical Asset Provenance

Source directory (preserved unmodified):
`/Users/Captain/Projects/Design/YONASUN/정본자산/2026-10-23/05_개별자산_표정동작_150종/assets/`

| Derivative path | Source file | Size | SHA-256 (prefix 16) |
| --- | --- | ---: | --- |
| `assets/yonasun/yo/41_neutral_calm.svg` | `dog/svg/41_neutral_calm.svg` | 12,109 B | `e69117b4587a2a1c` |
| `assets/yonasun/yo/42_neutral_smile.svg` | `dog/svg/42_neutral_smile.svg` | 12,296 B | `5247ebe14abbaf49` |
| `assets/yonasun/yo/44_neutral_surprised.svg` | `dog/svg/44_neutral_surprised.svg` | 12,060 B | `80fddb559e622ec8` |
| `assets/yonasun/na/41_neutral_calm.svg` | `cat/svg/41_neutral_calm.svg` | 2,262 B | `a9f38d0ed8e6298b` |
| `assets/yonasun/na/42_neutral_smile.svg` | `cat/svg/42_neutral_smile.svg` | 2,449 B | `aea870d7fd226d00` |
| `assets/yonasun/na/44_neutral_surprised.svg` | `cat/svg/44_neutral_surprised.svg` | 2,250 B | `dd54f29a7404955a` |
| `assets/yonasun/sun/41_neutral_calm.svg` | `parrot/svg/41_neutral_calm.svg` | 2,476 B | `8c56d3425b9794a1` |
| `assets/yonasun/sun/42_neutral_smile.svg` | `parrot/svg/42_neutral_smile.svg` | 2,727 B | `827d58a5f6d852ac` |
| `assets/yonasun/sun/44_neutral_surprised.svg` | `parrot/svg/44_neutral_surprised.svg` | 2,588 B | `d94935b8e3207c17` |

Total across all 9 SVGs: 45,217 B uncompressed (initial first-paint set of 3 neutral SVGs: 16,847 B).

## Verification Summary

### Static Checks
- Confirmed canonical SVG byte-for-byte copy via SHA-256 and verified no edits to original character files, `thread` repo, or `main` checkout.
- Confirmed `assets/site.css` and `assets/site.js` untouched.
- Confirmed all 46 internal `href="/..."` routes return HTTP 200 on `http://127.0.0.1:8128/`.

### Browser & Runtime Verification
- Initial desktop check ran in Aside Browser; switched to Playwright for true mobile viewport emulation (`390×844`, `360×800`), request interception, reduced-motion emulation, and motion frame capture because Aside Browser kept the layout viewport at 1425px on `setViewportSize`.
- **Viewports & Bilingual**: Verified Desktop `1440×900` (KO/EN), Mobile `390×844` (KO + menu open/close), Narrow Mobile `360×800` (KO/EN) — zero horizontal overflow, zero console/page errors, above-the-fold hero copy + primary CTA + YONASUN stage visible across all widths, all 7 app icons loaded in original color.
- **Motion & Interaction**: Recorded 57 sequential frames (assembled into `hero-entrance-and-taps.gif`) + mid-reaction stage stills for entrance (0–1,300 ms) and each tap pair (Yo→Na, Na→Sun, Sun→Yo).
- **Stress & Lifecycle**:
  - Rapid taps (12 clicks across actors in ~360 ms): ignored overlaps while `reacting`, settled cleanly to `idle`/`calm` with `lingeringAnims: 0` and empty inline transforms.
  - Scroll away & back: active reaction cancelled offscreen; returning did not replay entrance (`hasPlayedEntrance: true`, `anims: 0`).
  - `visibilitychange` (hidden → visible) & viewport resize (`1440 → 960 → 390`): cancelled active motion cleanly to `idle`/`calm`, no backlog replay.
  - `prefers-reduced-motion: reduce`: caught and fixed a timer bug where `clearTimers()` cancelled the 40 ms secondary-expression preload; re-verified immediate settled neutral mount (`anims: 0`) and motion-free expression-only tap swap (`yo: smile`, `na: surprised`) returning cleanly to `calm`.
- **Failure Resilience**:
  - Blocked `home-yonasun.js`: stage kept `332px` height, all 3 neutral SVGs rendered (`naturalWidth: 512`), hero text & `#apps` CTA immediately visible (`opacity: 1`).
  - Forced HTTP 404 on `/assets/yonasun/**`: actors set `data-asset-error="true"` and hid broken `<img>` icons (`display: none`), stage height remained `332px`, zero `pageerror`, navigation intact.
- **Shared-Page Regressions**: Checked `/go/`, `/about/`, `/ko/apps/edsn-frame/`, `/ko/apps/veruma/` on `1440×900` and `390×844` — `home-yonasun.css`/`js` not loaded, zero overflow, zero errors.
- **Baseline (`8126`) vs Redesign (`8128`) Load Comparison (`1440×900`)**:
  - Baseline: 11 requests, 4,039,024 B transferred, DOMContentLoaded 10 ms, Load 15 ms, FCP 72 ms.
  - Redesign: 25 requests, 4,226,770 B transferred (+188 KB incl. 9 SVGs + scoped CSS/JS + higher-positioned app icons), DOMContentLoaded 11 ms, Load 14 ms, FCP 72 ms.

## 2026-11-24 Iteration 2 — Creative Living-Poster Hero & Smiling Default

In response to user feedback ("의미 없이 도열되어 있네. 히어로 섹션의 느낌이 물씬 나게 창의적으로 활용해줘. 기본 표정은 입이 웃고 있는 걸로 하고"):

- Replaced the side-boxed horizontal trio lineup with a full-bleed warm sunlit editorial poster hero (`#home` / `.hy-poster`):
  - Centered `Studio YONA` display typography and primary `#apps` CTA in clear focal space.
  - **Sun** perched high upper-right inside a soft `#ffcd00` sunlight glow looking left at `Studio YONA`.
  - **Na** peeking playfully up from behind the bottom-left hero horizon edge (popping higher out from behind the sill on hover/tap).
  - **Yo** anchored in large foreground scale at bottom-right facing inward toward the CTA and Na.
  - Responsive mobile (`390×844`, `360×800`) preserves the exact three-level triangle composition below the centered hero copy above the fold.
- Switched default resting expression from `41_neutral_calm` to canonical `01_anticipation` (bright open eyes + smiling mouth) and added `43_neutral_laugh` and `48_neutral_wink` alongside `42_neutral_smile` and `44_neutral_surprised` for richer entrance and tap exchanges (Yo→Na wink, Na→Sun surprised/happy, Sun→Yo surprised/happy).
- Re-verified Desktop `1440×900` (KO/EN), Laptop `1024×768`, Mobile `390×844`, Narrow `360×800` (KO/EN), rapid taps, reduced motion, and refreshed motion recording (`review-v2`).

## 2026-11-24 Iteration 3 — Tighter PC Framing, Lower Hero Height, Plain Dot Eyes & Peeking Yo/Na

In response to user feedback ("PC 화면 기준으로 각 캐릭터의 간격이 너무 넓고, 캐릭터가 있는 곳의 레이아웃이 너무 높아. 그리고 요나썬 눈이 정본에서도 반짝여? 혹시라도 그러면 안 반짝이는 점눈으로 수정해줘. 요와 나의 몸은 전체가 보이진 않게 해줘. 옆이나 아래서 빼꼼한 느낌으로 해줘"):

- Created `assets/yonasun/{yo,na,sun}/default_dot_smile.svg` web derivatives combining canonical `41_neutral_calm` body + plain non-sparkling solid dot eyes with canonical `42_neutral_smile` smiling mouth / cheerful open beak (canonical originals untouched; identical body serialization across 41–50 eliminates any swap jitter).
- Reduced desktop hero height to ~424px (`min-height: clamp(390px, 47svh, 456px)`) and tightened poster framing to `max-width: 920px` so Sun, Na, and Yo cluster closely around `Studio YONA` and `#apps` peeks prominently above the fold.
- Tucked both **Na** (bottom-left, `bottom: -66px`) and **Yo** (bottom-right, `bottom: -94px`) cleanly behind the hero bottom edge (`overflow: clip`) so their lower bodies stay hidden at rest and pop higher up on hover/tap.
- Caught and fixed an internal scroll-container bug where clicking peeking buttons scrolled `overflow: hidden` `#home` vertically; switching to `overflow: clip` eliminated the shift completely.

## 2026-11-24 Iteration 4 — App Order Sync & Official Links Hub (`/go/`) YONASUN Hero

- Synced homepage `#apps` list order (KO & EN) to match `/go/`: EDSN Frame → 영리하다 (EverScene) → Veruma → Spark Catcher → 탐정의 녹음기 (Detective's Recorder) → 까꿍캠 (Peekaboo Cam) → 만다라나 (Mandarana).
- Extended the YONASUN peeking hero composition to `/go/` (`go/index.html`, scoped under `body.link-hub-page.link-hub-yonasun` in `assets/home-yonasun.css`, reusing `assets/home-yonasun.js` with zero JS duplication and zero changes to `assets/site.css` / `assets/site.js`).
- Replaced the legacy dark card + overlapping app-icon fan on `/go/` with a compact warm sunlit paper card (`276px` desktop height, `overflow: clip`) featuring Yo & Na peeking over the bottom rim and Sun floating upper-right with plain dot-eye smiling resting faces (`default_dot_smile.svg`) and full tap exchanges.
- Verified `/go/` in Playwright across Desktop `1440×900` (KO/EN), Tablet `700×900`, Mobile `390×844` (KO), Narrow `360×800` (EN), tap exchanges (`yo→na`, `na→sun`), rapid-tap guard, `heroScrollTop === 0`, `overflowX === false`, zero console/page errors, and zero regressions on `/`.

## Visual Decisions Pending User Review

1. **Primary hero CTA color**: Sun yellow (`#ffcd00`) with `#050505` outline & offset ink shadow vs dark ink (`#161513`) pill.
2. **Hero motion tempo & tap pairings**: Prototype timings (0–1,300 ms entrance; Yo→Na, Na→Sun, Sun→Yo tap reactions ~980–1,000 ms) — ready to tune speed, bounce amplitude, or pairings after live preview.
3. **App list presentation**: Featured spotlight for EDSN Frame + 2-column hairline index with app icons only (vs adding app screenshots).
