"use client"

import * as React from "react"
import { Label, Pie, PieChart } from "recharts"

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import {
    ChartConfig,
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
} from "@/components/ui/chart"

export const description = "A donut chart with text"

type DepartmentStat = {
    name: string
    value: number
}

const slugify = (text?: string) =>
    (text || "unknown")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "unknown"

const COLORS = [
    "var(--chart-1)",
    "var(--chart-2)",
    "var(--chart-3)",
    "var(--chart-4)",
    "var(--chart-5)",
    "var(--chart-6, var(--chart-1))",
    "var(--chart-7, var(--chart-2))",
]

const buildChartConfig = (data: { key: string; label: string }[]): ChartConfig =>
    data.reduce<ChartConfig>(
        (acc, item, idx) => ({
            ...acc,
            [item.key]: {
                label: item.label,
                color: COLORS[idx % COLORS.length],
            },
        }),
        {
            tasks: { label: "Tasks" },
        }
    )

export function ChartPieDonutText({ data = [] }: { data?: DepartmentStat[] }) {
    const chartData = React.useMemo(
        () =>
            data.length
                ? data.map((item, idx) => ({
                      key: slugify(item.name),
                      label: item.name || "Unassigned",
                      tasks: item.value,
                      fill: `var(--color-${slugify(item.name)})`,
                  }))
                : [
                      {
                          key: "no-data",
                          label: "No data",
                          tasks: 0,
                          fill: "var(--color-no-data)",
                      },
                  ],
        [data]
    )

    const chartConfig = React.useMemo(
        () =>
            buildChartConfig(
                chartData.map((item) => ({
                    key: item.key,
                    label: item.label,
                }))
            ),
        [chartData]
    )

    const totalTasks = React.useMemo(() => {
        return chartData.reduce((acc, curr) => acc + (curr.tasks || 0), 0)
    }, [chartData])

    return (
        <Card className="flex flex-col">
            <CardHeader className="items-center pb-0">
                <CardTitle>Productivity by Department</CardTitle>
                <CardDescription>This Month</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 pb-0">
                <ChartContainer
                    config={chartConfig}
                    className="mx-auto aspect-square max-h-[250px]"
                >
                    <PieChart>
                        <ChartTooltip
                            cursor={false}
                            content={<ChartTooltipContent hideLabel />}
                        />
                        <Pie
                            data={chartData}
                            dataKey="tasks"
                            nameKey="key"
                            innerRadius={60}
                            strokeWidth={5}
                        >
                            <Label
                                content={({ viewBox }) => {
                                    if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                                        return (
                                            <text
                                                x={viewBox.cx}
                                                y={viewBox.cy}
                                                textAnchor="middle"
                                                dominantBaseline="middle"
                                            >
                                                <tspan
                                                    x={viewBox.cx}
                                                    y={viewBox.cy}
                                                    className="fill-foreground text-3xl font-bold"
                                                >
                                                    {totalTasks.toLocaleString()}
                                                </tspan>
                                                <tspan
                                                    x={viewBox.cx}
                                                    y={(viewBox.cy || 0) + 24}
                                                    className="fill-muted-foreground"
                                                >
                                                    Tasks
                                                </tspan>
                                            </text>
                                        )
                                    }
                                }}
                            />
                        </Pie>
                    </PieChart>
                </ChartContainer>
            </CardContent>
        </Card>
    )
}
