import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import "./print.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SI-PINAT — Sistem Rekomendasi Peminatan TEKOM UNM",
  description:
    "Sistem Pendukung Keputusan Jalur Peminatan Mahasiswa Program Studi Teknik Komputer Universitas Negeri Makassar.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={poppins.variable}>
      <body>{children}</body>
    </html>
  );
}
