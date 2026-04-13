import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Case-Driven Diligence System',
  description: 'Decision-focused diligence orchestration MVP',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
