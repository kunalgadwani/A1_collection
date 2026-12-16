import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "A1_COLLECTION | Style That Feels Like You",
  description: "Discover thoughtfully selected clothing, ethnic wear and accessories at A1_COLLECTION.",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
