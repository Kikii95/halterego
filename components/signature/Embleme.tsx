// L'emblème (design/embleme/concept-*.svg, retouche 1) : un H tracé comme une barre chargée vue de face, un point de signal.
export function Embleme({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" role="img" aria-label="HaltèrEgo" className={className}>
      <rect width="512" height="512" rx="112" fill="#131314" />
      <rect x="1" y="1" width="510" height="510" rx="111" fill="none" stroke="#2a2a2d" strokeWidth="2" />
      <g fill="#ededed">
        <rect x="128" y="132" width="56" height="248" rx="28" />
        <rect x="328" y="132" width="56" height="248" rx="28" />
        <rect x="184" y="240" width="144" height="32" rx="6" opacity=".55" />
      </g>
      <circle cx="256" cy="256" r="22" fill="#c6f24e" style={{ filter: "drop-shadow(0 0 0.5rem rgb(198 242 78 / 0.55))" }} />
    </svg>
  );
}
