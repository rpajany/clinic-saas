"use client";

import { useEffect } from "react";
import Link from "next/link";

// Buttons above the printable page. They are hidden when printing.
export default function PrintBar({ id, number, paper, auto, backHref }) {
  // ?auto=1 opens the print dialog straight away.
  useEffect(() => {
    if (!auto) return undefined;
    const timer = setTimeout(() => window.print(), 400);
    return () => clearTimeout(timer);
  }, [auto]);

  return (
    <div className="print-bar no-print">
      <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print</button>
      <a className="btn btn-ghost" href={`/api/prescriptions/${id}/pdf?paper=${paper}`}>Download PDF</a>
      <span className="print-paper">
        Paper:{" "}
        <Link href={`/print/prescriptions/${id}?paper=a4`} className={paper === "a4" ? "chip chip-on" : "chip"}>A4</Link>{" "}
        <Link href={`/print/prescriptions/${id}?paper=a5`} className={paper === "a5" ? "chip chip-on" : "chip"}>A5</Link>
      </span>
      <Link href={backHref} className="btn-link">Back to {number}</Link>
    </div>
  );
}
