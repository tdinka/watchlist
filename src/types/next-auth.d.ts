import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      householdId: string;
      // True for the shared, look-only demo account.
      demo?: boolean;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}
