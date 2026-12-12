import { redirect } from "next/navigation";

// Viešo pagrindinio puslapio nėra: prisijungę – į skydą, kiti – į prisijungimą (proxy).
export default function Home() {
  redirect("/dashboard");
}
