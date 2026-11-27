import './globals.css';
import ToastHost from '@/components/ToastHost';
import { LanguageProvider } from '@/lib/i18n/LanguageContext';

export const metadata = {
  title: 'ARCVISION ONE — Project Management',
  description: 'ARCVISION ONE project and site management'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>
          {children}
          <ToastHost />
        </LanguageProvider>
      </body>
    </html>
  );
}
