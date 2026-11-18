"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function AdminLogoutButton() {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } catch (e) {
      console.error("Logout error:", e);
    }
  };

  return (
    <button
      onClick={handleLogout}
      className="w-full flex items-center justify-between px-3 py-2 rounded text-red-400 hover:text-red-300 hover:bg-stone-800 transition text-left"
    >
      <span>Sign Out</span>
      <LogOut className="w-3.5 h-3.5" />
    </button>
  );
}
