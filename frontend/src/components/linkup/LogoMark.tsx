/** LinkUp logo mark: two people as circles; the overlap (what they share) is the
 *  strongest colour, the idea behind LinkUp's matching. The right circle sits higher. */
export function LogoMark({ size = 32, onDark = false }: { size?: number; onDark?: boolean }) {
  const a = "#2AA597";
  const b = "#8ED6CA";
  const lens = onDark ? "#FFFFFF" : "#0B5752";
  const id = onDark ? "lu-clip-dark" : "lu-clip";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false">
      <defs>
        <clipPath id={id}>
          <circle cx="24" cy="38" r="18" />
        </clipPath>
      </defs>
      <circle cx="24" cy="38" r="18" fill={a} />
      <circle cx="41" cy="24" r="16" fill={b} />
      <circle cx="41" cy="24" r="16" fill={lens} clipPath={`url(#${id})`} />
    </svg>
  );
}
