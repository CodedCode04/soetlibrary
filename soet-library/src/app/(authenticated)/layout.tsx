import { redirect } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import { getCurrentUser } from "@/lib/auth/current-user";

type LayoutProps = {
  children: React.ReactNode;
};

export default async function AuthenticatedLayout({ children }: LayoutProps) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/auth/login");
  }

  return (
    <>
      <Navbar user={currentUser} />
      <main className="container mt-4 mb-5">{children}</main>
    </>
  );
}
