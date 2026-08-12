"use client"

import { useState, useEffect } from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Calendar, Clock, Repeat } from "lucide-react"

interface RecurrenceDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onRecurrenceGenerated: (rule: string) => void
    /* ----------  NEW: incoming rule to EDIT  ---------- */
    initialRule?: string | null
}

type Frequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY"
type WeekDay = "SU" | "MO" | "TU" | "WE" | "TH" | "FR" | "SA"
type MonthlyType = "date" | "weekday"

const weekDays = [
    { value: "SU", label: "Sun" },
    { value: "MO", label: "Mon" },
    { value: "TU", label: "Tue" },
    { value: "WE", label: "Wed" },
    { value: "TH", label: "Thu" },
    { value: "FR", label: "Fri" },
    { value: "SA", label: "Sat" },
]

export function RecurrenceDialog({ open, onOpenChange, onRecurrenceGenerated, initialRule }: RecurrenceDialogProps) {
    /* ----------  parse incoming RRULE once when dialog opens  ---------- */
    useEffect(() => {
        if (!open || !initialRule) return
        const rule = initialRule.replace(/^RRULE:/, "")
        const params = Object.fromEntries(rule.split(';').map(p => p.split('=') as [string, string]))

        setFrequency((params.FREQ as Frequency) || "WEEKLY")
        setInterval(Number(params.INTERVAL) || 1)

        if (params.BYDAY) setSelectedWeekDays(params.BYDAY.split(",") as WeekDay[])
        if (params.BYMONTHDAY) {
            setMonthlyType("date")
            setMonthDate(Number(params.BYMONTHDAY))
        }
        if (params.COUNT) {
            setEndType("count")
            setEndCount(Number(params.COUNT))
        }
        if (params.UNTIL) {
            setEndType("until")
            // UNTIL is UTC yyyymmddTHHMMSSZ → slice to yyyy-mm-dd
            setEndDate(params.UNTIL.slice(0, 4) + "-" + params.UNTIL.slice(4, 6) + "-" + params.UNTIL.slice(6, 8))
        }
    }, [open, initialRule])

    const [frequency, setFrequency] = useState<Frequency>("WEEKLY")
    const [interval, setInterval] = useState(1)
    const [selectedWeekDays, setSelectedWeekDays] = useState<WeekDay[]>(["MO"])
    const [monthlyType, setMonthlyType] = useState<MonthlyType>("date")
    const [monthDate, setMonthDate] = useState(1)
    const [endType, setEndType] = useState<"never" | "count" | "until">("never")
    const [endCount, setEndCount] = useState(10)
    const [endDate, setEndDate] = useState("")
    const [preview, setPreview] = useState("")

    /* ----------  preview text (unchanged)  ---------- */
    useEffect(() => {
        let previewText = ""
        if (interval === 1) {
            switch (frequency) {
                case "DAILY": previewText = "Every day"; break
                case "WEEKLY":
                    if (selectedWeekDays.length === 1) {
                        const dayName = weekDays.find(d => d.value === selectedWeekDays[0])?.label
                        previewText = `Every ${dayName}`
                    } else {
                        previewText = `Every week on ${selectedWeekDays.map(d => weekDays.find(wd => wd.value === d)?.label).join(", ")}`
                    }; break
                case "MONTHLY":
                    previewText = monthlyType === "date"
                        ? `Every month on the ${monthDate}${getOrdinalSuffix(monthDate)}`
                        : "Every month on the same weekday"
                    break
                case "YEARLY": previewText = "Every year"; break
            }
        } else {
            switch (frequency) {
                case "DAILY": previewText = `Every ${interval} days`; break
                case "WEEKLY":
                    previewText = `Every ${interval} weeks`
                    if (selectedWeekDays.length) previewText += ` on ${selectedWeekDays.map(d => weekDays.find(wd => wd.value === d)?.label).join(", ")}`
                    break
                case "MONTHLY": previewText = `Every ${interval} months`; break
                case "YEARLY": previewText = `Every ${interval} years`; break
            }
        }
        if (endType === "count") previewText += `, ${endCount} times`
        else if (endType === "until" && endDate) previewText += `, until ${new Date(endDate).toLocaleDateString()}`
        setPreview(previewText)
    }, [frequency, interval, selectedWeekDays, monthlyType, monthDate, endType, endCount, endDate])

    const getOrdinalSuffix = (num: number) => {
        const j = num % 10, k = num % 100
        if (j === 1 && k !== 11) return "st"
        if (j === 2 && k !== 12) return "nd"
        if (j === 3 && k !== 13) return "rd"
        return "th"
    }

    const handleWeekDayToggle = (day: WeekDay) => {
        setSelectedWeekDays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day])
    }

    const generateRRule = () => {
        let rule = `FREQ=${frequency}`
        if (interval > 1) rule += `;INTERVAL=${interval}`
        if (frequency === "WEEKLY" && selectedWeekDays.length) rule += `;BYDAY=${selectedWeekDays.join(",")}`
        if (frequency === "MONTHLY" && monthlyType === "date") rule += `;BYMONTHDAY=${monthDate}`
        if (endType === "count") rule += `;COUNT=${endCount}`
        else if (endType === "until" && endDate) {
            const until = new Date(endDate).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z"
            rule += `;UNTIL=${until}`
        }
        return `RRULE:${rule}`
    }

    const handleGenerate = () => onRecurrenceGenerated(generateRRule())

    const resetForm = () => {
        setFrequency("WEEKLY"); setInterval(1); setSelectedWeekDays(["MO"])
        setMonthlyType("date"); setMonthDate(1); setEndType("never")
        setEndCount(10); setEndDate("")
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Repeat className="h-5 w-5" />
                        Generate Recurrence Rule
                    </DialogTitle>
                    <DialogDescription>Configure how often this event should repeat</DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                    {/* Frequency */}
                    <div className="space-y-3">
                        <Label className="text-base font-semibold">Frequency</Label>
                        <Select value={frequency} onValueChange={(v: Frequency) => setFrequency(v)}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="DAILY">Daily</SelectItem>
                                <SelectItem value="WEEKLY">Weekly</SelectItem>
                                <SelectItem value="MONTHLY">Monthly</SelectItem>
                                <SelectItem value="YEARLY">Yearly</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Interval */}
                    <div className="space-y-3">
                        <Label className="text-base font-semibold">Repeat every</Label>
                        <div className="flex items-center gap-2">
                            <Input type="number" min="1" max="999" value={interval}
                                onChange={e => setInterval(Number.parseInt(e.target.value) || 1)}
                                className="w-20" />
                            <span className="text-sm text-muted-foreground">{frequency.toLowerCase()}(s)</span>
                        </div>
                    </div>

                    {/* Weekly days */}
                    {frequency === "WEEKLY" && (
                        <div className="space-y-3">
                            <Label className="text-base font-semibold">Days of the week</Label>
                            <div className="flex flex-wrap gap-2">
                                {weekDays.map(day => (
                                    <div key={day.value} className="flex items-center space-x-2">
                                        <Checkbox id={day.value}
                                            checked={selectedWeekDays.includes(day.value as WeekDay)}
                                            onCheckedChange={() => handleWeekDayToggle(day.value as WeekDay)} />
                                        <Label htmlFor={day.value} className="text-sm font-normal">{day.label}</Label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Monthly options */}
                    {frequency === "MONTHLY" && (
                        <div className="space-y-3">
                            <Label className="text-base font-semibold">Monthly recurrence</Label>
                            <RadioGroup value={monthlyType} onValueChange={(v: MonthlyType) => setMonthlyType(v)}>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="date" id="date" />
                                    <Label htmlFor="date" className="flex items-center gap-2">
                                        <Calendar className="h-4 w-4" />
                                        On day
                                        <Input type="number" min="1" max="31" value={monthDate}
                                            onChange={e => setMonthDate(Number.parseInt(e.target.value) || 1)}
                                            className="w-16" disabled={monthlyType !== "date"} />
                                        of the month
                                    </Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="weekday" id="weekday" />
                                    <Label htmlFor="weekday" className="flex items-center gap-2">
                                        <Clock className="h-4 w-4" />
                                        On the same weekday each month
                                    </Label>
                                </div>
                            </RadioGroup>
                        </div>
                    )}

                    {/* End options */}
                    <div className="space-y-3">
                        <Label className="text-base font-semibold">Ends</Label>
                        <RadioGroup value={endType} onValueChange={(v: "never" | "count" | "until") => setEndType(v)}>
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="never" id="never" />
                                <Label htmlFor="never">Never</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="count" id="count" />
                                <Label htmlFor="count" className="flex items-center gap-2">
                                    After
                                    <Input type="number" min="1" max="999" value={endCount}
                                        onChange={e => setEndCount(Number.parseInt(e.target.value) || 1)}
                                        className="w-20" disabled={endType !== "count"} />
                                    occurrences
                                </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="until" id="until" />
                                <Label htmlFor="until" className="flex items-center gap-2">
                                    On
                                    <Input type="date" value={endDate}
                                        onChange={e => setEndDate(e.target.value)}
                                        disabled={endType !== "until"} />
                                </Label>
                            </div>
                        </RadioGroup>
                    </div>

                    {/* Preview */}
                    <div className="p-4 bg-muted rounded-lg">
                        <Label className="text-sm font-semibold text-muted-foreground">Preview</Label>
                        <p className="text-sm mt-1">{preview}</p>
                    </div>
                </div>

                <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={resetForm}>Reset</Button>
                    <Button onClick={handleGenerate}>Generate Rule</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
