import { redirect } from "next/navigation";
import { getCurrentUser, homePathFor } from "@/lib/auth";

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.profile.account_status !== "active") redirect("/account-status");
  redirect(homePathFor(user.profile));
}
