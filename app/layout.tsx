import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QRsa | คิวอาสา",
  description: "ระบบเช็กชื่อด้วย QR Code สำหรับงาน อวท.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#F3FAFC] text-[#142F3A] antialiased min-h-full" style={{ fontFamily: "'Noto Sans Thai', sans-serif" }}>
        {children}
      </body>
    </html>
  );
}
