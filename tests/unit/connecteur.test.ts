import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { origineAnthropic, verifierJeton } from "@/lib/server/services/connecteur.service";

const JETON = `hego_mcp_${"x".repeat(43)}`;
const empreinteDe = (jeton: string) => createHash("sha256").update(jeton, "utf8").digest("hex");
const EMPREINTE = empreinteDe(JETON);

describe("verifierJeton (ADR-0004)", () => {
  it("accepte le bon jeton", () => {
    expect(verifierJeton(`Bearer ${JETON}`, EMPREINTE)).toBe("accepte");
  });

  it("ignore la casse de l'empreinte", () => {
    expect(verifierJeton(`Bearer ${JETON}`, EMPREINTE.toUpperCase())).toBe("accepte");
  });

  it("desactive le connecteur sans empreinte", () => {
    expect(verifierJeton(`Bearer ${JETON}`, "")).toBe("desactive");
  });

  it("desactive le connecteur si l'empreinte fait 63 caracteres", () => {
    expect(verifierJeton(`Bearer ${JETON}`, EMPREINTE.slice(1))).toBe("desactive");
  });

  it("desactive le connecteur si l'empreinte n'est pas hexadecimale", () => {
    expect(verifierJeton(`Bearer ${JETON}`, `z${EMPREINTE.slice(1)}`)).toBe("desactive");
  });

  it("desactive meme sans en-tete quand la variable est vide", () => {
    expect(verifierJeton(null, "")).toBe("desactive");
  });

  it("signale l'en-tete absent", () => {
    expect(verifierJeton(null, EMPREINTE)).toBe("absent");
    expect(verifierJeton("", EMPREINTE)).toBe("absent");
  });

  it("refuse un autre schema, un jeton vide ou voisin", () => {
    expect(verifierJeton(`Basic ${JETON}`, EMPREINTE)).toBe("refuse");
    expect(verifierJeton("Bearer", EMPREINTE)).toBe("refuse");
    expect(verifierJeton("Bearer ", EMPREINTE)).toBe("refuse");
    expect(verifierJeton(`Bearer ${JETON.slice(0, -1)}y`, EMPREINTE)).toBe("refuse");
    expect(verifierJeton(`Bearer ${JETON} `, EMPREINTE)).toBe("refuse");
    expect(verifierJeton(`Bearer  ${JETON}`, EMPREINTE)).toBe("refuse");
    expect(verifierJeton(`bearer ${JETON}`, EMPREINTE)).toBe("refuse");
  });
});

describe("origineAnthropic", () => {
  it("accepte les bornes des deux plages", () => {
    for (const ip of ["160.79.104.0", "160.79.111.255", "153.61.208.0", "153.61.223.255"]) {
      expect(origineAnthropic(ip)).toBe(true);
    }
  });

  it("refuse les adresses voisines", () => {
    for (const ip of ["160.79.103.255", "160.79.112.0", "153.61.207.255", "153.61.224.0"]) {
      expect(origineAnthropic(ip)).toBe(false);
    }
  });

  it("refuse l'IPv6, le vide et le n'importe quoi", () => {
    for (const ip of ["2001:db8::1", "::ffff:160.79.104.1", "", null, "160.79.104", "160.79.104.256", "a.b.c.d"]) {
      expect(origineAnthropic(ip)).toBe(false);
    }
  });
});
