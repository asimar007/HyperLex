import { ScanSearch } from "lucide-react";

export default function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="brand-mark" aria-hidden="true">
        <ScanSearch size={19} strokeWidth={2} />
      </span>
      <span className="text-xl font-bold tracking-[-0.055em] text-ink">HyperLex</span>
    </span>
  );
}
