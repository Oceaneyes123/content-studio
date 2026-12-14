"""Comprehensive visual audit & regional comparison tool against approved char.png."""
import json
import sys
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
CHAR_REF = ROOT / "visual-identity/v1/char.png"
OUT_BASE = (ROOT / "../../productions/unwritten-stories/performance-tests/design").resolve()

# 300x590 turnaround view centers in char.png (1536x1024)
VIEWS = [
    ("front", 282),
    ("turn", 608),
    ("side", 913),
    ("back", 1255),
]

# Body regions within 300x590 crop (y0, y1)
BODY_REGIONS = {
    "head_hair": (0, 120),
    "shoulders_chest": (120, 230),
    "waist_arms_hands": (230, 345),
    "trousers": (345, 525),
    "ankles_shoes": (525, 590),
}


def extract_mask(im):
    bg = np.median(im[:, :6].astype(np.float32), axis=(0, 1))
    dist = np.linalg.norm(im.astype(np.float32) - bg, axis=2)
    return dist > 32


def crop_ref_view(refs, cx):
    return refs[:590, cx - 150 : cx + 150]


def measure_landmarks(mask, im):
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return {}
    top_y, bot_y = int(ys.min()), int(ys.max())
    height_px = bot_y - top_y
    widths = {}
    for frac_name, frac in [
        ("head_mid", 0.08),
        ("neck", 0.17),
        ("shoulders", 0.23),
        ("chest", 0.30),
        ("waist", 0.42),
        ("hips", 0.52),
        ("thighs", 0.65),
        ("calves", 0.80),
        ("ankles", 0.92),
    ]:
        y = int(top_y + frac * height_px)
        row_xs = np.where(mask[max(0, y - 1) : min(590, y + 2), :])[1]
        if len(row_xs):
            widths[frac_name] = {
                "y": y,
                "min_x": int(row_xs.min()),
                "max_x": int(row_xs.max()),
                "width_px": int(row_xs.max() - row_xs.min()),
                "center_x": round(float((row_xs.min() + row_xs.max()) / 2), 1),
            }
    return {"top_y": top_y, "bot_y": bot_y, "height_px": height_px, "widths": widths}


def ssim_map(a, b):
    blur = lambda x: cv2.GaussianBlur(x, (11, 11), 1.5)
    x, y = blur(a), blur(b)
    return ((2 * x * y + 6.5025) * (2 * (blur(a * b) - x * y) + 58.5225)) / (
        (x * x + y * y + 6.5025) * (blur(a * a) + blur(b * b) - x * x - y * y + 58.5225)
    )


def sample_ref_colors(refs):
    """Sample reference BGR->Hex colors at known coordinates on char.png."""
    def hex_at(x, y, r=3):
        patch = refs[y - r : y + r + 1, x - r : x + r + 1]
        b, g, rr = np.median(patch, axis=(0, 1)).astype(int)
        return f"#{rr:02x}{g:02x}{b:02x}"

    return {
        "bg_top": hex_at(30, 30, 5),
        "bg_mid": hex_at(30, 300, 5),
        "bg_bot": hex_at(30, 560, 5),
        "skin_lit": hex_at(260, 680, 4),
        "skin_shadow": hex_at(300, 760, 4),
        "hair_lit": hex_at(165, 650, 4),
        "hair_dark": hex_at(140, 760, 4),
        "cardigan_lit": hex_at(225, 195, 4),
        "cardigan_dark": hex_at(325, 220, 4),
        "shirt_lit": hex_at(265, 165, 4),
        "shirt_shadow": hex_at(295, 170, 4),
        "trousers_lit": hex_at(262, 390, 4),
        "trousers_dark": hex_at(305, 410, 4),
        "shoe_lit": hex_at(254, 565, 3),
        "shoe_dark": hex_at(312, 568, 3),
        "lanyard_lit": hex_at(268, 175, 2),
        "key_gold": hex_at(281, 228, 2),
        "lip_upper": hex_at(266, 808, 2),
        "lip_lower": hex_at(266, 822, 2),
        "sclera": hex_at(240, 733, 2),
    }


def analyze_tag(tag):
    refs = cv2.imread(str(CHAR_REF))
    tag_dir = OUT_BASE / tag
    if not tag_dir.exists():
        raise FileNotFoundError(f"Missing render directory: {tag_dir}")

    report = {"tag": tag, "ref_colors": sample_ref_colors(refs), "views": {}, "regions": {}}
    diff_panels = []

    for name, cx in VIEWS:
        ref = crop_ref_view(refs, cx)
        mod = cv2.imread(str(tag_dir / f"{name}.png"))
        ref_m = extract_mask(ref)
        mod_m = extract_mask(mod)
        union = ref_m | mod_m
        inter = ref_m & mod_m

        ref_g = cv2.cvtColor(ref, cv2.COLOR_BGR2GRAY).astype(np.float32)
        mod_g = cv2.cvtColor(mod, cv2.COLOR_BGR2GRAY).astype(np.float32)
        sm = ssim_map(ref_g, mod_g)
        abs_diff = np.abs(ref_g - mod_g)

        report["views"][name] = {
            "iou": round(float(inter.sum() / max(1, union.sum())), 4),
            "ssim": round(float(sm[union].mean()), 4),
            "mae": round(float(abs_diff[union].mean()), 2),
            "ref_landmarks": measure_landmarks(ref_m, ref),
            "mod_landmarks": measure_landmarks(mod_m, mod),
        }

        if name == "front":
            for reg_name, (y0, y1) in BODY_REGIONS.items():
                ru = union[y0:y1]
                ri = inter[y0:y1]
                rad = abs_diff[y0:y1]
                rsm = sm[y0:y1]
                report["regions"][reg_name] = {
                    "iou": round(float(ri.sum() / max(1, ru.sum())), 4),
                    "ssim": round(float(rsm[ru].mean()) if ru.any() else 0, 4),
                    "mae": round(float(rad[ru].mean()) if ru.any() else 0, 2),
                    "extra_mod_px": int((mod_m[y0:y1] & ~ref_m[y0:y1]).sum()),
                    "missed_ref_px": int((ref_m[y0:y1] & ~mod_m[y0:y1]).sum()),
                }

        # Build visual discrepancy map:
        # Green = overlap, Red = missed ref silhouette, Blue = extra model silhouette
        sil_vis = np.zeros_like(ref)
        sil_vis[inter] = (70, 175, 95)
        sil_vis[ref_m & ~mod_m] = (55, 65, 235)   # BGR: red = missing in model
        sil_vis[mod_m & ~ref_m] = (235, 140, 50)  # BGR: blue = extra in model

        heat = cv2.applyColorMap(np.clip(abs_diff * 2.5, 0, 255).astype(np.uint8), cv2.COLORMAP_INFERNO)
        heat[~union] = (18, 22, 30)

        panel = np.vstack([ref, mod, sil_vis, heat])
        cv2.putText(panel, name.upper(), (10, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (230, 240, 255), 2)
        diff_panels.append(panel)

    # Portrait comparison (neutral, doubt, alarm)
    portrait_refs = [
        ("neutral", refs[565:1024, 36:495]),
        ("doubt", refs[565:1024, 538:997]),
        ("alarm", refs[565:1024, 1041:1500]),
    ]
    report["portraits"] = {}
    p_panels = []
    for pname, r_crop in portrait_refs:
        p_path = tag_dir / f"{pname}.png"
        if not p_path.exists():
            continue
        m_img = cv2.imread(str(p_path))
        r_res = cv2.resize(r_crop, (m_img.shape[1], m_img.shape[0]), interpolation=cv2.INTER_AREA)
        rg = cv2.cvtColor(r_res, cv2.COLOR_BGR2GRAY).astype(np.float32)
        mg = cv2.cvtColor(m_img, cv2.COLOR_BGR2GRAY).astype(np.float32)
        rm = extract_mask(r_res)
        mm = extract_mask(m_img)
        pu = rm | mm
        pi = rm & mm
        sm_p = ssim_map(rg, mg)
        ad_p = np.abs(rg - mg)
        report["portraits"][pname] = {
            "iou": round(float(pi.sum() / max(1, pu.sum())), 4),
            "ssim": round(float(sm_p[pu].mean()), 4),
            "mae": round(float(ad_p[pu].mean()), 2),
        }
        r_small = cv2.resize(r_res, (360, 360))
        m_small = cv2.resize(m_img, (360, 360))
        ov_small = cv2.addWeighted(r_small, 0.5, m_small, 0.5, 0)
        heat_p = cv2.applyColorMap(np.clip(cv2.resize(ad_p, (360, 360)) * 2.5, 0, 255).astype(np.uint8), cv2.COLORMAP_INFERNO)
        p_panels.append(np.vstack([r_small, m_small, ov_small, heat_p]))

    cv2.imwrite(str(tag_dir / "audit_turnaround_diff.png"), np.hstack(diff_panels))
    if p_panels:
        cv2.imwrite(str(tag_dir / "audit_portrait_diff.png"), np.hstack(p_panels))
    (tag_dir / "audit_report.json").write_text(json.dumps(report, indent=2))
    print(json.dumps({"views": {k: {m: report["views"][k][m] for m in ("iou", "ssim", "mae")} for k in report["views"]},
                      "regions": report["regions"],
                      "portraits": report["portraits"],
                      "ref_colors": report["ref_colors"]}, indent=2))


if __name__ == "__main__":
    analyze_tag(sys.argv[1] if len(sys.argv) > 1 else "pre-rebuild")
