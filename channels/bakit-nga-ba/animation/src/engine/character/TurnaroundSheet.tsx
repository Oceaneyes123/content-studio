import React, { useEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ActorTrackSpec } from "../choreo/timeline";
import { CharacterIdentity, EvaluatedActorPose, TurnAngle } from "./turnaround";
import { drawCharacterRig } from "./rig";

const TURN_COLUMNS: Array<{ label: string; turn: TurnAngle; expressive?: boolean }> = [
  { label: "S (Front)", turn: "S" },
  { label: "E (Side)", turn: "E" },
  { label: "W (Side)", turn: "W" },
  { label: "N (Rear)", turn: "N" },
  { label: "Expressive", turn: "S", expressive: true },
];

/**
 * Gate 3 Character Turnaround Contact Sheet:
 * Deduplicates episode cast and renders every hero character across
 * front, profile, rear, and expressive poses.
 */
export const TurnaroundSheet: React.FC<{
  actors: ActorTrackSpec[];
  title?: string;
}> = ({ actors, title = "GATE 3 — CHARACTER TURNAROUND SHEET" }) => {
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const castList = useMemo(() => {
    const map = new Map<string, CharacterIdentity>();
    const crowdSample: CharacterIdentity[] = [];
    for (const a of actors) {
      if (a.character.id.startsWith("crowd_")) {
        if (crowdSample.length === 0) crowdSample.push(a.character);
      } else if (!map.has(a.character.id)) {
        map.set(a.character.id, a.character);
      }
    }
    const list = [...map.values()];
    if (list.length < 5 && crowdSample.length > 0) {
      list.push(crowdSample[0]);
    }
    return list.slice(0, 5);
  }, [actors]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width;
    canvas.height = height;
    const g = canvas.getContext("2d");
    if (!g) return;

    // Neutral studio sheet background
    g.fillStyle = "#efe7da";
    g.fillRect(0, 0, width, height);

    g.fillStyle = "#1b1724";
    g.fillRect(0, 0, width, 96);
    g.fillStyle = "#ffd166";
    g.font = "900 34px 'Montserrat', 'Arial Rounded MT Bold', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(title, width / 2, 48);

    const padX = 28;
    const topY = 114;
    const rowCount = Math.max(1, castList.length);
    const rowH = Math.floor((height - topY - 24) / rowCount);
    const colW = Math.floor((width - padX * 2) / TURN_COLUMNS.length);

    const off = document.createElement("canvas");

    castList.forEach((char, rIdx) => {
      const ry = topY + rIdx * rowH;

      // Row card backing
      g.fillStyle = rIdx % 2 === 0 ? "#faf5ec" : "#f3ebdd";
      g.strokeStyle = "#cfc3b2";
      g.lineWidth = 2;
      g.beginPath();
      g.roundRect(padX, ry + 6, width - padX * 2, rowH - 14, 14);
      g.fill();
      g.stroke();

      // Character metadata header
      g.fillStyle = "#1b1724";
      g.font = "900 19px 'Montserrat', 'Arial Rounded MT Bold', sans-serif";
      g.textAlign = "left";
      g.textBaseline = "middle";
      const meta = `${char.id.toUpperCase()}  •  build: ${char.build} (${char.heightM.toFixed(2)}m)  •  hair: ${char.hair}  •  top: ${char.top}${char.hat && char.hat !== "none" ? `  •  hat: ${char.hat}` : ""}${char.accessory && char.accessory !== "none" ? `  •  ${char.accessory}` : ""}`;
      g.fillText(meta, padX + 18, ry + 32, width - padX * 2 - 36);

      TURN_COLUMNS.forEach((col, cIdx) => {
        const cx = padX + cIdx * colW;
        const pose: EvaluatedActorPose = col.expressive
          ? {
              turn: col.turn,
              stretchY: 1.04,
              torsoLean: -0.06,
              headTilt: 0.08,
              gazeX: 0.2,
              gazeY: -0.1,
              brow: "raised",
              eye: "happyArc",
              mouth: "openLaugh",
              hopY: 0,
              secondaryLag: 0.25,
              rightArm: { wristX: 52, wristY: -120, bendDir: 1, handPose: "point" },
            }
          : {
              turn: col.turn,
              stretchY: 1,
              torsoLean: 0,
              headTilt: 0,
              gazeX: 0,
              gazeY: 0,
              brow: "neutral",
              eye: "open",
              mouth: "smile",
              hopY: 0,
              secondaryLag: 0,
            };

        drawCharacterRig(off, char, pose, 1);

        const availH = rowH - 84;
        const drawH = Math.min(availH, colW * 1.55);
        const drawW = drawH * 0.6;
        const dx = cx + (colW - drawW) * 0.5;
        const dy = ry + 48 + (availH - drawH) * 0.5;
        g.drawImage(off, dx, dy, drawW, drawH);

        g.fillStyle = "#4d4357";
        g.font = "800 18px 'Montserrat', sans-serif";
        g.textAlign = "center";
        g.fillText(col.label, cx + colW * 0.5, ry + rowH - 22);
      });
    });
  }, [castList, title, width, height]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#efe7da" }}>
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
    </AbsoluteFill>
  );
};
