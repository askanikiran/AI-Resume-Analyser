import type { HTMLAttributes } from "react";
import "../styles/skeleton.css";

export type SkeletonProps = HTMLAttributes<HTMLSpanElement> & { variant?: "text" | "block" | "circle" };
export function Skeleton({ variant = "block", className = "", ...props }: SkeletonProps) { return <span {...props} className={`skeleton skeleton--${variant} ${className}`} aria-hidden="true" />; }
export function SkeletonGroup({ children, label = "Loading", className = "", ...props }: HTMLAttributes<HTMLDivElement> & { label?: string }) { return <div {...props} role="status" className={`skeleton-group ${className}`}><span className="skeleton-sr-only">{label}</span>{children}</div>; }
