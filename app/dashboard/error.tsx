"use client";

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">This page didn’t load</h1>
      <p className="mt-3 text-soft">Your data is safe. This is usually a short connection problem.</p>
      <button className="btn-pen mt-6" onClick={reset}>Try again</button>
    </div>
  );
}
