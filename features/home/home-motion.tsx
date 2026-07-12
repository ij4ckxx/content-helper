"use client";
import type { ReactNode } from "react";
import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
export function HomeMotion({ children }: { children: ReactNode }) { const root = useRef<HTMLDivElement>(null); useGSAP(() => { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; gsap.from("[data-hero]", { opacity: 0, y: 24, duration: .7, stagger: .1, ease: "power3.out" }); gsap.from("[data-tool-card]", { opacity: 0, y: 20, duration: .55, stagger: .07, delay: .25, ease: "power2.out" }); }, { scope: root }); return <div ref={root}>{children}</div>; }
