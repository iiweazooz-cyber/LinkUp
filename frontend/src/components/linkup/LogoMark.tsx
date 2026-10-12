/** LinkUp logo mark ("Linked letters"): the L and U of LinkUp overlap, and the part
 *  they share turns deep teal, which is what two people have in common. */
export function LogoMark({ size = 32, onDark = false }: { size?: number; onDark?: boolean }) {
  const l = onDark ? "#7FD3C6" : "#0F766E";
  const u = "#F2B33D";
  const shared = onDark ? "#FFFFFF" : "#0B3F3B";
  const id = onDark ? "lu-mask-dark" : "lu-mask";
  const L = "M13 9 V45 H37";
  const U = "M30 19 V35 A11 11 0 0 0 52 35 V19";
  const stroke = { fill: "none", strokeWidth: 12, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false">
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <path d={L} stroke="#fff" {...stroke} />
        </mask>
      </defs>
      <path d={L} stroke={l} {...stroke} />
      <path d={U} stroke={u} {...stroke} />
      <path d={U} stroke={shared} mask={`url(#${id})`} {...stroke} />
    </svg>
  );
}
