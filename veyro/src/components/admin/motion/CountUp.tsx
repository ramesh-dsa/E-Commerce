"use client";

import React, { useEffect, useState } from "react";
import NumberFlow, { usePrefersReducedMotion } from "@number-flow/react";

export interface CountUpProps {
  value: number;
  prefix?: string;
  className?: string;
}

export function CountUp({ value, prefix = "", className = "" }: CountUpProps) {
  const prefersReduced = usePrefersReducedMotion();
  // Mount directly with target value when reduced motion is requested
  const [displayValue, setDisplayValue] = useState(() => (prefersReduced ? value : 0));

  useEffect(() => {
    setDisplayValue(value);
  }, [value]);

  return (
    <NumberFlow
      value={displayValue}
      animated={!prefersReduced}
      locales="en-IN"
      format={{ maximumFractionDigits: 0 }}
      prefix={prefix}
      className={`tabular-nums ${className}`}
    />
  );
}
