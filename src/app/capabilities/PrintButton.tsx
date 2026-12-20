"use client";
export default function PrintButton() {
  return <button type="button" onClick={() => window.print()} className="rounded-md border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50">Print</button>;
}
