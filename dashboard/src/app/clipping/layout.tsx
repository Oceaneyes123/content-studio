import type { ReactNode } from "react";
import { ClippingTabs } from "@/features/clipping/nav-tabs";

export default function ClippingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="clipping-root">
      <ClippingTabs />
      {children}
    </div>
  );
}
