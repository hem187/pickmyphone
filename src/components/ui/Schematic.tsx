const COIL = Array.from({ length: 11 }, (_, i) => 70 + i * 13);
const GRILLE = Array.from({ length: 24 }, (_, i) => [1040 + (i % 8) * 20, 742 + Math.floor(i / 8) * 20]);
const SCREWS = [[96, 92], [560, 70], [1330, 120], [1364, 560], [640, 820], [70, 640], [930, 470]];

/** Line drawing of phone internals: charging coil, camera housings, chips, cables and screws. Decorative. */
export function Schematic() {
  return (
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="schematic absolute inset-0 h-full w-full" fill="none" stroke="rgb(var(--fg))" strokeWidth="1.2">
      <g>{COIL.map((r) => <circle key={r} cx="1130" cy="400" r={r} />)}<path d="M1200 400h170v-170h70M1187 440h200v60h53" /></g>
      <g>
        {[[190, 210, 78], [190, 400, 78], [360, 305, 62]].map(([x, y, r]) => <g key={`${x}-${y}`}><rect x={x - r - 10} y={y - r - 10} width={r * 2 + 20} height={r * 2 + 20} rx="18" /><circle cx={x} cy={y} r={r} /><circle cx={x} cy={y} r={r * 0.72} /><circle cx={x} cy={y} r={r * 0.36} /></g>)}
        <path d="M278 210h150a24 24 0 0 1 24 24v40M278 400h120a24 24 0 0 0 24-24M432 305h110" />
      </g>
      <g>
        <rect x="560" y="150" width="190" height="150" rx="10" /><rect x="585" y="175" width="140" height="100" rx="4" />
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${575 + i * 20} 300v${26 + (i % 3) * 16}h${(i % 2 ? -1 : 1) * 14}v30`} />)}
        {[[790, 160, 70, 46], [790, 226, 46, 60], [860, 160, 34, 90], [470, 180, 60, 36]].map(([x, y, w, h]) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="5" />)}
      </g>
      <g><rect x="90" y="600" width="430" height="230" rx="26" /><path d="M90 645h430M150 600V480M170 600V480M190 600V500h60" /><rect x="600" y="600" width="46" height="260" rx="10" /><path d="M612 600V400h120M623 600V420h109M634 600V440h98" /></g>
      <g><rect x="1015" y="715" width="190" height="90" rx="24" />{GRILLE.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" />)}<rect x="770" y="790" width="150" height="54" rx="27" /><rect x="792" y="808" width="106" height="18" rx="9" /></g>
      <g>{SCREWS.map(([x, y]) => <g key={`${x}-${y}`}><circle cx={x} cy={y} r="15" /><path d={`M${x - 7} ${y}h14M${x} ${y - 7}v14`} /></g>)}</g>
    </svg>
  );
}
