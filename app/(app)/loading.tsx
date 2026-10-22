// Chargement (DA v2 § 6) : les surfaces de l'écran, balayées par un trait d'instrument.
export default function Loading() {
  return (
    <div className="chargement" aria-busy="true" aria-label="Chargement">
      <div className="chargement__bloc h-[clamp(3rem,6vw,5rem)] w-[min(100%,24rem)]" />
      <div className="chargement__bloc h-[clamp(12rem,30vw,22rem)]" />
      <div className="chargement__bloc h-[clamp(8rem,18vw,14rem)]" />
    </div>
  );
}
