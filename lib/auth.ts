import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { AUTH } from "@/core/constants";
import { loginSchema } from "@/lib/validation/auth";
import { validateCredentials } from "@/lib/server/services/auth.service";
import { authorizePasskey } from "@/lib/server/passkey-authorize";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: AUTH.SESSION_MAX_AGE_S },
  pages: { signIn: "/login" },
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mot de passe", type: "password" },
      },
      authorize: async (raw) => {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        return validateCredentials(parsed.data.email, parsed.data.password);
      },
    }),
    // Passkey (Face ID / Touch ID / Windows Hello) : la reponse WebAuthn arrive en JSON ; le defi
    // signe et l'hote sont lus sur la requete elle-meme, jamais fournis par le client.
    Credentials({
      id: "passkey",
      credentials: { response: {} },
      authorize: async (raw, request) => authorizePasskey(raw.response, request),
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.id = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.id && session.user) session.user.id = String(token.id);
      return session;
    },
  },
});
