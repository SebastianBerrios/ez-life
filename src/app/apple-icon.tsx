import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

/** Apple Touch Icon (180x180) in the Botanical Sage & Mineral Slate visual language. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#14201A',
          borderRadius: 40,
        }}
      >
        <svg width="120" height="120" viewBox="0 0 24 24" fill="none">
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
    ),
    { ...size },
  );
}
