import { useId } from "react";

/** LinkUp logo mark ("Perfect match"): three equal circles for skills, interests and
 *  networking goals. Where all three overlap is the match, shown in white. */
export function LogoMark({ size = 32 }: { size?: number }) {
  const id = useId().replace(/:/g, "");
  const r = 15;
  const A = { cx: 32, cy: 24.5 }; // interests (violet)
  const B = { cx: 23.34, cy: 39.5 }; // skills (sky)
  const C = { cx: 40.66, cy: 39.5 }; // goals (pink)
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false">
      <defs>
        <clipPath id={`${id}a`}>
          <circle {...A} r={r} />
        </clipPath>
        <clipPath id={`${id}b`}>
          <circle {...B} r={r} />
        </clipPath>
        <clipPath id={`${id}c`}>
          <circle {...C} r={r} />
        </clipPath>
        <clipPath id={`${id}ab`}>
          <circle {...B} r={r} clipPath={`url(#${id}a)`} />
        </clipPath>
      </defs>
      <circle {...A} r={r} fill="#7C5CFF" />
      <circle {...B} r={r} fill="#2EC5FF" />
      <circle {...C} r={r} fill="#FF5FA2" />
      <circle {...B} r={r} fill="#5590FF" clipPath={`url(#${id}a)`} />
      <circle {...C} r={r} fill="#A58CF5" clipPath={`url(#${id}b)`} />
      <circle {...A} r={r} fill="#C35CD6" clipPath={`url(#${id}c)`} />
      <circle {...C} r={r} fill="#FFFFFF" clipPath={`url(#${id}ab)`} />
    </svg>
  );
}
