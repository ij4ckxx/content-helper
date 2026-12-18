"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Aperture, Download, Images, Layers3, Maximize2, Menu, Scissors, X } from "lucide-react";
import { useState } from "react";

const links = [
  { href: "/tools/image-splitter", label: "Image splitter", description: "Split and prepare frames", icon: Scissors },
  { href: "/tools/resize", label: "Resize & presets", description: "Resize for every canvas", icon: Maximize2 },
  { href: "/tools/batch", label: "Batch processor", description: "Process image queues", icon: Layers3 },
  { href: "/tools/media-downloader", label: "Media downloader", description: "Save public videos & images", icon: Download },
  { href: "/projects", label: "Projects", description: "Scenes and storyboards", icon: Images },
];

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger asChild>
      <button type="button" className="grid size-10 place-items-center rounded-xl border border-line bg-panel text-muted transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral md:hidden" aria-label="Open navigation menu">
        <Menu size={19} />
      </button>
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm data-[state=closed]:animate-[fade-out_.15s_ease-out] data-[state=open]:animate-[fade-in_.2s_ease-out]" />
      <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-[min(88vw,360px)] flex-col border-l border-line bg-background p-5 shadow-2xl focus:outline-none data-[state=closed]:animate-[slide-out_.2s_ease-in] data-[state=open]:animate-[slide-in_.25s_ease-out]" aria-describedby="mobile-navigation-description">
        <div className="flex items-center justify-between">
          <Dialog.Title className="flex items-center gap-2 text-lg font-bold"><span className="grid size-9 place-items-center rounded-xl bg-coral text-white"><Aperture size={19} /></span>Navigation</Dialog.Title>
          <Dialog.Close className="grid size-10 place-items-center rounded-xl border border-line text-muted hover:bg-panel hover:text-foreground" aria-label="Close navigation menu"><X size={19} /></Dialog.Close>
        </div>
        <Dialog.Description id="mobile-navigation-description" className="mt-4 text-sm leading-6 text-muted">Choose a local creator tool. Your source images stay in this browser.</Dialog.Description>
        <nav className="mt-7 grid gap-2" aria-label="Mobile navigation">
          {links.map((link) => { const active = pathname === link.href || pathname.startsWith(`${link.href}/`); return <Link key={link.href} href={link.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined} className={`flex min-h-16 items-center gap-3 rounded-2xl border p-3 transition ${active ? "border-coral/40 bg-coral/10" : "border-transparent hover:border-line hover:bg-panel"}`}><span className={`grid size-10 place-items-center rounded-xl ${active ? "bg-coral text-white" : "bg-panel text-muted"}`}><link.icon size={18} /></span><span><strong className="block text-sm">{link.label}</strong><small className="mt-0.5 block text-muted">{link.description}</small></span></Link>; })}
        </nav>
        <Link href="/" onClick={() => setOpen(false)} className="mt-auto rounded-xl border border-line bg-panel px-4 py-3 text-center text-sm font-semibold hover:bg-panel-hover">Back to home</Link>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
