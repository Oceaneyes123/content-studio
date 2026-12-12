import { AbsoluteFill, Img, interpolate, spring, staticFile } from "remotion";
import { FPS, expansionStart, expansionEnd } from "./PLAN";

export const mangInasalLogo = staticFile("48-mang-inasal-jollibee/mang-inasal-logo.svg");
const outlineSrc = staticFile("48-mang-inasal-jollibee/philippines-outline.svg");

// Representative locations for the nationwide expansion beat.
const branches = [
  { lon: 122.56, lat: 10.72, at: 26.61, origin: true }, // Iloilo
  { lon: 120.39, lat: 17.57, at: 27.10 }, // Vigan
  { lon: 121.73, lat: 17.61, at: 27.21 }, // Tuguegarao
  { lon: 120.98, lat: 14.60, at: 27.32 }, // Manila
  { lon: 118.74, lat: 9.74, at: 27.59 }, // Puerto Princesa
  { lon: 123.89, lat: 10.32, at: 27.70 }, // Cebu
  { lon: 125.00, lat: 11.25, at: 27.81 }, // Tacloban
  { lon: 122.08, lat: 6.92, at: 28.08 }, // Zamboanga
  { lon: 124.65, lat: 8.48, at: 28.19 }, // Cagayan de Oro
  { lon: 125.61, lat: 7.08, at: 28.30 }, // Davao
];

export function ExpansionMap({ frame }: { frame: number }) {
  if (frame < Math.round(expansionStart * FPS) || frame >= Math.round(expansionEnd * FPS)) return null;
  // Reveal the map from the green storefront, then let the origin marker land.
  const ageFrames = frame - Math.round(expansionStart * FPS);
  const radius = interpolate(ageFrames, [0, 11], [0, 95], {extrapolateRight:"clamp"});
  const zoom = interpolate(frame / FPS, [expansionStart, expansionEnd], [.96, 1.035],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{
      clipPath: `circle(${radius}% at 64% 50%)`,
      backgroundColor: "#b8e0e5",
      backgroundImage: "radial-gradient(ellipse at 54% 49%, #d6eef0 12%, #91c6d8 100%)",
      overflow: "hidden",
    }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
          <defs>
            <pattern id="expansion-grid" width="80" height="80" patternUnits="userSpaceOnUse">
              <path d="M80 0H0V80" fill="none" stroke="#477e8b" strokeOpacity=".16" strokeWidth="1.5" />
            </pattern>
          </defs>
          <rect x="75" y="285" width="930" height="1310" rx="44" fill="url(#expansion-grid)"
            stroke="#477e8b" strokeOpacity=".23" strokeWidth="3" />
        </svg>
        <Img src={outlineSrc} alt="" style={{ width: "100%", height: "100%", position: "absolute",
          filter: "drop-shadow(0 7px 0 #35697545)" }} />
        {ageFrames >= 17 && ageFrames < 38 && (
          <svg viewBox="0 0 1080 1920" style={{ position:"absolute", inset:0 }}>
            <circle cx="547.48" cy="1104.4" r={16 + (ageFrames-17)*4}
              fill="none" stroke="#056737" strokeWidth="7" opacity={(38-ageFrames)/21}/>
          </svg>
        )}
        {branches.map(({ lon, lat, at, origin }) => {
          const age = frame - Math.round(at * FPS);
          if (age < 0) return null;
          const scale = spring({ frame: age, fps: FPS, config: { damping: 12, stiffness: 190, mass: .65 } });
          // Equirectangular projection authored into philippines-outline.svg.
          const x = 535 + (lon - 122.4) * 78;
          const y = 938 - (lat - 12.8) * 80;
          return (
            <div key={at} style={{ position: "absolute", left: x, top: y,
              transformOrigin: "50% calc(100% - 5px)", transform: `translate(-50%, -100%) scale(${scale})`,
              display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ background: "#056737", border: "4px solid #fff4cf", borderRadius: 10,
                padding: "2px 4px", boxShadow: "0 3px 0 #254f48" }}>
                <Img src={mangInasalLogo} alt="Mang Inasal" style={{ width: 81, height: "auto", display: "block" }} />
              </div>
              <div style={{ width: 4, height: 12, background: "#254f48" }} />
              <div style={{ borderRadius: "50%", width: 15, height: 15,
                background: origin ? "#f9be45" : "#fff4cf", border: "3px solid #254f48" }} />
            </div>
          );
        })}
      </AbsoluteFill>
      <div style={{ position: "absolute", top: 165, left: 0, right: 0, textAlign: "center",
        color: "#254f48", fontFamily: "'Arial Black', Arial, sans-serif", fontWeight: 900, fontSize: 86 }}>
        Pilipinas
      </div>
    </AbsoluteFill>
  );
}
