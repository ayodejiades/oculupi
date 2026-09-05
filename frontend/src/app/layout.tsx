import type { Metadata } from "next";
import "./globals.css";
import { ConditionalChrome } from "@/components/ConditionalChrome";

export const metadata: Metadata = {
  title: "Oculupi | Clinical Concussion Eye-Tracker & Recovery Passport",
  description:
    "Standardized VOMS concussion screening with client-side WebAssembly eye-tracking and parallel multi-agent clinical synthesis.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-[#1a1f26] text-[#e2e8f0] min-h-screen flex flex-col antialiased selection:bg-[#ecc94b] selection:text-[#1a1f26]">
        <ConditionalChrome>{children}</ConditionalChrome>
      </body>
    </html>
  );
}
