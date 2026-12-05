const localMonth = new Intl.DateTimeFormat('en-US', {
  month: 'numeric',
  timeZone: 'America/Sao_Paulo',
})

export function isChristmasSeason() {
  return localMonth.format(new Date()) === '12'
}

const lightSegments = Array.from({ length: 12 }, (_, index) => index)

export function ChristmasLights() {
  return (
    <div aria-hidden="true" className="christmas-lights">
      {lightSegments.map((segment) => (
        <span key={segment} className="christmas-wire">
          <span />
          <span />
          <span />
          <span />
        </span>
      ))}
    </div>
  )
}
