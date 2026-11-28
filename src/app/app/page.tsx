import type { Metadata } from 'next';
import MainFlow from '../../presentation/components/MainFlow';

export const metadata: Metadata = {
  title: 'App',
  description: 'Tu espacio personal y familiar de finanzas, hábitos y metas.',
  robots: {
    index: false,
    follow: false,
  },
};

// Each MainFlow step renders its own <main> landmark (login, wizard, app shell): no wrapper here, so
// the page never has two nested main landmarks.
export default function AppPage() {
  return <MainFlow />;
}
