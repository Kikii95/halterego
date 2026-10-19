// L'emblème retenu (design/embleme/concept-b.svg) : un H à segments de chrono mural, segments éteints visibles.
export function Embleme({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" role="img" aria-label="HaltèrEgo" className={className}>
      <rect width="512" height="512" rx="104" fill="var(--sol)" />
      <g transform="skewX(-6) translate(26 0)">
        <path fill="var(--led-eteint)" d="M172 96L196 72L316 72L340 96L316 120L196 120ZM172 416L196 392L316 392L340 416L316 440L196 440Z" />
        <path
          fill="var(--led)"
          style={{ filter: "drop-shadow(0 0 0.6rem var(--led-halo))" }}
          d="M160 104L184 128L184 232L160 256L136 232L136 128ZM160 256L184 280L184 384L160 408L136 384L136 280ZM352 104L376 128L376 232L352 256L328 232L328 128ZM352 256L376 280L376 384L352 408L328 384L328 280ZM172 256L196 232L316 232L340 256L316 280L196 280Z"
        />
      </g>
    </svg>
  );
}
