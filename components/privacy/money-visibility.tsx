"use client";

import * as React from "react";

export function MoneyVisibilityProvider({ children }: { children: React.ReactNode; defaultVisible?: boolean }) {
  return <>{children}</>;
}

export function useMoneyVisibility() {
  return { valuesVisible: true, toggleValues: () => {} };
}

export function PrivateValue({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={className}>{children}</span>;
}

export function PrivateText({ children }: { children: string }) {
  return <>{children}</>;
}

export function MoneyVisibilityToggle() {
  return null;
}
