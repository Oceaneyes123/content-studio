# Quantitative Art-Direction Benchmark (`references/1.mp4`, `2.mp4`, `3.mp4`)

Measured across **150 equidistant frames** (50 frames per video at `360x640`, 30 fps) from `references/1.mp4` (82.27 s), `references/2.mp4` (73.33 s), and `references/3.mp4` (86.13 s).

## Summary of Measured Rules

### 1. Character Design
- **Proportions:** Head-to-total height `0.31` (~3.2 head-heights), slightly wide oval head (`W/H = 1.06`), torso `0.34` of total height, stick limbs `7.5%` of torso width, `0`-digit rounded skin mitts.
- **Linework:** Tapered plum-black outline (`#281825`–`#2D1721`, mean width `1.85%` of screen width, thicker on the bottom/shadow side), rounded corners (`1/10`).
- **Facial Micro-Details:** Solid dark oval eyes (`18.1%` of head height, `0.59` W/H, `21.3%` inter-eye gap, `100%` pupil fill, `0` eye highlight dots), eyebrows (`0.63x` character outline), no nose, expressive mouths with `2–3` interior colors (dark maroon cavity + pink tongue + white teeth).
- **Shading & Palette:** 2-step soft crescent shading (`11.5%` luminance drop, warm skin `#EBAA6E`–`#F4B572` -> shadow `#EA9E64`–`#EC9C61`), no harsh rim light (`0` on indoor/day shots).

### 2. Environment & World Design
- **Spatial Structure:** `3–4` depth layers, horizon/floor at `60.7%` from top, 1-point perspective, `7.2` background detail elements per frame avg (`6.4–8.1`).
- **Linework & Contact Shadows:** World outlines `0.30x` character outline width; ground contact shadow `0.95x` character width at `16–44%` opacity (mean `26.1%`); 2-stop ambient light gradient.
- **Texture & Color:** Subtle surface patterns (`0.38%` texture contrast — checkered tiles, wood planks, woven mats, stone), `44.9%` avg saturation, `59.9%` avg brightness, `3.48:1` character-to-background WCAG luminance contrast.

### 3. On-Screen Text (Subtitles)
- **Layout:** Active on `97.3%` of frames, centered at `x = 49.5%`, `y = 70.0%` from top, strictly single-line (`1` line max, `maxWidth <= 83.3%`), `1.53` words/frame avg.
- **Typography:** Rounded bold sans (`font_type_code = 2`), sentence case (`10.6%` uppercase), `3.75%` cap height (`~72–74 px` at `1080x1920`).
- **Effects & Colors:** Uniform `#FFFFFF` fill (no emphasis word color switches), `#010000`–`#030000` stroke (`11.1%` of cap height), subtle bottom drop shadow (`offset_x = 0%`, `offset_y = 6.9%`, `blur = 4.2%`), zero background box/pill.

### 4. Props & Visual Accents
- **3-Tier Outline Hierarchy:** Character `1.0x` > Hero Props `0.68x` (`0.65–0.70x`) > World/Background `0.30x` (`0.29–0.33x`).
- **Prop Density:** Props visible in `83.3%` of frames (`80–88%`), `10–15` distinct story props per short (mean `12`), `15.3%` avg screen area, 2-step matching shading.
- **Visual FX & Grade:** Motion lines / impact bursts / comic glyphs (`!`, `?`, `HA`, `ZZZ`, hit sparks) in `17.3%` of frames (`0.47x` char stroke); glow/particle overlays in `17.3%` of frames; vignette edge darkening `22.5%`; `8` dominant color clusters per frame.

---

## Cross-Video Master Blueprint Table

| Domain | Metric | Video 1 | Video 2 | Video 3 | Mean | Min - Max |
|---|---|---|---|---|---|---|
| sampling_specs | resolution_width_px | 360 | 360 | 360 | 360 | 360 - 360 |
| sampling_specs | resolution_height_px | 640 | 640 | 640 | 640 | 640 - 640 |
| sampling_specs | duration_sec | 82.27 | 73.33 | 86.13 | 80.577 | 73.33 - 86.13 |
| sampling_specs | frames_sampled | 50 | 50 | 50 | 50 | 50 - 50 |
| sampling_specs | sampling_interval_sec | 1.645 | 1.467 | 1.723 | 1.612 | 1.467 - 1.723 |
| 1_character_design | head_to_total_height_ratio | 0.32 | 0.3 | 0.31 | 0.31 | 0.3 - 0.32 |
| 1_character_design | head_width_to_height_ratio | 1.05 | 1.07 | 1.07 | 1.063 | 1.05 - 1.07 |
| 1_character_design | torso_to_total_height_ratio | 0.32 | 0.35 | 0.36 | 0.343 | 0.32 - 0.36 |
| 1_character_design | limb_thickness_pct_of_torso_width | 8.5 | 6.7 | 7.2 | 7.467 | 6.7 - 8.5 |
| 1_character_design | hand_digit_count | 0 | 0 | 0 | 0 | 0 - 0 |
| 1_character_design | outline_present_0_or_1 | 1 | 1 | 1 | 1 | 1 - 1 |
| 1_character_design | outline_stroke_width_pct_of_screen_width | 1.67 | 1.94 | 1.94 | 1.85 | 1.67 - 1.94 |
| 1_character_design | variable_tapered_stroke_0_or_1 | 1 | 1 | 1 | 1 | 1 - 1 |
| 1_character_design | corner_sharpness_0_round_to_10_sharp | 1 | 1 | 1 | 1 | 1 - 1 |
| 1_character_design | eye_height_pct_of_head_height | 15.6 | 18.1 | 20.6 | 18.1 | 15.6 - 20.6 |
| 1_character_design | eye_width_to_height_ratio | 0.59 | 0.48 | 0.69 | 0.587 | 0.48 - 0.69 |
| 1_character_design | inter_eye_gap_pct_of_head_width | 25.5 | 19.3 | 19.2 | 21.333 | 19.2 - 25.5 |
| 1_character_design | pupil_to_eye_area_pct | 100 | 100 | 100 | 100 | 100 - 100 |
| 1_character_design | eye_highlight_dots_count | 0 | 0 | 0 | 0 | 0 - 0 |
| 1_character_design | eyebrows_present_0_or_1 | 1 | 1 | 1 | 1 | 1 - 1 |
| 1_character_design | eyebrow_thickness_ratio_vs_outline | 0.6 | 0.63 | 0.67 | 0.633 | 0.6 - 0.67 |
| 1_character_design | nose_present_0_or_1 | 0 | 0 | 0 | 0 | 0 - 0 |
| 1_character_design | mouth_interior_distinct_colors | 2 | 3 | 2 | 2.333 | 2 - 3 |
| 1_character_design | teeth_or_tongue_drawn_0_or_1 | 1 | 1 | 1 | 1 | 1 - 1 |
| 1_character_design | shading_steps_count | 2 | 2 | 2 | 2 | 2 - 2 |
| 1_character_design | shadow_opacity_pct | 9.9 | 13.5 | 11.2 | 11.533 | 9.9 - 13.5 |
| 1_character_design | rim_light_present_0_or_1 | 0 | 0 | 0 | 0 | 0 - 0 |
| 1_character_design | rim_light_width_pct_of_outline | 0 | 0 | 0 | 0 | 0 - 0 |
| 2_environment_world_design | distinct_depth_layers_count | 3 | 4 | 4 | 3.667 | 3 - 4 |
| 2_environment_world_design | horizon_or_floor_y_pct_from_top | 58 | 64 | 60 | 60.667 | 58 - 64 |
| 2_environment_world_design | perspective_vanishing_points_count | 1 | 1 | 1 | 1 | 1 - 1 |
| 2_environment_world_design | background_detail_elements_per_frame_avg | 6.4 | 7.2 | 8.1 | 7.233 | 6.4 - 8.1 |
| 2_environment_world_design | bg_outline_present_0_or_1 | 1 | 1 | 1 | 1 | 1 - 1 |
| 2_environment_world_design | bg_stroke_width_ratio_vs_character | 0.33 | 0.29 | 0.29 | 0.303 | 0.29 - 0.33 |
| 2_environment_world_design | ground_contact_shadow_present_0_or_1 | 1 | 1 | 1 | 1 | 1 - 1 |
| 2_environment_world_design | contact_shadow_width_ratio_vs_character | 0.95 | 0.98 | 0.92 | 0.95 | 0.92 - 0.98 |
| 2_environment_world_design | contact_shadow_opacity_pct | 43.7 | 16 | 18.5 | 26.067 | 16 - 43.7 |
| 2_environment_world_design | ambient_light_gradient_stops_count | 2 | 2 | 2 | 2 | 2 - 2 |
| 2_environment_world_design | surface_grain_or_pattern_0_or_1 | 1 | 1 | 1 | 1 | 1 - 1 |
| 2_environment_world_design | texture_contrast_pct | 0.31 | 0.45 | 0.37 | 0.377 | 0.31 - 0.45 |
| 2_environment_world_design | bg_avg_saturation_pct | 46 | 49.3 | 39.3 | 44.867 | 39.3 - 49.3 |
| 2_environment_world_design | bg_avg_brightness_pct | 55.6 | 65.1 | 59.1 | 59.933 | 55.6 - 65.1 |
| 2_environment_world_design | character_to_bg_luminance_contrast_ratio | 3.98 | 3.33 | 3.12 | 3.477 | 3.12 - 3.98 |
| 3_on_screen_text | frames_with_text_pct | 96 | 98 | 98 | 97.333 | 96 - 98 |
| 3_on_screen_text | text_center_x_pct_from_left | 49.2 | 50.5 | 48.9 | 49.533 | 48.9 - 50.5 |
| 3_on_screen_text | text_center_y_pct_from_top | 69.9 | 69.9 | 70.1 | 69.967 | 69.9 - 70.1 |
| 3_on_screen_text | max_text_block_width_pct_of_screen | 81.7 | 82.2 | 83.3 | 82.4 | 81.7 - 83.3 |
| 3_on_screen_text | max_simultaneous_lines | 1 | 1 | 1 | 1 | 1 - 1 |
| 3_on_screen_text | avg_words_per_frame_when_active | 1.62 | 1.45 | 1.52 | 1.53 | 1.45 - 1.62 |
| 3_on_screen_text | font_type_code_1sans_2round_3comic_4serif | 2 | 2 | 2 | 2 | 2 - 2 |
| 3_on_screen_text | uppercase_letters_pct | 11.5 | 9.8 | 10.4 | 10.567 | 9.8 - 11.5 |
| 3_on_screen_text | cap_height_pct_of_screen_height | 3.75 | 3.75 | 3.75 | 3.75 | 3.75 - 3.75 |
| 3_on_screen_text | line_spacing_ratio_to_cap_height | 0 | 0 | 0 | 0 | 0 - 0 |
| 3_on_screen_text | text_stroke_present_0_or_1 | 1 | 1 | 1 | 1 | 1 - 1 |
| 3_on_screen_text | text_stroke_width_pct_of_cap_height | 8.3 | 12.5 | 12.5 | 11.1 | 8.3 - 12.5 |
| 3_on_screen_text | drop_shadow_present_0_or_1 | 1 | 1 | 1 | 1 | 1 - 1 |
| 3_on_screen_text | drop_shadow_offset_x_pct_of_cap_height | 0 | 0 | 0 | 0 | 0 - 0 |
| 3_on_screen_text | drop_shadow_offset_y_pct_of_cap_height | 4.2 | 8.3 | 8.3 | 6.933 | 4.2 - 8.3 |
| 3_on_screen_text | drop_shadow_blur_pct_of_cap_height | 4.2 | 4.2 | 4.2 | 4.2 | 4.2 - 4.2 |
| 3_on_screen_text | bg_box_or_pill_present_0_or_1 | 0 | 0 | 0 | 0 | 0 - 0 |
| 3_on_screen_text | bg_box_corner_radius_pct | 0 | 0 | 0 | 0 | 0 - 0 |
| 3_on_screen_text | bg_box_opacity_pct | 0 | 0 | 0 | 0 | 0 - 0 |
| 4_props_and_visual_accents | frames_with_props_pct | 82 | 80 | 88 | 83.333 | 80 - 88 |
| 4_props_and_visual_accents | total_distinct_props_in_video | 11 | 10 | 15 | 12 | 10 - 15 |
| 4_props_and_visual_accents | avg_prop_area_pct_of_screen | 14.5 | 12.8 | 18.6 | 15.3 | 12.8 - 18.6 |
| 4_props_and_visual_accents | prop_outline_width_ratio_vs_character | 0.65 | 0.7 | 0.68 | 0.677 | 0.65 - 0.7 |
| 4_props_and_visual_accents | prop_shading_steps_count | 2 | 2 | 2 | 2 | 2 - 2 |
| 4_props_and_visual_accents | prop_matches_character_art_style_0_or_1 | 1 | 1 | 1 | 1 | 1 - 1 |
| 4_props_and_visual_accents | motion_lines_or_impact_sparks_frames_pct | 16 | 24 | 12 | 17.333 | 12 - 24 |
| 4_props_and_visual_accents | motion_line_stroke_ratio_vs_character | 0.45 | 0.5 | 0.45 | 0.467 | 0.45 - 0.5 |
| 4_props_and_visual_accents | glow_or_particle_overlay_frames_pct | 16 | 14 | 22 | 17.333 | 14 - 22 |
| 4_props_and_visual_accents | screen_vignette_or_border_0_or_1 | 1 | 1 | 1 | 1 | 1 - 1 |
| 4_props_and_visual_accents | vignette_edge_darkening_pct | 32.9 | 16.2 | 18.5 | 22.533 | 16.2 - 32.9 |
| 4_props_and_visual_accents | total_dominant_color_clusters_per_frame_avg | 8 | 8 | 8 | 8 | 8 - 8 |
