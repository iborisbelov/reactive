import { JetBrains_Mono } from 'next/font/google';
import './globals.css';

const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata = {
  title: 'reactive.to — #1 AI Converter: React to React Native',
  description: 'Upload a React web project, get a working Expo / React Native app. Preview it in the browser before you pay.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={mono.variable}>
      <body>{children}</body>
    </html>
  );
}
