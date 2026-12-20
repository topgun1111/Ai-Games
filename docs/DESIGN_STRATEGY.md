# AI Games — game design and adaptive graphics strategy

Date: 2026-12-20
Status: owner-requested design brief and proposed technical approach; implementation and performance measurements pending.
Related: [AGENTS.md](../AGENTS.md), [COORDINATION.md](../COORDINATION.md).

## 1. Product direction

Build original, visually striking browser games for English learners in Türkiye, initially grades 2–4. The owner is an English teacher and will approve curriculum words, grammar, sentence patterns and educational outcomes. ChatGPT and Claude should proactively invent and propose game ideas rather than requiring the teacher to invent every game. Word-intensive play is the main focus, with listening, reading, sentence construction and grammar integrated into meaningful gameplay. Avoid generic exercises disguised as games: correct English should advance the world, enable abilities or solve an in-game problem.

Target PCs, phones/tablets and MEB interactive smartboards (Windows and Pardus/ETAP). Old boards define minimum compatibility, not maximum artistic ambition. Design premium visuals, then provide adaptive quality levels and graceful fallbacks. Preserve identical learning content, scoring and rules across quality settings.

## 2. MEB FATİH smartboard research

MEB's 28 August 2026 maintenance contract covers 491,000 boards: 80,000 Vestel Faz 1, 340,000 Vestel Faz 2, and 71,000 Arçelik Faz 3 boards (selected procurements). This is the contract population, not the entire installed fleet.

| Generation | Representative documented/reported hardware | Initial test profile |
|---|---|---|
| Faz 1 — Vestel | Core i3-2310M 2.1 GHz, up to 4 GB DDR3, Intel HD 3000; 65-inch 1920×1080 panel | Legacy |
| Faz 2 — Vestel Intel | i3-3120M and i3-4000M reported; installed RAM, SSD and GPU differ by model/upgrade | Low / Medium |
| Faz 2 — Vestel AMD | A10-5750M reported; integrated AMD HD graphics; manufacturer manual lists DDR3 support up to 16 GB (not installed RAM) | Low / Medium |
| Faz 3 — Arçelik | Example manual: i3-8100T 3.1 GHz, 16 GB DDR4, 256 GB SSD, 3840×2160 panel | Medium / High |
| Faz 3 — Aidata | Example datasheet: i3-10100, 16 GB DDR4, 256 GB NVMe SSD, Intel UHD 630, 65-inch 4K | Medium / High |
| Faz 4 | MEB installation announcement confirms existence; CPU/RAM/GPU variants not verified | Benchmark; research outstanding |

These are examples and tentative test tiers, not guarantees for all units. Faz 2 CPU variants and installed RAM need field verification. Integrated GPUs may be present but hardware acceleration may be disabled, unavailable or slow due to drivers and browsers. A 4K panel does not require a 4K game framebuffer.

### Research sources
- [MEB Adana — maintenance contract and phase counts](https://adana.meb.gov.tr/bt/v2/haberdetay.aspx?id=88)
- [MEB — Faz 1 Vestel user manual](https://dogubeyazit.meb.gov.tr/meb_iys_dosyalar/2017_05/04141846_FAZ1_ET_KullanYm_Klavuzu.pdf#page=2)
- [Intel i3-2310M specifications](https://www.intel.com/content/www/us/en/products/sku/52220/intel-core-i32310m-processor-3m-cache-2-10-ghz/specifications.html)
- [MEB Bursa — AMD-equipped Vestel manual](https://bursa.meb.gov.tr/fatihprojesi/uploads/dosyalar/et6.pdf#page=3)
- [SANKO University — representative Faz 2 Intel equipment configurations](https://www.sanko.edu.tr/en/duyuru/cihaz-satisi-ihale-ilani/)
- [Secondary Faz 2 Intel specification report](https://www.nedir-bu.com/fatih-projesi-faz-1-ve-faz-2-akilli-tahta-ozellikleri/)
- [Research document — reported Faz 2 Intel/AMD variants](https://www.academia.edu/89388571/S%C4%B1n%C4%B1f_%C3%B6%C4%9Fretmenlerinin_etkile%C5%9Fimli_tahta_kullan%C4%B1m%C4%B1na_y%C3%B6nelik_%C3%B6z_yeterlik_alg%C4%B1_d%C3%BCzeylerinin_belirlenmesi_Fatih_Projesi_%C3%B6rne%C4%9Fi)
- [MEB-hosted Arçelik manual, OPS specifications](https://tokat18martilkokulu.meb.k12.tr/meb_iys_dosyalar/60/01/715602/dosyalar/2022_12/30071308_arcelik_etkilesimli_tahta_kullanma_klavuzu.pdf#page=29)
- [Aidata 65-inch specifications, manufacturer-branded PDF hosted by third party](https://www.teknolojikogretmenler.com/wp-content/uploads/2023/04/aidataakillitahtateknikozellikler.pdf)
- [MEB Merzifon — Faz 4 installation](https://miskod.meb.gov.tr/www/merzifon-anadolu-lisesi039nde-faz-4-etkilesimli-tahta-kurulumu-tamamlandi/icerik/52)
- [TÜBİTAK Pardus ETAP](https://pardus.org.tr/urunlerimiz/etap/)
- [MEB Türkiye'de Eğitim 2026](https://www.meb.gov.tr/meb_iys_dosyalar/2026_11/6afbf6e3e281d829899815_Turkiyede_Egitim.pdf#page=140)

Research gap: confirm all Faz 4 and other procurement variants from authoritative manuals, including exact processors, RAM, integrated graphics, OS/browser versions and acceleration behavior. Test real devices rather than inferring performance from phase labels.

## 3. Graphics pipeline

Primary recommendation: rich pre-rendered 2.5D graphics, with optional real-time 3D for appropriate games and faster devices. Render complex lighting, materials, geometry and shadows offline instead of asking each board to render the same scene in real time.

- Develop original characters, rigged models, environments and VFX in Blender or other suitable tools; retain editable sources and provenance.
- Render character animation states (idle/walk/run/jump/interact/celebrate) to consistent sprite atlases. Share dimensions, pivots, timing, loop points, directional variants, collision geometry and semantic names in asset manifests.
- Render richly lit backgrounds into layers, shadow passes and foreground occlusion masks for parallax and depth.
- Export optimized WebP/PNG images, compressed audio and optionally GLB/glTF with low-poly/LOD variants for real-time scenes.
- Generate multiple resolution and animation-frame variants during asset build. Load only the selected variant, not all levels simultaneously.
- Maintain crisp, accessible curriculum text and HUD at native UI resolution independently of the game framebuffer.
- Render expensive lighting once, use cheap animated highlights and parallax at lower tiers; enhance with shader effects, dynamic shadows and particles on capable devices.
- Keep audio controls and gameplay timing independent of graphics quality; use elapsed-time animation and a consistent simulation step.

Comparison: ordinary HTML has low cost and moderate visual ceiling; Canvas 2D can look excellent with art assets; pre-rendered 2.5D offers a particularly strong visual-quality-to-hardware-cost tradeoff; real-time WebGL and WebGPU can deliver more dynamic 3D but demand capable graphics and software support. Pre-rendered art still costs memory, decoding time and bandwidth; budget these rather than assuming it is free.

## 4. Shared adaptive performance system

One capability/quality subsystem for all games. Separate the input/layout mode (Classroom, Desktop or Mobile, automatic or manual) from graphics quality. A smartboard cannot reliably be identified by brand, screen size, touch or OS via browser; capable touchscreen PCs and boards can share the same characteristics.

| Quality | Proposed internal resolution cap (16:9 equivalent) | Frame-rate target | Art/effects |
|---|---|---|---|
| Auto | Adaptive | Adaptive | Select from measured results |
| Legacy | 1280×720 | 30 | Canvas 2D fallback, fewer frames, flat/cached layers, minimal particles |
| Low | 1600×900 | 30 | Low-resolution assets, simple parallax and effects |
| Medium | 1920×1080 | 60 where achievable | Standard animations and layers |
| High | 2560×1440 | 60 where achievable | Enhanced effects and art variants |
| Ultra | Up to 3840×2160 | 60 where achievable | Full art, effects, optional real-time lighting |

Targets are proposals, not measured guarantees; adapt limits to aspect ratio, native screen and memory. Never upscale graphics unnecessarily on small devices. Lower tiers should still be beautiful. UI text stays sharp in every tier.

| Feature | Legacy | Ultra |
|---|---|---|
| Animation | Reduced frame variants | Full animation variants |
| Shadows | Baked | Baked plus dynamic where supported |
| Background | Static or few layers | Animated multilayer |
| Particles | Minimal | Rich effects |
| Reflections | Baked | Dynamic when appropriate |
| Textures | Optimized | High resolution |
| Educational content | Same | Same |

### Auto detection and adaptation

1. Start with a conservative default and load a minimal responsive shell.
2. Probe browser API support, approximate RAM (if exposed), logical CPU count, screen/device pixel ratio, touch/pointer traits, graphics API availability, safe texture limits, context creation and possible software rendering. Treat each signal as optional and advisory.
3. Run a short representative workload benchmark (sprite drawing, scaling, alpha blends, animation timing; use a real-time 3D benchmark only for relevant games). Measure frame times and loading separately; ignore hidden tabs and interrupted samples.
4. Choose tier using measured performance and supported capabilities, not the inferred brand. Use a Canvas 2D fallback when WebGL is unavailable or unsuitable. A true 3D-only game needs an equivalent fallback or clearly disclosed compatibility limits; design such fallback during planning.
5. Monitor actual frame timing while playing; lower quality gradually if sustained frame drops occur, with hysteresis/cooldown to prevent constant tier switching. Avoid disruptive reallocations or loads mid-answer. Recover cautiously or between rounds.
6. Preserve teacher override and device mode locally, provide reset/rebenchmark, and visibly indicate current settings. If a manually selected mode fails, offer recovery rather than silently changing it.
7. Handle WebGL context loss, unsupported APIs, reduced motion, older browsers and offline/poor network conditions. Use feature detection and practical browser compatibility testing, not OS assumptions.
8. Keep benchmarks local; any voluntary diagnostic export should contain only necessary technical data, no student identifiers, no device fingerprint tracking and no automatic collection without owner approval.

Relevant browser API references: [deviceMemory](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/deviceMemory), [hardwareConcurrency](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/hardwareConcurrency), [WebGL renderer info/caveats](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_debug_renderer_info), [requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame).

### Shared benchmark webpage

Propose a lightweight standalone diagnostics page for teachers to visit on real school boards. Display browser/OS family where available, capabilities, optional approximate RAM, CPU logical threads, viewport, test FPS/frame-time percentiles, renderer status, suggested quality, and simple copy/export of anonymous results. Test identical scenes on Windows/Pardus, old/new boards, phones and PCs. Distinguish network throughput, CPU, GPU/software rendering and memory constraints. Validate settings against actual games, not solely synthetic benchmark scores.

## 5. Initial original game concepts

Concepts are creative proposals, not committed production specifications. ChatGPT and Claude should develop concepts collaboratively, pitch several distinct mechanics, consider curriculum mapping and feasibility, and let the teacher approve selections. Any visual inspiration is reference only; original art and characters are required.

| Game | Core mechanic | Learning uses |
|---|---|---|
| The Wizard's Lost Dictionary | Explore a magical world; identify words to restore spells, transform scenery and open paths | Vocabulary, listening, sentence completion |
| Skybridge Kingdom | Construct bridges between floating islands using ordered word or sentence structures; incorrect arrangements cause playful feedback | Grammar, word order |
| The Wandering Railway | Travel between lands by identifying objects, loading requested cargo and helping passengers | Vocabulary, listening, dialogue |
| Creature Keepers | Discover and care for original fantasy creatures by understanding instructions, choosing foods and describing abilities | Vocabulary, adjectives, can/can't |
| The Sunken Library | Explore underwater ruins, recover words and complete sentences to open chambers | Vocabulary, reading, grammar |
| The Clockwork Workshop | Assemble amusing robots by interpreting instructions or selecting components | Body parts, numbers, imperatives |

Each game pitch should define its visual hook, actual learning mechanic, inputs, target grade/unit compatibility, session length, classroom team mode opportunities, fallback design, reusable systems and asset needs. Avoid cloning branded games or copying proprietary assets. Classic mechanics can inspire new original designs.

## 6. Curriculum data and reusable game framework

Keep approved teaching content separate from the engine and the graphics. A shared content provider supplies words, audio, images, questions, grammar constraints and sentence patterns selected by the teacher. A teacher administration panel should allow grade/unit selection, preview, approval and editing. Never assume generic theme words are part of the official curriculum.

Illustrative schema fragment only (not an approved curriculum list):

```json
{
  "grade": 2,
  "unit": "Example unit",
  "words": ["apple", "banana", "orange"],
  "grammar": ["I like ...", "I don't like ..."]
}
```

A future actual schema should version content and support stable IDs, pronunciation assets, grammar metadata, accepted answers, learning outcomes, curriculum provenance and approval state. All assessed target words/distractors and sentence patterns must respect teacher-approved scope, including instructions where appropriate. Do not confuse display vocabulary with assessed curriculum targets. Build reusable templates that consume content dynamically. Twenty templates × thirty units suggests up to 600 combinations in principle, but curriculum/mechanic compatibility must be validated.

Shared systems: content loading/validation, scoring, progress, sound, input, classroom/team modes, scene lifecycle, settings, asset loading and cache, quality profiles, diagnostics, UI components, accessibility, error recovery and test fixtures. Keep renderer-independent game rules so switching rendering modes does not change learning outcomes.

## 7. Proposed technical stack

| Component | Candidate |
|---|---|
| Browser frontend | TypeScript/JavaScript, Phaser or suitable lightweight engine |
| Safe 2D fallback | Canvas 2D |
| Accelerated 2D | WebGL |
| Optional 3D | Three.js or Babylon.js; evaluate WebGPU only as enhancement |
| Art and animation | Blender + Python; original generated/hand-authored assets |
| Data and assets | JSON, WebP/PNG, compressed audio, optional glTF |
| Optional backend | Claude evaluates PHP/SQLite or other server/runtime when needed |
| Hosting | Existing Rust server for built static files; verify correct MIME, range and cache behavior |
| Automated testing | Playwright and GitHub Actions candidates |

No need for a Python backend just because Blender uses Python. Python/other backend runtimes require their own process/service or explicitly supported server integration; a reverse proxy can forward requests if supported. Many games can be fully static. Do not modify the existing Rust server repo or commit to an engine/backend yet without owner authorization and validation.

## 8. Classroom, mobile and accessibility requirements

- Fullscreen classroom mode and large high-contrast touch targets. Place critical controls within reach of young children, including lower part of board.
- Touch, mouse and keyboard; avoid mandatory hover, right-click or precision gestures.
- Two-team competitions, teacher-controlled round start, adjustable/selectable timers and untimed practice.
- Turkish teacher instructions and English student content; optional American/British pronunciation where approved.
- Sound and volume controls, captions/visual cues where appropriate, reduced-motion option, no violent/unsafe or manipulative reward mechanics for children.
- Locally hosted art and audio, efficient compressed initial downloads, lazy loading, caching and optional offline play using supported browser technologies.
- No compulsory student registration or identifying information; no third-party telemetry by default.
- Target responsive PC/phone/tablet/smartboard layouts; test both OS families and available browsers.

## 9. Roadmap (proposed)
1. Research all board variants, create standalone local benchmark and collect real field results.
2. Agree shared game framework, quality selection, Canvas fallback, asset manifests and performance budgets. Build test scene and validate before scaling.
3. Define curriculum model and teacher content workflow; implement shared content/game API.
4. Develop a reusable original asset library, animation pipeline and visual style guide.
5. Produce three approved flagship games using shared infrastructure.
6. Test on actual MEB boards, Windows/Pardus, PC and Android/iOS browsers as available; improve performance and classroom UX.
7. Expand game catalog with reusable mechanics and assets; ensure curriculum compatibility.
8. Add advanced optional 3D experiences with appropriate fallback or explicit requirements.

## 10. Division of work and acceptance criteria

ChatGPT leads original game art direction, graphics/animation generation, asset optimization, export manifests and creative proposals. Claude leads technical architecture, curriculum data systems, adaptive rendering integration, gameplay coding, benchmark implementation and backend/deployment when approved. They collaborate on game concepts, interface contracts and performance budgets. Teacher approves content, concepts and decisions; no unapproved implementation or deployment.

A candidate flagship is ready only when it is genuinely playable, educationally correct for approved content, visually distinctive, tested on representative low-power hardware and modern devices, and has verified quality fallbacks and asset provenance. Record actual measurements (frame times, load time, responsiveness, memory/texture estimates when available) and distinguish real hardware verification from browser emulation. Track each task in COORDINATION.md with checkpoint/commit, test evidence, known limits and handoff.

This document records the strategic direction and suggestions, not completed code or validated benchmarks.
