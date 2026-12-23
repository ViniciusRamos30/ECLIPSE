import type { Metadata } from 'next';
import { Cinzel, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-cinzel',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'ECLIPSE — RPG Idle de Fantasia Urbana Sombria',
  description:
    'Desperte como comandante na Era das Fendas. Recrute caçadores, domine formações estratégicas e conquiste dimensões abissais.',
  openGraph: {
    title: 'ECLIPSE — RPG Idle de Fantasia Urbana Sombria',
    description:
      'Desperte como comandante na Era das Fendas. Recrute caçadores, domine formações estratégicas e conquiste dimensões abissais.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ECLIPSE — RPG Idle de Fantasia Urbana Sombria',
    description:
      'Desperte como comandante na Era das Fendas. Recrute caçadores, domine formações estratégicas e conquiste dimensões abissais.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${cinzel.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} dark`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#060912] text-slate-100 font-sans antialiased selection:bg-violet-500/30 selection:text-amber-200 overflow-x-hidden"
      >
        {children}
      </body>
    </html>
  );
}
