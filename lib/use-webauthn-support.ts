"use client";

import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

// Detection volontairement plus large que browserSupportsWebAuthn() de SimpleWebAuthn (qui exige
// typeof === "function") : certains WebKit exposent PublicKeyCredential comme un objet.
function supportsWebAuthn(): boolean {
  return (
    typeof window !== "undefined" &&
    window.PublicKeyCredential !== undefined &&
    typeof navigator.credentials?.create === "function" &&
    typeof navigator.credentials.get === "function"
  );
}

// Vrai si le navigateur gere les passkeys ; faux au rendu serveur (pas d'ecart d'hydratation).
export function useWebAuthnSupport(): boolean {
  return useSyncExternalStore(noSubscription, supportsWebAuthn, () => false);
}
