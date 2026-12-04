export function Logo({ light }) {
  return (
    <span className={'logo' + (light ? ' logo-light' : '')}>
      <GiftIcon size={26} />
      <span>Giftly</span>
    </span>
  )
}

export function GiftIcon({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="8" y="26" width="48" height="32" rx="4" fill="#b5443b" />
      <rect x="4" y="18" width="56" height="12" rx="3" fill="#c9554b" />
      <rect x="28" y="18" width="8" height="40" fill="#e2b04a" />
      <path d="M32 18c-6-10-18-8-14 0zM32 18c6-10 18-8 14 0z" fill="#e2b04a" />
    </svg>
  )
}

export function GiftPile() {
  return (
    <svg className="art" viewBox="0 0 360 260" aria-hidden="true">
      <ellipse cx="180" cy="240" rx="160" ry="14" fill="#e9dccb" />
      <g>
        <path d="M60 60 l40 -50 l40 50 z" fill="#2f5d45" />
        <path d="M45 105 l55 -60 l55 60 z" fill="#2a5440" />
        <path d="M30 155 l70 -70 l70 70 z" fill="#244a38" />
        <rect x="92" y="155" width="16" height="25" fill="#7a5134" />
        <circle cx="100" cy="12" r="7" fill="#e2b04a" />
        <circle cx="80" cy="95" r="4" fill="#e2b04a" />
        <circle cx="120" cy="125" r="4" fill="#c9554b" />
        <circle cx="90" cy="140" r="4" fill="#f4efe6" />
      </g>
      <g>
        <rect x="150" y="120" width="120" height="110" rx="8" fill="#b5443b" />
        <rect x="140" y="100" width="140" height="30" rx="6" fill="#c9554b" />
        <rect x="200" y="100" width="20" height="130" fill="#e2b04a" />
        <path d="M210 100c-14-30-50-26-38 0zM210 100c14-30 50-26 38 0z" fill="#e2b04a" />
      </g>
      <g>
        <rect x="270" y="165" width="70" height="65" rx="6" fill="#2f5d45" />
        <rect x="264" y="152" width="82" height="20" rx="5" fill="#3b7357" />
        <rect x="299" y="152" width="12" height="78" fill="#f4efe6" />
      </g>
      <g>
        <rect x="40" y="185" width="70" height="45" rx="6" fill="#e2b04a" />
        <rect x="70" y="185" width="10" height="45" fill="#b5443b" />
      </g>
      <g fill="#ffffff" opacity="0.9">
        <circle cx="300" cy="40" r="3" />
        <circle cx="330" cy="80" r="2" />
        <circle cx="250" cy="30" r="2" />
        <circle cx="20" cy="40" r="2" />
      </g>
    </svg>
  )
}

export function Tree({ size = 90 }) {
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 100 120" aria-hidden="true">
      <path d="M50 5 l25 30 h-50 z" fill="#2f5d45" />
      <path d="M50 25 l32 38 h-64 z" fill="#2a5440" />
      <path d="M50 50 l40 45 h-80 z" fill="#244a38" />
      <rect x="44" y="95" width="12" height="18" fill="#7a5134" />
      <circle cx="50" cy="6" r="5" fill="#e2b04a" />
      <circle cx="38" cy="70" r="3" fill="#c9554b" />
      <circle cx="62" cy="80" r="3" fill="#e2b04a" />
    </svg>
  )
}

export function Snow() {
  const flakes = Array.from({ length: 18 }, (_, i) => i)
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map(i => (
        <span key={i} style={{ left: (i * 37) % 100 + '%', animationDelay: (i % 6) + 's', animationDuration: 6 + (i % 5) + 's' }} />
      ))}
    </div>
  )
}
