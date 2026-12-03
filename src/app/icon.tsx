import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const size = {
  width: 32,
  height: 32,
};
export const contentType = 'image/png';

/**
 * Brand favicon aligned with the Botanical Sage & Mineral Slate visual
 * identity (spec 022). Pure vector geometry, zero emojis.
 */
export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#14201A',
          borderRadius: 8,
        }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path
            d="M4.5 14.5C6.2 17.4 9.1 19 12.2 19C16.2 19 19.3 16.2 19.8 12.2"
            stroke="#82CEA6"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="9.2" cy="9.2" r="2.6" fill="#F8FAF8" />
          <circle cx="16.4" cy="8.4" r="2.2" fill="#82CEA6" />
        </svg>
      </div>
    ),
    { ...size },
  );
}
