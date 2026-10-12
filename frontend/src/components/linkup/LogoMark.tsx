/** LinkUp logo mark ("Linked letters"): the L and U of LinkUp overlap, and the part
 *  they share takes the darkest colour, which is what two people have in common.
 *  Colours come from the palette tokens in index.css. */
export function LogoMark({ size = 32, onHero = false }: { size?: number; onHero?: boolean }) {
  const l = onHero ? "#FFFFFF" : "var(--color-logo-l)";
  const u = onHero ? "var(--color-logo-u-on-hero)" : "var(--color-logo-u)";
  const shared = onHero ? "var(--color-logo-shared-on-hero)" : "var(--color-logo-shared)";
  const id = onHero ? "lu-mask-hero" : "lu-mask";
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
