"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AddBookClient from "./AddBookClient";
import { supabase } from "@/lib/supabase/client";

export default function AddBookPage() {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const guard = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setAllowed(false);
        router.replace("/auth/login");
        return;
      }

      const { data: userRow } = await supabase
        .from("users")
        .select("role,faculty_privileges_enabled")
        .eq("id", user.id)
        .maybeSingle();

      const role = typeof userRow?.role === "string"
        ? userRow.role.toLowerCase()
        : (user.user_metadata?.role as string | undefined);
      const facultyEnabled = typeof userRow?.faculty_privileges_enabled === "boolean"
        ? userRow.faculty_privileges_enabled
        : true;
      const isStaff = role === "admin" || role === "librarian" || (role === "faculty" && facultyEnabled);

      setAllowed(isStaff);
      setReady(true);

      if (!isStaff) {
        router.replace("/dashboard");
      }
    };

    void guard();
  }, [router]);

  if (!ready || !allowed) {
    return <div className="text-center py-5">Checking permissions...</div>;
  }

  return <AddBookClient />;
}
