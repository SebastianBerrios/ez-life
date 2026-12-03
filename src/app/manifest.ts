import type { MetadataRoute } from 'next';

interface ShareTargetManifest extends Omit<MetadataRoute.Manifest, 'share_target'> {
  share_target?: {
    action: string;
    method: 'GET' | 'POST';
    enctype?: string;
    params: {
      title?: string;
      text?: string;
      url?: string;
      files?: Array<{
        name: string;
        accept: string[];
      }>;
    };
  };
}

export default function manifest(): ShareTargetManifest {
  return {
    name: 'ez-life · Finanzas, hábitos y metas',
    short_name: 'ez-life',
    description: 'Tus finanzas personales y familiares, hábitos y metas, incluso sin conexión a internet.',
    start_url: '/app',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    lang: 'es-PE',
    background_color: '#F8FAF8',
    theme_color: '#F8FAF8',
    categories: ['finance', 'productivity', 'lifestyle'],
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Nuevo registro',
        short_name: 'Registrar',
        description: 'Registra un gasto o ingreso al instante',
        url: '/app?action=new-expense',
      },
      {
        name: 'Finanzas',
        short_name: 'Finanzas',
        description: 'Revisa tus movimientos, regla 50/30/20 y préstamos',
        url: '/app?route=finances',
      },
      {
        name: 'Control y hábitos',
        short_name: 'Hábitos',
        description: 'Consulta tu foco de hoy y tus metas',
        url: '/app?route=control',
      },
    ],
    share_target: {
      action: '/share-target',
      method: 'POST',
      enctype: 'multipart/form-data',
      params: {
        files: [
          {
            name: 'receipt',
            accept: ['image/jpeg', 'image/png', 'image/webp'],
          },
        ],
      },
    },
  };
}
