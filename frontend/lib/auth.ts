import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { API_BASE_URL } from "@/lib/constants";
import { getJwtExpiryMs, isJwtExpired } from "@/lib/jwt";
import type { ApiResponse, AuthLoginData, User } from "@/types/user";

const refreshAccessToken = async (accessToken: string): Promise<string | null> => {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    return null;
  }

  const json = (await response.json()) as ApiResponse<AuthLoginData>;
  return json.data.access_token;
};

export const { handlers, signIn, signOut, auth } = NextAuth({
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const email =
          typeof credentials?.email === "string" ? credentials.email : null;
        const password =
          typeof credentials?.password === "string" ? credentials.password : null;

        if (!email || !password) {
          return null;
        }

        const loginResponse = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        if (!loginResponse.ok) {
          return null;
        }

        const loginJson =
          (await loginResponse.json()) as ApiResponse<AuthLoginData>;
        const accessToken = loginJson.data.access_token;

        const meResponse = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (!meResponse.ok) {
          return null;
        }

        const meJson = (await meResponse.json()) as ApiResponse<User>;
        const user = meJson.data;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          accessToken,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user?.accessToken) {
        token.id = user.id;
        token.role = user.role;
        token.accessToken = user.accessToken;
        token.accessTokenExpires = getJwtExpiryMs(user.accessToken) ?? undefined;
        token.error = undefined;
        return token;
      }

      const accessToken = token.accessToken as string | undefined;
      if (!accessToken) {
        return token;
      }

      if (!isJwtExpired(accessToken)) {
        return token;
      }

      const refreshedToken = await refreshAccessToken(accessToken);
      if (!refreshedToken) {
        token.error = "RefreshAccessTokenError";
        return token;
      }

      token.accessToken = refreshedToken;
      token.accessTokenExpires = getJwtExpiryMs(refreshedToken) ?? undefined;
      token.error = undefined;
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as User["role"];
      }

      if (token.error === "RefreshAccessTokenError") {
        session.error = "RefreshAccessTokenError";
      }

      session.accessToken = token.accessToken as string;
      return session;
    },
  },
  pages: {
    signIn: "/ru/login",
  },
});
