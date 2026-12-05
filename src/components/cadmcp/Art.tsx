import type { ArtKind } from "@/lib/cadmcp/services";

/** Conceptual illustrations drawn as SVG (no screenshots, no stock images). Every one is labelled as conceptual. */
const G = "#46a329", L = "#8fd16d", D = "#0b1410", M = "#1a2a20", T = "#d7e6d0";
const box = (x: number, y: number, w: number, h: number, label: string, sub?: string, hi = false) => (
  <g key={label}><rect x={x} y={y} width={w} height={h} rx={10} fill={hi ? "#143a1e" : M} stroke={hi ? L : G} strokeWidth={1.5} />
    <text x={x + w / 2} y={y + h / 2 - (sub ? 4 : -5)} textAnchor="middle" fill={T} fontSize={17} fontFamily="Georgia, serif">{label}</text>
    {sub && <text x={x + w / 2} y={y + h / 2 + 17} textAnchor="middle" fill="#9db894" fontSize={12} fontFamily="Georgia, serif">{sub}</text>}</g>);
const arrow = (x1: number, x2: number, y: number) => <g key={`${x1}-${y}`}><line x1={x1} y1={y} x2={x2 - 8} y2={y} stroke={L} strokeWidth={2} /><path d={`M${x2 - 10} ${y - 6} L${x2} ${y} L${x2 - 10} ${y + 6} Z`} fill={L} /></g>;

function Motif({ kind }: { kind: ArtKind }) {
  switch (kind) {
    case "mcp": return <g>{box(40, 150, 170, 90, "AI assistant", "MCP client")}{arrow(210, 280, 195)}{box(280, 150, 170, 90, "MCP server", "approved tools", true)}{arrow(450, 520, 195)}{box(520, 150, 170, 90, "Revit plugin", "Revit API")}<path d="M605 240 v50" stroke={L} strokeWidth={2} />{box(520, 290, 170, 70, "BIM model")}</g>;
    case "bim": return <g stroke={G} strokeWidth={1.6} fill="none"><path d="M200 330 L400 400 L600 330 L600 170 L400 240 L200 170 Z" fill={M} /><path d="M400 240 V400 M200 170 L400 100 L600 170" /><path d="M200 250 L400 320 L600 250 M300 205 V365 M500 205 V365" stroke={L} opacity={0.7} /><rect x={430} y={300} width={40} height={60} transform="skewY(-12) translate(0 70)" /></g>;
    case "cad": return <g stroke={G} strokeWidth={1.6} fill="none"><g opacity={0.25}>{Array.from({ length: 15 }, (_, i) => <path key={i} d={`M${60 + i * 50} 60 V380 M60 ${60 + i * 24} H760`} />)}</g><path d="M140 120 H520 V260 H400 V340 H140 Z" stroke={L} strokeWidth={2.4} /><path d="M140 200 H300 M300 120 V200 M400 260 V120 M520 190 H600 V320 H520" /><circle cx={600} cy={190} r={26} /><path d="M140 100 H520 M120 120 V340" stroke="#9db894" strokeDasharray="5 4" /></g>;
    case "civil": return <g fill="none" stroke={G} strokeWidth={1.4}>{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M30 ${330 - i * 36} C 200 ${250 - i * 30}, 330 ${380 - i * 40}, 520 ${290 - i * 34} S 700 ${220 - i * 24}, 780 ${260 - i * 30}`} opacity={0.35 + i * 0.1} />)}<path d="M60 360 C 250 330, 330 220, 520 200 S 700 120, 770 90" stroke={L} strokeWidth={3} /><path d="M60 372 C 250 342, 330 232, 520 212 S 700 132, 770 102" stroke={L} strokeWidth={1.4} strokeDasharray="6 5" /></g>;
    case "sketchup": return <g stroke={G} strokeWidth={1.6} fill={M}><path d="M260 250 L400 320 L540 250 L400 180 Z" /><path d="M260 250 V330 L400 400 V320 Z" /><path d="M400 320 V400 L540 330 V250 Z" /><path d="M330 215 L400 180 L470 215 L400 250 Z" fill="#143a1e" stroke={L} /><path d="M330 215 V175 L400 140 V180" fill="none" stroke={L} strokeDasharray="5 4" /></g>;
    default: return <g>{[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={150} y={80 + i * 66} width={500} height={46} rx={8} fill={M} stroke={G} /><rect x={170} y={94 + i * 66} width={16} height={16} rx={3} fill="none" stroke={L} strokeWidth={1.5} />{i % 2 === 0 ? <path d={`M${173} ${103 + i * 66} l4 5 l8 -10`} stroke={L} strokeWidth={2.4} fill="none" /> : <path d={`M${174} ${98 + i * 66} l9 9 M${183} ${98 + i * 66} l-9 9`} stroke="#e0b44a" strokeWidth={2.2} />}<rect x={210} y={100 + i * 66} width={150 + ((i * 53) % 150)} height={8} rx={4} fill="#355a3d" /><rect x={560} y={96 + i * 66} width={70} height={14} rx={7} fill={i % 2 === 0 ? "#1f5a2b" : "#6a4e12"} /></g>)}</g>;
  }
}
export default function Art({ kind, className = "", caption = true }: { kind: ArtKind; className?: string; caption?: boolean }) {
  return (
    <figure className={`overflow-hidden rounded-2xl border border-stone-800 bg-[#0b1410] ${className}`} data-testid="art">
      <svg viewBox="0 0 800 450" role="img" aria-label="Conceptual illustration of engineering software connecting to CAD and BIM models" className="block h-auto w-full">
        <rect width="800" height="450" fill={D} /><g opacity={0.12} stroke={L}>{Array.from({ length: 17 }, (_, i) => <line key={i} x1={i * 50} y1="0" x2={i * 50} y2="450" />)}{Array.from({ length: 10 }, (_, i) => <line key={`h${i}`} x1="0" y1={i * 50} x2="800" y2={i * 50} />)}</g>
        <Motif kind={kind} />
      </svg>
      {caption && <figcaption className="border-t border-stone-800 px-3 py-1.5 text-[11px] text-stone-400">Conceptual illustration, not a screenshot of a product.</figcaption>}
    </figure>
  );
}
