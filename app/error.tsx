"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ unstable_retry }: { error: Error; unstable_retry: () => void }) { return <main className="mx-auto grid min-h-[70vh] max-w-xl place-content-center px-6 text-center"><p className="text-sm font-semibold text-coral">Workspace error</p><h1 className="mt-2 text-3xl font-bold">Something interrupted the workspace.</h1><p className="mt-3 text-muted">Your local files were not uploaded. Try rendering this view again.</p><Button className="mx-auto mt-6" onClick={unstable_retry}>Try again</Button></main>; }
