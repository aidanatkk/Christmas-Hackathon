export function Logo({ light, big }) {
  return (
    <span className={'logo' + (light ? ' logo-light' : '') + (big ? ' logo-big' : '')}>
      <img src={light ? '/img/logo-light.png' : '/img/logo-dark.png'} alt="" />
      <span>Giftly</span>
    </span>
  )
}

export function Sparkle({ size = 20, color = '#e9b44c', style }) {
  return (
    <svg className="deco" width={size} height={size} viewBox="0 0 24 24" style={style} aria-hidden="true">
      <path d="M12 0c.8 6.2 5.8 11.2 12 12-6.2.8-11.2 5.8-12 12-.8-6.2-5.8-11.2-12-12C6.2 11.2 11.2 6.2 12 0z" fill={color} />
    </svg>
  )
}

export function Sparkles({ size = 26, style }) {
  return (
    <span className="deco sparkles" style={style} aria-hidden="true">
      <Sparkle size={size} />
      <Sparkle size={size * 0.5} style={{ marginLeft: -size * 0.25, marginTop: -size * 0.55 }} />
    </span>
  )
}

export function Snowflake({ size = 30, color = 'rgba(200, 180, 160, 0.45)', style }) {
  return (
    <svg className="deco" width={size} height={size} viewBox="0 0 24 24" style={style} fill="none" stroke={color} strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
      <path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7" />
      <path d="m9.5 3.5 2.5 2 2.5-2M9.5 20.5l2.5-2 2.5 2M3.8 10.2l3-.7-1-3M20.2 13.8l-3 .7 1 3M5.8 17.5l1-3-3-.7M18.2 6.5l-1 3 3 .7" />
    </svg>
  )
}

export function Snow() {
  const flakes = Array.from({ length: 22 }, (_, i) => i)
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map(i => (
        <span
          key={i}
          style={{
            left: (i * 41) % 100 + '%',
            animationDelay: (i % 7) * -1.3 + 's',
            animationDuration: 9 + (i % 5) * 2 + 's',
            width: 3 + (i % 3) * 2,
            height: 3 + (i % 3) * 2
          }}
        />
      ))}
    </div>
  )
}

export function Wave() {
  return (
    <svg className="wave" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 60 C 180 10, 320 20, 480 55 S 820 110, 1000 70 S 1300 30, 1440 55 L 1440 120 L 0 120 Z" fill="#fcf2e9" />
    </svg>
  )
}

export function Stars({ count = 26, light }) {
  const colors = light ? ['#e9b44c', '#d9734f', '#c9554b', '#e9c9a6'] : ['#f0c25c', '#e9b44c', '#f6d58a', '#e98a5c']
  const items = Array.from({ length: count }, (_, i) => i)
  return (
    <div className="stars" aria-hidden="true">
      {items.map(i => {
        const size = 8 + ((i * 7) % 4) * 5
        return (
          <Sparkle
            key={i}
            size={size}
            color={colors[i % colors.length]}
            style={{ position: 'absolute', left: ((i * 37 + 11) % 96) + '%', top: ((i * 53 + 7) % 92) + '%', opacity: 0.55 + (i % 3) * 0.15 }}
          />
        )
      })}
    </div>
  )
}
