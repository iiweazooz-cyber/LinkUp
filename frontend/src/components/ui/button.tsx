import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/format";

type Variant = "primary" | "outline" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-linear-to-r from-brand to-brand-2 text-white shadow-[0_8px_18px_-8px_rgba(108,77,242,0.6)] hover:brightness-95 disabled:from-line-strong disabled:to-line-strong disabled:shadow-none",
  outline: "bg-surface text-brand border-[1.5px] border-brand/70 hover:bg-brand-tint hover:border-brand disabled:border-line-strong disabled:text-muted",
  secondary: "bg-surface text-ink border border-line-strong hover:bg-canvas disabled:text-muted",
  ghost: "bg-transparent text-brand hover:bg-brand-tint disabled:text-muted",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-[14px] gap-1.5",
  md: "h-10 px-4 text-[14px] gap-2",
  lg: "h-11 px-5 text-[15px] gap-2",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex select-none items-center justify-center whitespace-nowrap rounded-xl font-semibold transition-colors",
    "disabled:cursor-not-allowed",
    variants[variant],
    sizes[size],
    className,
  );
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function Button({ variant = "primary", size = "md", className, type = "button", ...rest }: Props) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...rest} />;
}
