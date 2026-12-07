import { getUser, names } from "@/lib/auth";
import { getItems, hasDb } from "@/lib/db";
import Login from "@/components/Login";
import Dashboard from "@/components/Dashboard";

export const dynamic = "force-dynamic";

export default async function Home() {
  const who = await getUser();
  if (!who) return <Login />;
  return <Dashboard initial={await getItems()} who={who} names={names} dbOk={hasDb} />;
}
