import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Button({ className, variant = "primary", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  return <button className={cn("inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral disabled:pointer-events-none disabled:opacity-45", variant === "primary" && "bg-coral text-white shadow-sm hover:bg-coral-strong", variant === "secondary" && "border border-line bg-panel text-foreground hover:bg-panel-hover", variant === "ghost" && "text-muted hover:bg-panel-hover hover:text-foreground", variant === "danger" && "bg-red-600 text-white hover:bg-red-700", className)} {...props} />;
}
