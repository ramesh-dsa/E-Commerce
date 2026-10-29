"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/context/AdminContext";
import { Button } from "@/components/admin/ui/Button";
import { Input } from "@/components/admin/ui/Input";

export default function AdminLoginPage() {
  const router = useRouter();
  const { adminLogin, isAdmin, isHydrated } = useAdmin();
  const [email, setEmail] = useState("admin@veyro.in");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isHydrated && isAdmin) {
      router.replace("/admin");
    }
  }, [isHydrated, isAdmin, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = adminLogin(email, password);
      if (res.success) {
        router.replace("/admin");
      } else {
        setError(res.message || "Incorrect credentials.");
      }
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#f5f5f7]">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">VEYRO Admin</h1>
          <p className="text-[14px] text-[#6e6e73] mt-1">Sign in to continue</p>
        </div>
        <div className="bg-white rounded-[18px] border border-[#d2d2d7] shadow-[0_1px_2px_rgba(0,0,0,0.04)] p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[13px] text-[#1d1d1f] mb-1.5">Email</label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className="block text-[13px] text-[#1d1d1f] mb-1.5">Password</label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus required />
            </div>
            {error && <p className="text-[12px] text-[#ff3b30]">{error}</p>}
            <Button type="submit" variant="primary" className="w-full h-9" disabled={loading}>
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
