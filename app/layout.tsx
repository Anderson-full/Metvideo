import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const editorial = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-editorial",
});

export const metadata: Metadata = {
  title: "Mentoria Comunique com Autoridade",
  description:
    "Plataforma exclusiva para membros da Mentoria Comunique com Autoridade.",
  icons: {
    icon: [{ url: "/logo.png?v=3", type: "image/png" }],
    shortcut: [{ url: "/logo.png?v=3", type: "image/png" }],
    apple: [{ url: "/logo.png?v=3", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${sans.variable} ${editorial.variable}`}>
      <body className="bg-[#070709] text-white antialiased selection:bg-[#D4AF37]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}