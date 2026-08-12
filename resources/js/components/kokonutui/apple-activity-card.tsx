"use client";

/**
 * @author: @kokonutui
 * @description: Apple Activity Card
 * @version: 1.0.0
 * @date: 2025-06-26
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

type ActivityStat = {
    label: string;
    total: number;
    completed: number;
};

type ActivityStyle = {
    color: string;
    size: number;
};

interface ActivityData {
    id: number;
    label: string;
    value: number; // 0-100 percentage
    color: string;
    size: number;
    current: number; // completed count
    target: number; // total created count
    unit: string; // display measure
}

interface CircleProgressProps {
    data: ActivityData;
    index: number;
}

const BASE_STYLES: Record<string, ActivityStyle> = {
    "This Week": { color: "#FF2D55", size: 200 },
    Yesterday: { color: "#A3F900", size: 160 },
    Today: { color: "#04C7DD", size: 120 },
};

const gradientEndColor = (color: string): string => {
    switch (color) {
        case "#FF2D55":
            return "#FF6B8B";
        case "#A3F900":
            return "#C5FF4D";
        case "#04C7DD":
            return "#4DDFED";
        default:
            return "#93c5fd";
    }
};

const DEFAULT_ACTIVITY: ActivityStat[] = [
    { label: "This Week", total: 0, completed: 0 },
    { label: "Yesterday", total: 0, completed: 0 },
    { label: "Today", total: 0, completed: 0 },
];

const buildActivities = (stats: ActivityStat[]): ActivityData[] => {
    const order = ["This Week", "Yesterday", "Today"];
    const orderedStats =
        stats.length > 0
            ? order
                  .map((label) => stats.find((item) => item.label === label) ?? {
                      label,
                      total: 0,
                      completed: 0,
                  })
            : DEFAULT_ACTIVITY;

    return orderedStats.map((stat, index) => {
        const style = BASE_STYLES[stat.label] ?? {
            color: "#6366f1",
            size: 140,
        };

        const completionRate =
            stat.total > 0
                ? Math.min(100, Math.round((stat.completed / stat.total) * 100))
                : 0;

        return {
            id: index + 1,
            label: stat.label,
            value: completionRate,
            color: style.color,
            size: style.size,
            current: stat.completed,
            target: stat.total,
            unit: "tasks",
        };
    });
};

const CircleProgress = ({ data, index }: CircleProgressProps) => {
    const strokeWidth = 16;
    const radius = (data.size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const progress = ((100 - data.value) / 100) * circumference;

    const gradientId = `gradient-${data.id}`;
    const gradientUrl = `url(#${gradientId})`;

    return (
        <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: index * 0.2, ease: "easeOut" }}
        >
            <div className="relative">
                <svg
                    width={data.size}
                    height={data.size}
                    viewBox={`0 0 ${data.size} ${data.size}`}
                    className="transform -rotate-90"
                    aria-label={`${data.label} Activity Progress - ${data.value}%`}
                >
                    <title>{`${data.label} Activity Progress - ${data.value}%`}</title>

                    <defs>
                        <linearGradient
                            id={gradientId}
                            x1="0%"
                            y1="0%"
                            x2="100%"
                            y2="100%"
                        >
                            <stop
                                offset="0%"
                                style={{
                                    stopColor: data.color,
                                    stopOpacity: 1,
                                }}
                            />
                            <stop
                                offset="100%"
                                style={{
                                    stopColor: gradientEndColor(data.color),
                                    stopOpacity: 1,
                                }}
                            />
                        </linearGradient>
                    </defs>

                    <circle
                        cx={data.size / 2}
                        cy={data.size / 2}
                        r={radius}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={strokeWidth}
                        className="text-zinc-200/50 dark:text-zinc-800/50"
                    />

                    <motion.circle
                        cx={data.size / 2}
                        cy={data.size / 2}
                        r={radius}
                        fill="none"
                        stroke={gradientUrl}
                        strokeWidth={strokeWidth}
                        strokeDasharray={circumference}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset: progress }}
                        transition={{
                            duration: 1.8,
                            delay: index * 0.2,
                            ease: "easeInOut",
                        }}
                        strokeLinecap="round"
                        style={{
                            filter: "drop-shadow(0 0 6px rgba(0,0,0,0.15))",
                        }}
                    />
                </svg>
            </div>
        </motion.div>
    );
};

const DetailedActivityInfo = ({ activities }: { activities: ActivityData[] }) => {
    return (
        <motion.div
            className="flex flex-col gap-6 ml-8"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
        >
            {activities.map((activity) => (
                <motion.div key={activity.label} className="flex flex-col">
                    <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                        {activity.label}
                    </span>
                    <span
                        className="text-2xl font-semibold"
                        style={{ color: activity.color }}
                    >
                        {activity.current}/{activity.target}
                        <span className="text-base ml-1 text-zinc-600 dark:text-zinc-400">
                            {activity.unit}
                        </span>
                    </span>
                </motion.div>
            ))}
        </motion.div>
    );
};

export default function AppleActivityCard({
    title = "Activity Rings",
    className,
    data,
}: {
    title?: string;
    className?: string;
    data?: ActivityStat[];
}) {
    const activities = buildActivities(data && data.length ? data : DEFAULT_ACTIVITY);

    return (
        <div
            className={cn(
                "relative w-full max-w-3xl mx-auto p-0 rounded-3xl",
                "text-zinc-900 dark:text-white",
                className
            )}
        >
            <div className="flex flex-col items-center gap-8">
                <motion.h2
                    className="text-xl font-medium text-zinc-900 dark:text-white"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    {title}
                </motion.h2>

                <div className="flex items-center py-6">
                    <div className="relative w-[180px] h-[180px]">
                        {activities.map((activity, index) => (
                            <CircleProgress
                                key={activity.label}
                                data={activity}
                                index={index}
                            />
                        ))}
                    </div>
                    <DetailedActivityInfo activities={activities} />
                </div>
            </div>
        </div>
    );
}
