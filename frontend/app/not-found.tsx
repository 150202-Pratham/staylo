import Link from "next/link";
import { Home } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6 text-center space-y-5">
      <div className="w-14 h-14 rounded-2xl bg-[#fff0f3] text-[#ff385c] flex items-center justify-center">
        <Home className="w-7 h-7" />
      </div>
      <div className="space-y-2 max-w-md">
        <h1 className="text-3xl font-bold text-[#222222]">We can&apos;t find that page</h1>
        <p className="text-sm text-[#717171]">
          The stay or page you&apos;re looking for may have been removed or the link might be incorrect.
        </p>
      </div>
      <Link
        href="/"
        className="rounded-xl bg-[#ff385c] px-6 py-3 text-sm font-semibold text-white hover:bg-[#e00b41] transition"
      >
        Back to Staylo home
      </Link>
    </div>
  );
}
