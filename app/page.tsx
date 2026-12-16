import { getUser, names } from "@/lib/auth";
import { getItems, hasDb } from "@/lib/db";
import type { Item } from "@/lib/types";
import Login from "@/components/Login";
import Dashboard from "@/components/Dashboard";

export const dynamic = "force-dynamic";

export default async function Home() {
  const who = await getUser();
  if (!who) return <Login />;
  const member = who === "a" || who === "b";
  const [together, mine] = await Promise.all([member ? getItems("library") : Promise.resolve<Item[]>([]), getItems(`library:u:${who}`)]);
  return <Dashboard initial={together} initialMine={mine} who={who} names={names} dbOk={hasDb} />;
}
