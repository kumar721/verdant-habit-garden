"use client";

import type { GrowthStageKey } from "@/lib/plants-catalog";

interface PlantArtworkProps {
  slug: string;
  stage?: GrowthStageKey;
  accentColor?: string;
  secondaryColor?: string;
  locked?: boolean;
  thirsty?: boolean;
  showSoil?: boolean;
  animate?: boolean;
  className?: string;
}

function SoilMound({ thirsty }: { thirsty?: boolean }) {
  const base = thirsty ? "#9E846C" : "#6F4E37";
  const top = thirsty ? "#B89B80" : "#876246";
  const dark = thirsty ? "#7B634E" : "#563B27";
  return (
    <g>
      <ellipse cx="50" cy="84" rx="28" ry="8.5" fill={dark} opacity="0.32" />
      <path
        d="M24 81C24 73 35.5 68.5 50 68.5C64.5 68.5 76 73 76 81C76 84.5 64 87.5 50 87.5C36 87.5 24 84.5 24 81Z"
        fill={base}
      />
      <ellipse cx="50" cy="76.5" rx="21" ry="6.2" fill={top} opacity="0.6" />
      <circle cx="38" cy="79" r="1.4" fill={dark} opacity="0.5" />
      <circle cx="61" cy="78" r="1.8" fill={dark} opacity="0.45" />
      <circle cx="52" cy="81.5" r="1.2" fill="#D2B59A" opacity="0.35" />
    </g>
  );
}

function FlourishAura({ color }: { color: string }) {
  return (
    <g>
      <circle cx="50" cy="40" r="28" fill={color} opacity="0.16" />
      <circle cx="50" cy="38" r="19" fill="#FFF3C4" opacity="0.28" />
      <circle cx="24" cy="30" r="2.2" fill="#F4C95D" className="pollen-float" />
      <circle
        cx="77"
        cy="26"
        r="1.9"
        fill="#FFF5CC"
        className="pollen-float"
        style={{ animationDelay: "1.4s" }}
      />
      <circle
        cx="72"
        cy="50"
        r="1.5"
        fill="#F4C95D"
        className="pollen-float"
        style={{ animationDelay: "2.3s" }}
      />
      <circle
        cx="29"
        cy="49"
        r="1.6"
        fill="#FFF5CC"
        className="pollen-float"
        style={{ animationDelay: "0.8s" }}
      />
    </g>
  );
}

function MarigoldBloom({ cx, cy, scale = 1, accent, secondary }: { cx: number; cy: number; scale?: number; accent: string; secondary: string }) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((ang) => (
        <ellipse
          key={ang}
          cx="0"
          cy="-7.5"
          rx="4.2"
          ry="6.8"
          fill={accent}
          transform={`rotate(${ang})`}
        />
      ))}
      {[22, 67, 112, 157, 202, 247, 292, 337].map((ang) => (
        <ellipse
          key={ang}
          cx="0"
          cy="-5.2"
          rx="3.2"
          ry="4.8"
          fill={secondary}
          transform={`rotate(${ang})`}
        />
      ))}
      <circle cx="0" cy="0" r="4.2" fill="#B76A0C" />
      <circle cx="-1" cy="-1" r="1.4" fill="#FBE6A4" opacity="0.7" />
    </g>
  );
}

function SakuraCluster({ cx, cy, scale = 1, accent, secondary }: { cx: number; cy: number; scale?: number; accent: string; secondary: string }) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      {[0, 72, 144, 216, 288].map((ang) => (
        <ellipse
          key={ang}
          cx="0"
          cy="-5"
          rx="3.4"
          ry="4.6"
          fill={secondary}
          transform={`rotate(${ang})`}
        />
      ))}
      <circle cx="0" cy="0" r="2.2" fill={accent} />
      <circle cx="0" cy="0" r="1" fill="#FFF3B0" />
    </g>
  );
}

function OrchidBloom({ cx, cy, scale = 1, accent, secondary }: { cx: number; cy: number; scale?: number; accent: string; secondary: string }) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      <ellipse cx="0" cy="-7" rx="3.4" ry="6.2" fill={secondary} />
      <ellipse cx="-6.8" cy="-1.5" rx="6.2" ry="4" fill={accent} transform="rotate(-12 -6.8 -1.5)" />
      <ellipse cx="6.8" cy="-1.5" rx="6.2" ry="4" fill={accent} transform="rotate(12 6.8 -1.5)" />
      <ellipse cx="-4.2" cy="5.2" rx="3.6" ry="5" fill={secondary} transform="rotate(24 -4.2 5.2)" />
      <ellipse cx="4.2" cy="5.2" rx="3.6" ry="5" fill={secondary} transform="rotate(-24 4.2 5.2)" />
      <circle cx="0" cy="0.5" r="2.6" fill="#FFE680" />
    </g>
  );
}

function renderMaturePlant(
  slug: string,
  stage: GrowthStageKey,
  accent: string,
  secondary: string
) {
  const isFull = stage === "flourishing";

  switch (slug) {
    case "sunburst-marigold":
      return (
        <g>
          {/* Stems */}
          <path d="M50 75Q48 56 50 38" stroke="#3C7D4C" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M50 75Q41 62 34 48" stroke="#3C7D4C" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M50 75Q59 62 67 49" stroke="#3C7D4C" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          {/* Leaves */}
          <path d="M49 62C39 60 33 56 30 51C36 51 44 54 49 62Z" fill="#4D915C" />
          <path d="M51 60C61 58 67 54 70 49C64 49 56 52 51 60Z" fill="#3F814E" />
          <path d="M49 69C41 68 35 66 31 62C37 61 44 63 49 69Z" fill="#5BA168" />
          <path d="M51 68C59 67 65 65 69 61C63 60 56 62 51 68Z" fill="#4A8D58" />
          {/* Blooms */}
          <MarigoldBloom cx={50} cy={35} scale={isFull ? 1.18 : 1.02} accent={accent} secondary={secondary} />
          <MarigoldBloom cx={34} cy={46} scale={isFull ? 0.85 : 0.68} accent={accent} secondary={secondary} />
          <MarigoldBloom cx={67} cy={47} scale={isFull ? 0.88 : 0.68} accent={accent} secondary={secondary} />
          {isFull && (
            <>
              <MarigoldBloom cx={42} cy={22} scale={0.6} accent={accent} secondary={secondary} />
              <MarigoldBloom cx={60} cy={24} scale={0.55} accent={accent} secondary={secondary} />
            </>
          )}
        </g>
      );

    case "sweet-mint":
      return (
        <g>
          <path d="M50 75Q49 55 50 32" stroke="#2D6A4F" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <path d="M50 74Q40 60 35 45" stroke="#2D6A4F" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M50 74Q61 60 66 44" stroke="#2D6A4F" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          {/* Layered mint pairs */}
          {[63, 52, 41].map((y, idx) => (
            <g key={y}>
              <path
                d={`M50 ${y}C39 ${y - 2} 31 ${y - 9} 34 ${y - 14}C41 ${y - 13} 48 ${y - 8} 50 ${y}Z`}
                fill={idx % 2 === 0 ? accent : "#49A071"}
              />
              <path
                d={`M50 ${y}C61 ${y - 2} 69 ${y - 9} 66 ${y - 14}C59 ${y - 13} 52 ${y - 8} 50 ${y}Z`}
                fill={idx % 2 === 0 ? secondary : "#64B688"}
              />
            </g>
          ))}
          {/* Side leaves */}
          <path d="M37 54C28 53 23 48 25 43C31 44 36 48 37 54Z" fill={secondary} />
          <path d="M63 54C72 53 77 48 75 43C69 44 64 48 63 54Z" fill={accent} />
          {/* Crown tuft */}
          <ellipse cx="50" cy="27" rx="5" ry="7.5" fill={secondary} />
          {isFull && (
            <>
              <circle cx="50" cy="19" r="3.4" fill="#F4FBF6" />
              <circle cx="35" cy="40" r="2.6" fill="#E9F7EE" />
              <circle cx="66" cy="39" r="2.6" fill="#E9F7EE" />
              <circle cx="47" cy="21" r="2" fill="#FFFFFF" />
            </>
          )}
        </g>
      );

    case "emerald-fern":
      return (
        <g>
          {/* Central frond */}
          <path d="M50 76Q48 48 52 22" stroke="#265A3F" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          {[62, 53, 44, 35, 27].map((y, idx) => {
            const w = 13 - idx * 2;
            return (
              <g key={y}>
                <ellipse cx={49 - w * 0.55} cy={y} rx={w * 0.65} ry="3" fill={accent} transform={`rotate(-18 ${49 - w * 0.55} ${y})`} />
                <ellipse cx={51 + w * 0.55} cy={y - 1} rx={w * 0.65} ry="3" fill={secondary} transform={`rotate(18 ${51 + w * 0.55} ${y - 1})`} />
              </g>
            );
          })}
          {/* Left arching frond */}
          <path d="M50 75Q33 60 22 39" stroke="#2A6346" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          {[
            [39, 64, 9],
            [33, 56, 8],
            [28, 48, 6.5],
            [24, 42, 5],
          ].map(([x, y, rx]) => (
            <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={rx} ry="2.8" fill={secondary} transform={`rotate(-36 ${x} ${y})`} />
          ))}
          {/* Right arching frond */}
          <path d="M50 75Q68 60 78 39" stroke="#2A6346" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          {[
            [61, 64, 9],
            [67, 56, 8],
            [72, 48, 6.5],
            [76, 42, 5],
          ].map(([x, y, rx]) => (
            <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={rx} ry="2.8" fill={accent} transform={`rotate(36 ${x} ${y})`} />
          ))}
          {isFull && (
            <>
              <path d="M50 74Q39 48 31 28" stroke="#39825C" strokeWidth="1.8" fill="none" strokeLinecap="round" />
              <circle cx="31" cy="27" r="3" fill="#B5E0BF" />
              <path d="M50 74Q63 48 70 28" stroke="#39825C" strokeWidth="1.8" fill="none" strokeLinecap="round" />
              <circle cx="70" cy="27" r="3" fill="#B5E0BF" />
            </>
          )}
        </g>
      );

    case "lavender-spire":
      return (
        <g>
          {/* Narrow silvery foliage */}
          <path d="M50 76Q40 64 29 58" stroke="#6D8C78" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M50 76Q60 64 71 58" stroke="#6D8C78" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          {/* Three tall stems */}
          {[
            { x: 35, top: 32, tilt: -10 },
            { x: 50, top: 19, tilt: 0 },
            { x: 65, top: 30, tilt: 10 },
          ].map((spire, si) => (
            <g key={si} transform={`rotate(${spire.tilt} 50 76)`}>
              <path d={`M50 76L50 ${spire.top + 10}`} stroke="#5C806A" strokeWidth="2.3" strokeLinecap="round" />
              {[0, 6, 12, 18, 24].map((dy, bi) => (
                <g key={bi}>
                  <ellipse
                    cx={47.5}
                    cy={spire.top + dy}
                    rx={bi === 0 ? 2.8 : 4.2}
                    ry="2.6"
                    fill={bi % 2 === 0 ? secondary : accent}
                  />
                  <ellipse
                    cx={52.5}
                    cy={spire.top + dy + 2}
                    rx={bi === 0 ? 2.8 : 4.2}
                    ry="2.6"
                    fill={bi % 2 === 0 ? accent : secondary}
                  />
                </g>
              ))}
              <ellipse cx="50" cy={spire.top - 3} rx="3" ry="4" fill={secondary} />
            </g>
          ))}
          {isFull && (
            <>
              <circle cx="50" cy="14" r="2.2" fill="#EAE2FF" />
              <circle cx="29" cy="30" r="2" fill="#DDD3F7" />
              <circle cx="71" cy="28" r="2" fill="#DDD3F7" />
            </>
          )}
        </g>
      );

    case "terracotta-tulip":
      return (
        <g>
          {/* Broad cupped leaves */}
          <path d="M48 76C34 69 27 53 31 38C39 46 46 58 48 76Z" fill="#468356" />
          <path d="M52 76C66 69 73 53 69 38C61 46 54 58 52 76Z" fill="#3B7249" />
          {/* Main stem */}
          <path d="M50 76Q49 56 50 38" stroke="#3D784C" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          {/* Side tulip */}
          <path d="M50 75Q39 58 34 45" stroke="#3D784C" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <g transform="translate(34, 41) rotate(-18) scale(0.76)">
            <path d="M-8 0C-8 -11 -2 -16 0 -17C2 -16 8 -11 8 0C8 6 4 9 0 9C-4 9 -8 6 -8 0Z" fill={secondary} />
            <path d="M-8 -1C-5 -9 -1 -12 0 -12C1 -12 5 -9 8 -1C6 5 3 8 0 8C-3 8 -6 5 -8 -1Z" fill={accent} />
          </g>
          {/* Center main tulip */}
          <g transform={`translate(50, 34) scale(${isFull ? 1.15 : 1})`}>
            <path d="M-11 0C-11 -14 -4 -21 0 -22C4 -21 11 -14 11 0C11 8 6 12 0 12C-6 12 -11 8 -11 0Z" fill={secondary} />
            <path d="M-6 -1C-6 -12 -2 -19 0 -20C2 -19 6 -12 6 -1C6 7 3 11 0 11C-3 11 -6 7 -6 -1Z" fill={accent} />
            <path d="M-11 -2C-6 -9 -2 -10 0 -9C-2 1 -2 8 -6 10C-9 8 -11 4 -11 -2Z" fill={accent} opacity="0.88" />
          </g>
          {isFull && (
            <>
              <path d="M50 75Q61 58 67 44" stroke="#3D784C" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              <g transform="translate(67, 40) rotate(18) scale(0.78)">
                <path d="M-8 0C-8 -11 -2 -16 0 -17C2 -16 8 -11 8 0C8 6 4 9 0 9C-4 9 -8 6 -8 0Z" fill={accent} />
                <path d="M-4 -2C-4 -10 -1 -14 0 -14C1 -14 4 -10 4 -2C4 5 2 8 0 8C-2 8 -4 5 -4 -2Z" fill={secondary} />
              </g>
            </>
          )}
        </g>
      );

    case "bluebell-iris":
      return (
        <g>
          {/* Sword leaves */}
          <path d="M47 76L34 39Q42 54 49 76Z" fill="#467F5A" />
          <path d="M53 76L66 40Q58 54 51 76Z" fill="#3B6E4E" />
          <path d="M50 76L50 34" stroke="#386D4C" strokeWidth="3" strokeLinecap="round" />
          {/* Graceful iris petals */}
          <g transform={`translate(50, 32) scale(${isFull ? 1.16 : 1})`}>
            {/* Top standards */}
            <ellipse cx="-6" cy="-7" rx="5" ry="9" fill={secondary} transform="rotate(-18 -6 -7)" />
            <ellipse cx="6" cy="-7" rx="5" ry="9" fill={secondary} transform="rotate(18 6 -7)" />
            <ellipse cx="0" cy="-10" rx="4.6" ry="8" fill={accent} />
            {/* Lower falls */}
            <path d="M0 0C-13 -2 -18 8 -12 15C-7 17 -3 10 0 0Z" fill={accent} />
            <path d="M0 0C13 -2 18 8 12 15C7 17 3 10 0 0Z" fill={accent} />
            <path d="M0 2C-5 7 -5 16 0 18C5 16 5 7 0 2Z" fill={secondary} />
            {/* Golden crest */}
            <ellipse cx="0" cy="4" rx="2.5" ry="4" fill="#F6C95E" />
          </g>
          {isFull && (
            <>
              <circle cx="33" cy="36" r="4.8" fill={secondary} />
              <circle cx="33" cy="36" r="2.2" fill="#F6C95E" />
              <circle cx="67" cy="36" r="4.8" fill={secondary} />
              <circle cx="67" cy="36" r="2.2" fill="#F6C95E" />
            </>
          )}
        </g>
      );

    case "rosemary-bonsai":
      return (
        <g>
          {/* Sculpted woody trunk */}
          <path
            d="M50 76C48 64 59 58 53 47C48 39 42 35 45 27"
            stroke="#6F5139"
            strokeWidth="5.8"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M52 58Q38 56 32 49" stroke="#6F5139" strokeWidth="3.6" strokeLinecap="round" fill="none" />
          <path d="M53 47Q66 44 71 39" stroke="#6F5139" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          {/* Foliage pads */}
          <ellipse cx="30" cy="46" rx="14" ry="7.5" fill={accent} />
          <ellipse cx="30" cy="43.5" rx="11" ry="5" fill={secondary} opacity="0.82" />
          <ellipse cx="70" cy="37" rx="12" ry="6.5" fill={accent} />
          <ellipse cx="70" cy="35" rx="9" ry="4.2" fill={secondary} opacity="0.82" />
          <ellipse cx="46" cy="24" rx={isFull ? 18 : 15} ry={isFull ? 9.5 : 8} fill={accent} />
          <ellipse cx="46" cy="21" rx={isFull ? 14 : 11} ry={isFull ? 6.5 : 5.5} fill={secondary} opacity="0.85" />
          {isFull && (
            <>
              <circle cx="38" cy="22" r="2.1" fill="#E8EEFA" />
              <circle cx="52" cy="19" r="2.3" fill="#E8EEFA" />
              <circle cx="28" cy="43" r="1.9" fill="#E8EEFA" />
              <circle cx="71" cy="35" r="1.9" fill="#E8EEFA" />
            </>
          )}
        </g>
      );

    case "cherry-blossom":
      return (
        <g>
          {/* Branching sakura trunk */}
          <path
            d="M50 76C52 62 43 56 48 44C52 34 55 29 52 24"
            stroke="#5D4238"
            strokeWidth="5.4"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M47 50Q34 45 27 37" stroke="#5D4238" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M51 41Q64 38 72 30" stroke="#5D4238" strokeWidth="3" strokeLinecap="round" fill="none" />
          {/* Blossom cloud */}
          <ellipse cx="32" cy="34" rx="15" ry="11" fill={secondary} />
          <ellipse cx="66" cy="31" rx="15" ry="10.5" fill={secondary} />
          <ellipse cx="50" cy="22" rx="19" ry="12.5" fill={accent} opacity="0.92" />
          <ellipse cx="49" cy="20" rx="14" ry="8.5" fill="#FADCE3" opacity="0.7" />
          <SakuraCluster cx={33} cy={31} scale={0.9} accent={accent} secondary="#FFFFFF" />
          <SakuraCluster cx={52} cy={19} scale={1.05} accent={accent} secondary="#FFEFF3" />
          <SakuraCluster cx={67} cy={29} scale={0.85} accent={accent} secondary="#FFFFFF" />
          {isFull && (
            <>
              <SakuraCluster cx={42} cy={28} scale={0.75} accent={accent} secondary="#FFEFF3" />
              <ellipse cx="26" cy="56" rx="2.6" ry="1.4" fill={secondary} transform="rotate(28 26 56)" className="pollen-float" />
              <ellipse cx="73" cy="52" rx="2.4" ry="1.3" fill={accent} transform="rotate(-22 73 52)" className="pollen-float" />
            </>
          )}
        </g>
      );

    case "golden-lotus":
      return (
        <g>
          {/* Broad jade lily pads */}
          <ellipse cx="34" cy="68" rx="18" ry="6.2" fill="#3B8263" />
          <ellipse cx="66" cy="68" rx="17" ry="6" fill="#2F6F52" />
          <ellipse cx="50" cy="66" rx="21" ry="7" fill="#499873" />
          {/* Outer petals */}
          <g transform={`translate(50, 52) scale(${isFull ? 1.15 : 1})`}>
            <ellipse cx="-16" cy="-2" rx="11" ry="5.5" fill={accent} transform="rotate(-12 -16 -2)" />
            <ellipse cx="16" cy="-2" rx="11" ry="5.5" fill={accent} transform="rotate(12 16 -2)" />
            <ellipse cx="-10" cy="-9" rx="7.5" ry="12" fill={secondary} transform="rotate(-28 -10 -9)" />
            <ellipse cx="10" cy="-9" rx="7.5" ry="12" fill={secondary} transform="rotate(28 10 -9)" />
            <ellipse cx="-5" cy="-14" rx="6" ry="13.5" fill="#FDE7AC" transform="rotate(-12 -5 -14)" />
            <ellipse cx="5" cy="-14" rx="6" ry="13.5" fill="#FDE7AC" transform="rotate(12 5 -14)" />
            <ellipse cx="0" cy="-16" rx="6.2" ry="14" fill="#FFF6D6" />
            <circle cx="0" cy="-6" r="4.5" fill="#C97E0A" />
            <circle cx="0" cy="-6" r="2.1" fill="#FFF1AE" />
          </g>
        </g>
      );

    case "starlight-orchid":
    default:
      return (
        <g>
          {/* Broad dark leaves */}
          <ellipse cx="37" cy="70" rx="13" ry="5.4" fill="#375D4C" transform="rotate(-16 37 70)" />
          <ellipse cx="63" cy="70" rx="13" ry="5.4" fill="#2E5141" transform="rotate(16 63 70)" />
          {/* Arching stem */}
          <path d="M50 74Q42 46 58 24Q64 17 71 21" stroke="#466F5B" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <OrchidBloom cx={48} cy={43} scale={isFull ? 1.05 : 0.92} accent={accent} secondary={secondary} />
          <OrchidBloom cx={57} cy={27} scale={isFull ? 1.08 : 0.94} accent={accent} secondary={secondary} />
          <OrchidBloom cx={70} cy={22} scale={isFull ? 0.85 : 0.72} accent={accent} secondary={secondary} />
          {isFull && (
            <>
              <OrchidBloom cx={36} cy={32} scale={0.72} accent={accent} secondary={secondary} />
              <path d="M46 47Q39 40 36 33" stroke="#466F5B" strokeWidth="2" fill="none" strokeLinecap="round" />
            </>
          )}
        </g>
      );
  }
}

export function PlantArtwork({
  slug,
  stage = "blooming",
  accentColor = "#2F6F4E",
  secondaryColor = "#89C9A3",
  locked = false,
  thirsty = false,
  showSoil = true,
  animate = true,
  className = "w-20 h-20",
}: PlantArtworkProps) {
  const swayClass = animate ? (stage === "seed" ? "" : stage === "flourishing" ? "plant-sway-slow" : "plant-sway") : "";

  return (
    <svg
      viewBox="0 0 100 94"
      fill="none"
      className={className}
      role="img"
      aria-label={`${slug} ${locked ? "locked" : stage}`}
      style={locked ? { filter: "grayscale(1) opacity(0.36)" } : undefined}
    >
      {stage === "flourishing" && !locked && <FlourishAura color={secondaryColor} />}
      {showSoil && <SoilMound thirsty={thirsty && !locked} />}

      <g className={locked ? "" : swayClass}>
        {stage === "seed" && !locked && (
          <g>
            <ellipse cx="50" cy="70" rx="5.2" ry="6.8" fill="#D5B286" transform="rotate(-18 50 70)" />
            <path d="M49 65Q50 69 51 74" stroke="#8C673E" strokeWidth="1.2" fill="none" />
            <circle cx="48.5" cy="67" r="1.1" fill="#F8E7C8" opacity="0.8" />
          </g>
        )}

        {stage === "sprout" && !locked && (
          <g>
            <path d="M50 76Q49 63 50 54" stroke="#428655" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            <path d="M50 57C42 56 36 51 37 44C44 44 49 49 50 57Z" fill="#6BB37B" />
            <path d="M50 57C58 56 64 51 63 44C56 44 51 49 50 57Z" fill="#4E9A64" />
            <circle cx="43" cy="49" r="1.4" fill="#D8F3DE" opacity="0.7" />
          </g>
        )}

        {stage === "seedling" && !locked && (
          <g>
            <path d="M50 76Q49 56 50 38" stroke="#3B7C4E" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M50 63C39 62 31 55 32 47C41 47 48 53 50 63Z" fill="#5DA56D" />
            <path d="M50 62C61 61 69 54 68 46C59 46 52 52 50 62Z" fill="#438B57" />
            <path d="M50 50C42 48 37 43 38 36C45 37 49 42 50 50Z" fill={secondaryColor} />
            <path d="M50 49C58 47 63 42 62 35C55 36 51 41 50 49Z" fill={accentColor} />
            {/* Tiny bud */}
            <ellipse cx="50" cy="34" rx="4.2" ry="6" fill={accentColor} />
            <ellipse cx="48.8" cy="33" rx="1.6" ry="3" fill={secondaryColor} opacity="0.7" />
          </g>
        )}

        {(stage === "blooming" || stage === "flourishing" || locked) &&
          renderMaturePlant(slug, locked ? "blooming" : stage, accentColor, secondaryColor)}
      </g>

      {thirsty && !locked && stage !== "seed" && (
        <g transform="translate(75, 22)">
          <circle cx="0" cy="0" r="10" fill="#EFF6FC" stroke="#8EBBE0" strokeWidth="1.4" />
          <path
            d="M0 -5.5C0 -5.5 -4.2 -0.5 -4.2 2.2C-4.2 4.5 -2.3 6.2 0 6.2C2.3 6.2 4.2 4.5 4.2 2.2C4.2 -0.5 0 -5.5 0 -5.5Z"
            fill="#4E82AE"
          />
          <circle cx="-1.3" cy="2" r="0.9" fill="#CBE4F7" />
        </g>
      )}
    </svg>
  );
}
