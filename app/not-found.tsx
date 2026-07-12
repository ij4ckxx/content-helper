import Link from "next/link";
export default function NotFound() { return <main className="grid min-h-[70vh] place-content-center px-6 text-center"><p className="text-sm font-semibold text-coral">404</p><h1 className="mt-2 text-4xl font-bold">That frame is missing.</h1><Link className="mt-5 text-coral underline" href="/">Return home</Link></main>; }
