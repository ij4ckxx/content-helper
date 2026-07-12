import type { InputHTMLAttributes, LabelHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return <label className="grid gap-1.5 text-sm font-medium"><span>{label}</span>{children}{hint && !error && <span className="text-xs font-normal text-muted">{hint}</span>}{error && <span className="text-xs font-normal text-red-500" role="alert">{error}</span>}</label>;
}
export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) { return <input className={cn("min-h-10 w-full rounded-xl border border-line bg-input px-3 text-sm outline-none transition placeholder:text-muted focus:border-coral focus:ring-2 focus:ring-coral/15", className)} {...props} />; }
export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea className={cn("min-h-24 w-full resize-y rounded-xl border border-line bg-input p-3 text-sm outline-none focus:border-coral focus:ring-2 focus:ring-coral/15", className)} {...props} />; }
export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) { return <select className={cn("min-h-10 w-full rounded-xl border border-line bg-input px-3 text-sm outline-none focus:border-coral focus:ring-2 focus:ring-coral/15", className)} {...props} />; }
export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) { return <label className={cn("text-sm font-medium", className)} {...props} />; }
