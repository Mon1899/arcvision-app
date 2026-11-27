'use client';
import { useRouter } from 'next/navigation';

export default function RefreshButton({ label = '↻ Refresh now' }) {
  const router = useRouter();
  return <button className="btn btn-ghost btn-sm" onClick={() => router.refresh()}>{label}</button>;
}
