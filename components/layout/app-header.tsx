import Link from "next/link";
import { Aperture } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { MobileNavigation } from "@/components/layout/mobile-navigation";

const links = [{ href: "/tools/image-splitter", label: "Splitter" }, { href: "/tools/resize", label: "Resize" }, { href: "/tools/batch", label: "Batch" }, { href: "/tools/media-downloader", label: "Downloader" }, { href: "/projects", label: "Projects" }];

export function AppHeader() {
  return <header className="sticky top-0 z-40 border-b border-line/80 bg-background/85 backdrop-blur-xl"><div className="mx-auto flex h-16 max-w-[1500px] items-center gap-2 px-4 sm:px-6"><Link href="/" className="flex items-center gap-2 font-bold tracking-tight"><span className="grid size-9 place-items-center rounded-xl bg-coral text-white"><Aperture size={20} /></span><span>Frameforge</span></Link><nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Main navigation">{links.map((link) => <Link key={link.href} href={link.href} className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-panel hover:text-foreground">{link.label}</Link>)}</nav><div className="ml-auto md:ml-1"><ThemeToggle /></div><MobileNavigation /></div></header>;
}
