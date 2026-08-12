import React from "react";
import { cn } from "@/lib/utils";

interface IndeterminateBarProps {
    className?: string;
    barClassName?: string;
    durationMs?: number;
}

export default function IndeterminateBar({ className, barClassName, durationMs = 1200 }: IndeterminateBarProps) {
    const animationName = "indeterminateBar";

    return (
        <div className={cn("relative h-1 w-full overflow-hidden bg-muted", className)}>
            <style>
                {`@keyframes ${animationName} {
                    0% { left: -40%; width: 30%; }
                    50% { width: 40%; }
                    100% { left: 100%; width: 30%; }
                }`}
            </style>
            <div
                className={cn("absolute inset-y-0 bg-primary/70", barClassName)}
                style={{ animation: `${animationName} ${durationMs}ms ease-in-out infinite` }}
            />
        </div>
    );
}
