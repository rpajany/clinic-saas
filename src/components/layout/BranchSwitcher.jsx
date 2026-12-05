"use client";

import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";

// Shows the branch the user is working in.
// With two or more branches it becomes a dropdown to switch between them.
export default function BranchSwitcher({ branches = [], currentBranchId }) {
  const router = useRouter();
  if (branches.length === 0) return null;
  if (branches.length === 1) return <span className="topbar-chip">{branches[0].name}</span>;

  async function handleChange(event) {
    const result = await sendJson("/api/session/branch", "POST", { branchId: event.target.value });
    if (result.ok) router.refresh(); // reload the page data for the new branch
  }

  return (
    <label className="branch-switch">
      <span className="sr-only">Working branch</span>
      <select value={currentBranchId || ""} onChange={handleChange}>
        {branches.map((b) => (
          <option key={b.id} value={b.id}>{b.name}</option>
        ))}
      </select>
    </label>
  );
}
