"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export default function LogoutButton() {
  const router = useRouter();
  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
      <LogOut size={15} />
      <span>লগআউট</span>
    </button>
  );
}
