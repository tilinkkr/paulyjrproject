/** 2D stand-in for the 3D mascot when WebGL isn't available. Same silhouette, same black and white. */
export function ClapperSvg({ body = '#151515', shoe = '#F2F2F2', className = '' }: { body?: string; shoe?: string; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true" focusable="false">
      <g transform="translate(0 4)">
        <g transform="rotate(-18 52 52)">
          <rect x="48" y="40" width="112" height="16" rx="3" fill={body} />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${62 + i * 20} 40 h9 l-6 16 h-9z`} fill="#fff" />
          ))}
        </g>
        <rect x="46" y="54" width="110" height="16" rx="3" fill={body} />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${62 + i * 20} 54 h9 l6 16 h-9z`} fill="#fff" />
        ))}
        <rect x="44" y="68" width="114" height="88" rx="9" fill={body} />
        <rect x="53" y="76" width="96" height="66" rx="5" fill="#F7F7F5" />
        <circle cx="82" cy="102" r="10" fill="#fff" stroke="#111" strokeWidth="1.5" />
        <circle cx="120" cy="102" r="10" fill="#fff" stroke="#111" strokeWidth="1.5" />
        <circle cx="82" cy="103" r="7" fill="#111" />
        <circle cx="120" cy="103" r="7" fill="#111" />
        <circle cx="85" cy="100" r="2" fill="#fff" />
        <circle cx="123" cy="100" r="2" fill="#fff" />
        <path d="M89 118 h24 q-12 16 -24 0z" fill="#111" />
        <path d="M44 104 q-18 10 -22 28" stroke="#151515" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M158 104 q18 10 22 28" stroke="#151515" strokeWidth="6" fill="none" strokeLinecap="round" />
        <circle cx="21" cy="136" r="9" fill="#fff" stroke="#111" strokeWidth="1" />
        <circle cx="181" cy="136" r="9" fill="#fff" stroke="#111" strokeWidth="1" />
        <rect x="80" y="156" width="7" height="22" fill="#151515" />
        <rect x="115" y="156" width="7" height="22" fill="#151515" />
        <ellipse cx="80" cy="182" rx="15" ry="8" fill={shoe} stroke="#111" strokeWidth="1.5" />
        <ellipse cx="122" cy="182" rx="15" ry="8" fill={shoe} stroke="#111" strokeWidth="1.5" />
      </g>
    </svg>
  )
}
