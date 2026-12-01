import type { Metadata, Viewport } from 'next';
import { Prompt } from 'next/font/google';
import './globals.css';

const prompt = Prompt({
  subsets: ['thai', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-prompt',
});

export const metadata: Metadata = {
  title: 'บ้านแสงตะวัน บูทีค โฮเทล | จองห้องพักออนไลน์',
  description:
    'พักผ่อนอย่างอบอุ่น ท่ามกลางสวนทรอปิคอลใจกลางนิมมานฯ จองห้องพักโดยตรงราคาดีที่สุด พร้อมระบบจัดการหลังบ้าน',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1F4E46',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={prompt.variable}>
      <body className="font-sans antialiased bg-[#FAF8F5] text-[#1C1917] min-h-screen">
        {children}
      </body>
    </html>
  );
}
