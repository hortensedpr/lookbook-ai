import { ImageResponse } from 'next/og';

/** The app icon: a pink flower on a soft lavender ground, drawn at any size. */
export function flowerIcon(size: number) {
  const petals = [0, 72, 144, 216, 288];
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(150deg, #ffd3e2, #e6defc)' }}>
        <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 40 40">
          {petals.map((r) => <ellipse key={r} cx="20" cy="10" rx="7" ry="9" fill="#f7a8c4" transform={`rotate(${r} 20 20)`} />)}
          <circle cx="20" cy="20" r="5.5" fill="#d64f83" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
