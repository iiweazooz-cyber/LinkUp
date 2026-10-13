import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/format";

type Variant = "primary" | "soft" | "secondary" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-cta-bg text-cta-fg border-[1.5px] border-cta-border hover:bg-cta-hover disabled:opacity-50",
  soft: "bg-brand-tint text-brand-ink hover:brightness-110 disabled:opacity-50",
  secondary: "bg-chip text-ink hover:brightness-110 disabled:opacity-50",
  outline: "bg-transparent text-brand-ink border-[1.5px] border-brand hover:bg-brand-tint disabled:opacity-50",
  ghost: "bg-transparent text-brand-ink hover:bg-brand-tint disabled:opacity-50",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-[14px] gap-1.5",
  md: "h-10 px-4 text-[14px] gap-2",
  lg: "h-11 px-5 text-[15px] gap-2",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex select-none items-center justify-center whitespace-nowrap rounded-xl font-bold transition-colors",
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
