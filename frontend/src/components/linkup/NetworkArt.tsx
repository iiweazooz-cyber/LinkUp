/** Decoration for the home banners and the log in and sign up pages: you in the middle,
 *  connected to people around you.
 *  The dots use the tag colours (skills orange, interests green, goals blue). */
const nodes = [
  { x: 132, y: 58, r: 9, c: "var(--color-skill-fg)" },
  { x: 92, y: 150, r: 7, c: "var(--color-goal-fg)" },
  { x: 196, y: 186, r: 11, c: "var(--color-interest-fg)" },
  { x: 236, y: 28, r: 6, c: "var(--color-interest-fg)" },
  { x: 372, y: 46, r: 11, c: "var(--color-goal-fg)" },
  { x: 430, y: 128, r: 9, c: "var(--color-skill-fg)" },
  { x: 356, y: 196, r: 7, c: "var(--color-meter)" },
  { x: 476, y: 52, r: 5, c: "var(--color-interest-fg)" },
  { x: 40, y: 80, r: 4, c: "var(--color-meter)" },
];
const center = { x: 280, y: 112 };
// Links from you to five people, and a few between people.
const fromCenter = [0, 2, 4, 5, 6];
const between: [number, number][] = [
  [0, 3],
  [0, 1],
  [1, 2],
  [4, 7],
  [4, 5],
  [5, 6],
  [0, 8],
];

export function NetworkArt({ initials, className }: { initials: string; className?: string }) {
  return (
    <svg viewBox="0 0 520 224" className={className} aria-hidden fill="none" preserveAspectRatio="xMidYMid meet">
      {between.map(([a, b]) => (
        <line key={`${a}-${b}`} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y} stroke="white" strokeOpacity="0.14" strokeWidth="1.5" />
      ))}
      {fromCenter.map((i) => (
        <line key={i} x1={center.x} y1={center.y} x2={nodes[i].x} y2={nodes[i].y} stroke="white" strokeOpacity="0.3" strokeWidth="2" />
      ))}
      {nodes.map((n, i) => (
        <g key={i}>
          <circle cx={n.x} cy={n.y} r={n.r + 7} fill={n.c} fillOpacity="0.14" />
          <circle cx={n.x} cy={n.y} r={n.r} fill={n.c} />
        </g>
      ))}
      <circle cx={center.x} cy={center.y} r="44" fill="var(--color-meter)" fillOpacity="0.12" />
      <circle cx={center.x} cy={center.y} r="31" fill="var(--color-meter)" />
      <text
        x={center.x}
        y={center.y + 7}
        textAnchor="middle"
        fontFamily='"Bricolage Grotesque Variable", sans-serif'
        fontWeight="700"
        fontSize="20"
        fill="var(--color-rank-fg)"
      >
        {initials}
      </text>
    </svg>
  );
}
