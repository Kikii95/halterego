// Le moletage de la barre : séparateur entre deux blocs (DA § 2), jamais un trait gris uni.
export function Moletage({ className }: { className?: string }) {
  return <hr className={["moletage", className].filter(Boolean).join(" ")} />;
}
