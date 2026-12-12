import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { shotAt } from "./PLAN";
import { MathUtils } from "three";
const ramp = MathUtils.smootherstep;
const ink = "#192946",
  cream = "#fff5dc",
  amber = "#ffbb31",
  teal = "#27b9ae";
const marks = ["shell.svg", "petron.png", "caltex.png"];
function Mark({ i, x, y, h }: { i: number; x: number; y: number; h: number }) {
  return (
    <foreignObject x={x - h / 2} y={y - h / 2} width={h} height={h}>
      <Img
        src={staticFile("gasolina-martes/logos/" + marks[i])}
        style={{ width: h, height: h, objectFit: "contain" }}
      />
    </foreignObject>
  );
}
function Gap({ x, y, h }: { x: number; y: number; h: number }) {
  return (
    <path
      d={`M${x - 8} ${y}h16m-8 0v${h}m-8 0h16`}
      stroke={amber}
      strokeWidth="6"
      strokeLinecap="round"
      fill="none"
    />
  );
}
function Compare({ t, id }: { t: number; id: number }) {
  const scale = id === 3 ? 1 + 0.6 * (1 - ramp(t, 3.73, 4.57)) : 1;
  return (
    <g transform={`translate(180 320) scale(${scale}) translate(-180 -320)`}>
      <rect width="360" height="640" fill={ink} />
      {marks.map((_, i) => {
        const color = [amber, "#2458a9", "#dd3b38"][i];
        const at =
          id === 3
            ? 5.1 + i * 0.1
            : id === 4
              ? 5.97 + i * 0.1
              : id === 15
                ? 31.5
                : 69.43;
        const u = ramp(t, at, at + 0.45);
        const base = 377 - i * 19;
        const y = base - (id === 4 ? 1 - u : u) * (56 + i * 3);
        return (
          <g key={i} transform={`translate(${61 + i * 119} 0)`}>
            <rect
              x="-58"
              y="-80"
              width="116"
              height="820"
              fill={["#9cdbed", "#b6e7ee", "#92c9e4"][i]}
            />
            <path d="M-58 364v-69h32v-38h45v47h39v173H-58" fill="#75afc4" />
            <rect x="-58" y="426" width="116" height="280" fill="#59667a" />
            <rect
              x="-58"
              y="99"
              width="116"
              height="28"
              fill={color}
              stroke={ink}
              strokeWidth="3"
            />
            <rect
              x="-36"
              y="125"
              width="72"
              height="188"
              fill="#f9f3d9"
              stroke={ink}
              strokeWidth="3"
            />
            <Mark i={i} x={0} y={176} h={59} />
            <path
              d="M39 265 Q55 268 49 423 Q44 454 32 409"
              stroke={ink}
              strokeWidth="6"
              fill="none"
            />
            <rect
              x="-43"
              y="232"
              width="86"
              height="230"
              rx="9"
              fill={color}
              stroke={ink}
              strokeWidth="4"
            />
            <rect x="-35" y="245" width="70" height="161" rx="5" fill={ink} />
            <text x="0" y="272" fontSize="18" fill={cream}>
              ₱ / L
            </text>
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <path
                key={k}
                d={`M-32 ${290 + k * 19}h8`}
                stroke={cream}
                strokeWidth="2"
              />
            ))}
            <path
              d={`M-21 ${base}h42`}
              stroke={cream}
              strokeDasharray="4 3"
              strokeWidth="3"
            />
            <rect
              x="-20"
              y={y - 6}
              width="42"
              height="12"
              fill={amber}
              rx="4"
            />
            {id === 29 && u > 0.1 && <Gap x={9} y={y} h={base - y} />}
            {id === 15 && (
              <path d={`M0 99V${24 * u}`} stroke={ink} strokeWidth="5" />
            )}
            <rect x="-29" y="420" width="58" height="13" fill={ink} rx="4" />
          </g>
        );
      })}
      {id === 15 && (
        <path
          d="M-10 90 Q10 30 63 61 Q96 5 156 44 Q210 8 262 50 Q331 15 370 97V-5H-10Z"
          fill={cream}
          stroke={ink}
          strokeWidth="5"
        />
      )}
    </g>
  );
}
function Week({ t, id }: { t: number; id: number }) {
  const settle = ramp(t, 52.28, 53.4),
    reveal = ramp(t, 53.42, 54.23);
  const zoom = id === 22 ? 1 + 0.14 * (1 - ramp(t, 50.55, 51.73)) : 1;
  return (
    <g>
      <rect width="360" height="640" fill="#345575" />
      <rect
        x="10"
        y="84"
        width="340"
        height="464"
        rx="25"
        fill={ink}
        stroke="#17203a"
        strokeWidth="6"
      />
      <text x="180" y="143" fontSize="31" fill={cream}>
        MOPS
      </text>
      {id === 28 ? (
        <>
          <Gap x={180} y={163} h={56} />
          {[0, 1, 2].map((i) => {
            const x = 70 + i * 110,
              u = ramp(t, 66.43, 67.53);
            return (
              <g key={i}>
                <rect
                  x={x - 48}
                  y="291"
                  width="96"
                  height="187"
                  rx="10"
                  fill={cream}
                />
                <Mark i={i} x={x} y={322} h={42} />
                <rect
                  x={x - 36}
                  y="356"
                  width="72"
                  height="107"
                  rx="6"
                  fill="#38526b"
                />
                {Array.from({ length: 9 }, (_, j) => (
                  <rect
                    key={j}
                    x={x - 26 + (j % 3) * 19}
                    y={397 + Math.floor(j / 3) * 19}
                    width="14"
                    height="14"
                    rx="3"
                    fill={j === 8 ? amber : cream}
                  />
                ))}
                <rect
                  x={x - 26}
                  y="366"
                  width="52"
                  height="22"
                  fill={u === 1 ? teal : ink}
                />
                <Gap x={180 + (x - 180) * u} y={163 + 61 * u} h={56} />
              </g>
            );
          })}
        </>
      ) : (
        <g transform={`translate(270 325) scale(${zoom}) translate(-270 -325)`}>
          {[
            [78, 109, 68, 119, 96],
            [121, 164, 118, 175, 172],
          ].map((values, j) => {
            const mean = values.reduce((a, b) => a + b) / 5;
            return (
              <g key={j}>
                <text x={98 + j * 164} y="218" fontSize="16" fill={cream}>
                  {j ? "NGAYON" : "NAKARAAN"}
                </text>
                {values.map((h, i) => {
                  const x = 34 + j * 164 + i * 26;
                  const height =
                    (h + (mean - h) * settle) *
                    (j === 0
                      ? 1
                      : i === 4
                        ? ramp(t, 49.92, 50.53)
                        : ramp(t, 47.13 + i * 0.32, 47.63 + i * 0.32));
                  return (
                    <g key={i}>
                      <rect
                        x={x}
                        y={423 - height}
                        width="20"
                        height={height}
                        fill={j ? teal : "#98aabf"}
                        stroke={j ? "none" : cream}
                        strokeDasharray="4 3"
                      />
                      <text
                        x={x + 10}
                        y="452"
                        fill={i === 4 && j ? amber : cream}
                        fontSize="15"
                      >
                        {"LMMHB"[i]}
                      </text>
                    </g>
                  );
                })}
                <path
                  d={`M${31 + j * 164} ${423 - mean}h130`}
                  opacity={settle}
                  stroke={cream}
                  strokeWidth="4"
                />
              </g>
            );
          })}
          <path d="M28 425H332" stroke={cream} strokeWidth="3" />
          <path
            d="M197 474v7h126v-7"
            stroke={amber}
            strokeWidth="4"
            fill="none"
            opacity={ramp(t, 50.83, 51.33)}
          />
          {reveal > 0 && <Gap x={180} y={329 - 56 * reveal} h={56 * reveal} />}
        </g>
      )}
    </g>
  );
}
function Thought({ t, id }: { t: number; id: number }) {
  const open =
    id === 1
      ? ramp(t, 0.83, 1.32)
      : id === 13
        ? ramp(t, 28.33, 28.8)
        : id === 7
          ? 1 - ramp(t, 13.8, 14.12)
          : id === 30
            ? 1 - ramp(t, 71.68, 71.97)
            : 1;
  const pull = ramp(t, 30.34, 30.63);
  const fold = ramp(t, 12.86, 13.23);
  return (
    <g transform={`translate(180 155) scale(${open})`}>
      <circle
        cx="-69"
        cy="125"
        r="7"
        fill={cream}
        stroke={ink}
        strokeWidth="3"
      />
      <circle
        cx="-43"
        cy="108"
        r="13"
        fill={cream}
        stroke={ink}
        strokeWidth="3"
      />
      <path
        d="M-143 19Q-181 -28 -121 -57Q-109 -107 -52 -87Q-9 -125 34 -92Q98 -112 117 -62Q180 -44 146 10Q178 69 104 70Q74 116 16 86Q-46 116 -73 78Q-145 92 -143 19Z"
        fill={cream}
        stroke={ink}
        strokeWidth="5"
      />
      {id === 1 ? (
        <text y="24" fontSize="88" fill={ink}>
          ?
        </text>
      ) : id === 2 ? (
        marks.map((_, i) => (
          <g
            key={i}
            opacity={ramp(t, [2, 2.38, 2.94][i] - 0.08, [2, 2.38, 2.94][i])}
          >
            <Mark i={i} x={-82 + 82 * i} y={-16} h={57} />
            <text x={-82 + 82 * i} y={42} fontSize="23" fill={ink}>
              •••
            </text>
          </g>
        ))
      ) : id === 7 ? (
        <g transform={`scale(1 ${1 - 0.78 * fold})`}>
          <rect
            x="-93"
            y="-53"
            width="186"
            height="19"
            fill="#e75742"
            stroke={ink}
            strokeWidth="4"
          />
          {[-56, 0, 56].map((x) => (
            <rect
              key={x}
              x={x - 18}
              y="-24"
              width="36"
              height="73"
              fill={teal}
              stroke={ink}
              strokeWidth="4"
            />
          ))}
          <rect x="-106" y="46" width="212" height="10" fill={ink} />
        </g>
      ) : id === 6 ? (
        <g>
          {[-1, 0, 1].map((i) => (
            <g
              key={i}
              transform={`translate(${i * 84 * (1 - ramp(t, 9.2, 10.3))} 12)`}
            >
              <rect
                x="-34"
                y="-12"
                width="68"
                height="50"
                rx="12"
                fill={teal}
                stroke={ink}
                strokeWidth="4"
              />
              <text y="21" fontSize="23">
                •••
              </text>
            </g>
          ))}
          <path
            d="M-25 -76v28q-20 -16 -20 0l22 24h22v29q8 11 15 0v-38l18 -2v-41"
            transform={`translate(0 ${-12 + 20 * ramp(t, 10.5, 11.1)})`}
            fill="#d88d61"
            stroke={ink}
            strokeWidth="4"
          />
        </g>
      ) : (
        <g>
          {[-1, 0, 1].map((i) => (
            <path
              key={i}
              d={`M${i * 92} 58Q${i * 64} ${5 + 56 * ramp(t, 71.17, 71.87)} 0 ${-8 + pull * 18}`}
              stroke={ink}
              fill="none"
              strokeWidth="5"
            />
          ))}
          <path
            d={`M0 ${-8 + pull * 18}l${60 * pull - 30} -53`}
            stroke={ink}
            strokeWidth="9"
          />
          <circle
            cx={60 * pull - 30}
            cy={-61 + pull * 18}
            r="17"
            fill="#ef5141"
            stroke={ink}
            strokeWidth="4"
          />
        </g>
      )}
    </g>
  );
}
export function Inserts() {
  const t = useCurrentFrame() / 30,
    id = shotAt(t);
  if (![1, 2, 3, 4, 6, 7, 13, 14, 15, 21, 22, 23, 28, 29, 30].includes(id))
    return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 360 640"
        textAnchor="middle"
        fontFamily="Arial"
        fontWeight="900"
      >
        {[3, 4, 15, 29].includes(id) ? (
          <Compare t={t} id={id} />
        ) : [21, 22, 23, 28].includes(id) ? (
          <Week t={t} id={id} />
        ) : (
          <Thought t={t} id={id} />
        )}
      </svg>
    </AbsoluteFill>
  );
}
