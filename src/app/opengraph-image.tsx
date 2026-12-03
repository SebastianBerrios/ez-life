import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'ez-life · Tus finanzas, sin complicaciones';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

/**
 * Open Graph preview card (1200x630) aligned with the Botanical Sage & Mineral Slate
 * palette (spec 022).
 */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: '#F8FAF8',
          color: '#16221C',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 20,
              background: '#14201A',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
              <path
                d="M4.5 14.5C6.2 17.4 9.1 19 12.2 19C16.2 19 19.3 16.2 19.8 12.2"
                stroke="#82CEA6"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
              <circle cx="9.2" cy="9.2" r="2.5" fill="#F8FAF8" />
              <circle cx="16.4" cy="8.4" r="2.1" fill="#82CEA6" />
            </svg>
          </div>
          <span style={{ fontSize: 52, fontWeight: 700, letterSpacing: '-0.02em', color: '#16221C' }}>
            ez<span style={{ color: '#206E48' }}>·</span>life
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <span style={{ fontSize: 66, fontWeight: 800, lineHeight: 1.08, color: '#16221C' }}>
            Tus finanzas, sin complicaciones.
          </span>
          <span style={{ fontSize: 30, color: '#55685E' }}>
            Regla 50/30/20, cuentas, espacio compartido, hábitos y metas — incluso sin internet.
          </span>
        </div>

        <div style={{ display: 'flex', gap: 16 }}>
          <div style={{ background: '#DAF1E4', color: '#1D4E35', padding: '12px 24px', borderRadius: 999, fontSize: 22, fontWeight: 600 }}>
            100% offline-first
          </div>
          <div style={{ background: '#E1EFFA', color: '#20405A', padding: '12px 24px', borderRadius: 999, fontSize: 22, fontWeight: 600 }}>
            Regla 50/30/20
          </div>
          <div style={{ background: '#FBE9DC', color: '#5B3220', padding: '12px 24px', borderRadius: 999, fontSize: 22, fontWeight: 600 }}>
            Espacio familiar
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
