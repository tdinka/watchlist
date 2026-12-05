import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { DemoStart } from "./DemoStart";

export const dynamic = "force-dynamic";
export const metadata = { title: "Watchlist demo" };

// The public door to the demo. Someone already signed in keeps their own
// account rather than being switched to the guest one.
export default async function DemoPage() {
  const session = await getServerSession(authOptions);
  if (session?.user?.householdId) redirect("/");
  return <DemoStart />;
}
