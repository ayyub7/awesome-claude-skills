# AIUB — "Beauty has a home. It starts in Korea."
40-second cinematic commercial · production plan & storyboard

## 1. What the real brand says (research of https://aiub.uz)

Everything in the film is taken from the live site, not invented.

| Area | Found on aiub.uz |
|---|---|
| Wordmark | "AIUB" set in **Prata** (display serif), letter-spacing .08em, rose → rose-ink gradient fill (the CSS dot `.logo i` is hidden on the live header). Favicon: plum rounded square with "A". |
| Palette (`app.css`) | milk `#f7f3f6`, porcelain `#efe8f1`, plum `#2c2333`, plum-2 `#54475d`, petal `#ebc6d3`, dew `#cfe3eb`, jade `#8fb3a0`, rose `#d2447a`, rose-ink `#a82d5d` |
| Type | Prata (headings), Onest variable (UI) |
| Motif | Pink ink blooming in water (`/media/ink-m.mp4`), dropper bottles on marble (hero image) |
| Claims used | "From Seoul to your hands" · "Korean Quality" · "Every product ships from South Korea" · "Bought in Seoul — We buy every product ourselves from official stores in Korea" · "Original packaging — It arrives in factory packaging, carefully wrapped" · "With a tracking number 10–15 days" · "Seul → Toshkent" |
| Catalogue | ~1,236 products (`/p.json`). Ten real products photographed by the shop are used as hero products (list in `assets/products/products.json`). |
| Not used | Anything from the unrelated American International University–Bangladesh. No invented prices, discounts, awards or certifications. |

Campaign line and on-screen lines follow the brief; sub-lines are quoted from the site.

## 2. Look

* Light, airy, "milk & petal" world matching the website, with one night-time opener for contrast.
* Real product packaging always comes from the shop's own catalogue photography (background removed, never redrawn, never relabelled).
* Camera: slow motivated moves (dolly, arc, push), shallow depth of field, AgX "Medium High Contrast" tone mapping.
* Typography natively set at 4K in Prata (headlines) and Onest (sub-lines), tracking that "breathes" in (.20em → .11em), letters revealed left to right.
* Transitions built from brand motifs: **milk flash**, **ink bloom** (matte derived from the site's own pink-ink footage), a whip, and plain dissolves.

## 3. Shot list / edit decision list (24 fps, 960 frames)

| # | Time | Frames | Shot | Technique | On screen | Sound |
|---|---|---|---|---|---|---|
| S01 | 0:00–0:04 | 0–95 | Seoul at blue hour, aerial drift past a tower toward the Han river | AI live-action plate (Kling 2.5 Turbo), slow push 1.00→1.06, night grade | **IT STARTS IN SOUTH KOREA.** | city ambience, score swell |
| → | 0:04 | 90–101 | milk flash | 2D | | whoosh |
| S02 | 0:04–0:08 | 96–191 | Beauty lab macro: dropper bottles, a single drop falls into a glass dish, ripples | Blender / Cycles, 85 mm, rack focus | — | droplet "plip" on contact |
| → | 0:08 | 184–199 | ink bloom | 2D matte from aiub.uz ink footage | | soft impact |
| S03 | 0:08–0:13 | 192–311 | Product reveal: Wellage, d'Alba, Derma Factory, Illiyoon, Aestura, AHC on porcelain plinths, rising water droplets, arc move | Blender / Cycles, real product photos as cards | **AUTHENTIC KOREAN BEAUTY.** / Bought in Seoul · Original packaging | |
| → | 0:13 | 308–315 | whip | 2D | | whoosh |
| S04a | 0:13–0:15.5 | 312–371 | Top-down packing: tissue, four products, lid with AIUB sticker closes | Blender / Cycles | — | box close |
| S04b | 0:15.5–0:18 | 372–431 | Dotted map, South Korea and Uzbekistan in rose, route Seoul → Tashkent draws itself | Native 4K motion graphics (Natural Earth data) + separate 9:16 layout | **FROM SEOUL TO YOUR DOORSTEP.** / With a tracking number · 10–15 days | |
| S05a | 0:18–0:20 | 432–479 | Bathroom counter insert: Wellage ampoule, Illiyoon cream, towel, water beads | Blender / Cycles | — | |
| S05b | 0:20–0:25 | 480–599 | Young woman, natural skin, applying serum, gentle smile, soft daylight | AI live-action plate, day grade | — | piano section of the score |
| → | 0:25 | 593–606 | ink bloom | 2D | | |
| S06 | 0:25–0:30 | 600–719 | 3D phone turning toward camera; screen plays a **real capture of aiub.uz** (home → Serums & ampoules → product sheet) | Blender / Cycles + Playwright capture of the live site | **YOUR FAVORITE KOREAN BEAUTY, JUST A FEW CLICKS AWAY.** | two UI taps synced to the capture |
| → | 0:30 | 716–723 | milk flash | 2D | | whoosh |
| S07a | 0:30–0:33 | 720–791 | Woman at her door receives and hugs a plain kraft parcel | AI live-action plate | — | |
| S07b | 0:33–0:35 | 792–839 | Unboxing: lid lifts, tissue, the products inside | Blender / Cycles, warm window light | — | lid / tissue rustle |
| → | 0:35 | 832–847 | ink bloom | 2D | | soft impact |
| S08 | 0:35–0:40 | 840–959 | Hero composition of seven products, pull-back; defocus to end card; AIUB wordmark with light sweep | Blender / Cycles + 2D end card | **AIUB** · KOREAN BEAUTY. DELIVERED TO YOU. · https://aiub.uz | shimmer, final chord |

9:16 version: same timeline; each shot has its own crop centre/pan (`vcx` in `compose_master.py`), the map is a dedicated vertical layout, and every headline is re-set for the narrow frame (line breaks, sizes, scrims).

## 4. Production pipeline

1. `assets/` — brand tokens, fonts, logo/favicon, ink video, site screenshots, background-removed product photos (rembg), live mobile capture of the site.
2. `scripts/aiub_lib.py` — Blender helper library (scene setup, materials, product cards, lights, cameras, parcel, tissue, keyframing for Blender 5 layered actions).
3. `scripts/scene_02 … scene_08_*.py` — one script per Blender scene; each saves `blender/<scene>.blend` and renders PNG frames (`render_queue.sh` runs them in order).
4. `scripts/make_route_map.py` — S04b map, 16:9 at 3840×2160 and 9:16 at 1080×1920.
5. `scripts/compose_master.py` — conform: grade, transitions, typography, end card, writes both masters in one pass.
6. `scripts/mix_audio.py` — score + 13 SFX cues, limiter, −14 LUFS, mux into `final/`.

## 5. Hardware reality and its consequences

The container has 4 CPU cores and no GPU. Cycles on CPU renders about 60 s per 1080p frame at 24 samples (with OpenImageDenoise). Rendering ~590 Blender frames natively at 4K would have taken several days, so the plan is:

* Blender scenes rendered at 1920×1080 (S03, S08) and 1600×900 (others), denoised;
* typography, map and logo generated **natively at 3840×2160**;
* rendered frames and AI plates up-scaled to 3840×2160 (Lanczos + light unsharp) inside the conform.

The 4K master is therefore a true 3840×2160 file whose photographic layers are up-scaled; this is stated again in the final report.
