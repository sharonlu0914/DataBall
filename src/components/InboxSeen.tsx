"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function InboxSeen() {
  const router = useRouter();
  useEffect(() => {
    sessionStorage.setItem("databall-toasted-ids", JSON.stringify([]));
    router.refresh();
  }, [router]);
  return null;
}
