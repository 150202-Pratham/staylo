import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import { AppProvider } from "@/components/AppProvider";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Staylo | Vacation Rentals, Cabins, Beach Houses & More",
  description: "Discover unique stays and curated homes around the world with Staylo.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${figtree.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-white text-[#222222] font-sans">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
