import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Save } from "lucide-react"
import { TaskType } from "@/types/task"
import { Department, SlaPolicy } from "@/types/workspace"
import { router } from "@inertiajs/react"
import { showFormErrors } from "@/lib/utils"

interface TaskTypeFormProps {
    departments: Department[];
    sla_policies: SlaPolicy[];
    formData: TaskType;
    setFormData: (taskType: TaskType) => void;
    isDialogOpen: boolean;
    setIsDialogOpen: (open: boolean) => void;
    onSuccess: () => void;
}

export function TaskTypeForm({ departments, sla_policies, formData, setFormData, isDialogOpen, setIsDialogOpen, onSuccess }: TaskTypeFormProps) {
    const [errors, setErrors] = useState<Record<string, string>>({})
    const operationTypeCreate = formData.id > 0 ? false : true
    const [payload_status, setPayloadStatus] = useState<"idle" | "submitting" | "success" | "error">("idle")

    useEffect(() => {
        if (!isDialogOpen && payload_status !== "submitting") {
            setErrors({})
            setPayloadStatus("idle")
        }
    }, [isDialogOpen, payload_status, setIsDialogOpen]) // Added payload_status and setIsDialogOpen to dependency array for correctness

    const validateForm = () => {
        const newErrors: Record<string, string> = {}
        if (!formData.name.trim()) newErrors.name = "Required"
        if (!formData.department?.id) newErrors.department_id = "Required"
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!validateForm()) return
        if (payload_status === "submitting") return
        setPayloadStatus("submitting")

        const dataToSend: any = {
            ...formData,
            department_id: formData.department?.id || null,
            sla_policy_id: formData.sla_policy?.id || null,
        }

        const inertiaOptions = {
            onSuccess: () => {
                setPayloadStatus("success")
                setIsDialogOpen(false)
                onSuccess()
            },
            onError: (errors: any) => {
                showFormErrors(errors)
                setPayloadStatus("error")
            },
            preserveScroll: true,
        }

        if (operationTypeCreate) {
            router.post(route('task-types.store'), dataToSend, inertiaOptions)
        } else {
            router.post(route('task-types.update', formData.id), dataToSend, inertiaOptions)
        }
    }

    return (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>{operationTypeCreate ? "Create New Task Type" : "Edit Task Type"}</DialogTitle>
                    <DialogDescription>Define a task type with specific requirements and settings</DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="flex gap-4">
                        <div className="flex-1 space-y-2">
                            <Label htmlFor="name" className="text-sm font-medium">Task Type Name *</Label>
                            <Input
                                id="name"
                                type="text"
                                placeholder="e.g., Bug Fix, Feature Development"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                            />
                            {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
                        </div>

                        <div className="flex-1 space-y-2">
                            <Label htmlFor="department" className="text-sm font-medium">Department *</Label>
                            <Select
                                value={formData.department?.id?.toString() || ""}
                                onValueChange={(value) =>
                                    setFormData({
                                        ...formData,
                                        department: departments.find(d => d.id.toString() === value)
                                    })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select dept" />
                                </SelectTrigger>
                                <SelectContent>
                                    {departments.map((dept) => (
                                        <SelectItem key={dept.id} value={dept.id.toString()}>
                                            {dept.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {errors.department_id && <p className="text-xs text-red-500">{errors.department_id}</p>}
                        </div>
                    </div>

                    {/* Merged: Default Estimate (Hours, float) and SLA Policy (Side-by-side layout) */}
                    <div className="flex gap-4">
                        <div className="flex-1 space-y-2">
                            <Label htmlFor="default_estimate_hours" className="text-sm font-medium">
                                Default Estimate Minutes (optional)
                            </Label>
                            <Input
                                id="default_estimate_hours"
                                type="number"
                                step="0.01" // Allows for fractional hours
                                min="0"
                                placeholder="e.g., 30"
                                value={formData.default_estimate_hours ?? ""}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        // Use parseFloat for hours
                                        default_estimate_hours: e.target.value ? parseFloat(e.target.value) : null
                                    })}
                            />
                        </div>

                        <div className="flex-1 space-y-2">
                            <Label htmlFor="sla_policy" className="text-sm font-medium">
                                SLA Policy (optional)
                            </Label>
                            <Select
                                value={formData.sla_policy?.id?.toString() || "none"}
                                onValueChange={(value) => {
                                    const selectedPolicy = value === "none"
                                        ? null
                                        : sla_policies.find(p => p.id.toString() === value) || null;
                                    setFormData({ ...formData, sla_policy: selectedPolicy });
                                }}
                            >
                                <SelectTrigger id="sla_policy">
                                    <SelectValue placeholder="Select SLA Policy" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">None (No SLA)</SelectItem>
                                    {sla_policies.map((policy) => (
                                        <SelectItem key={policy.id} value={policy.id.toString()}>
                                            {policy.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <Label className="text-sm font-medium">Settings</Label>

                        <div className="flex items-center space-x-3">
                            <Checkbox
                                id="is_counter"
                                checked={formData.is_counter}
                                onCheckedChange={(checked) => setFormData({ ...formData, is_counter: !!checked })}
                            />
                            <Label htmlFor="is_counter" className="text-sm cursor-pointer">Counter Task</Label>
                        </div>

                        <div className="flex items-center space-x-3">
                            <Checkbox
                                id="require_qa"
                                checked={formData.require_qa}
                                onCheckedChange={(checked) => setFormData({ ...formData, require_qa: !!checked })}
                            />
                            <Label htmlFor="require_qa" className="text-sm cursor-pointer">Require Validation</Label>
                        </div>

                        <div className="flex items-center space-x-3">
                            <Checkbox
                                id="require_feedback"
                                checked={formData.require_feedback}
                                onCheckedChange={(checked) => setFormData({ ...formData, require_feedback: !!checked })}
                            />
                            <Label htmlFor="require_feedback" className="text-sm cursor-pointer">Require Feedback</Label>
                        </div>

                        <div className="flex items-center space-x-3">
                            <Checkbox
                                id="skipped_hod_review"
                                checked={formData.skipped_hod_review}
                                onCheckedChange={(checked) => setFormData({ ...formData, skipped_hod_review: !!checked })}
                            />
                            <Label htmlFor="skipped_hod_review" className="text-sm cursor-pointer">Skip HOD Review</Label>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            className="flex items-center gap-2"
                            disabled={!formData.name.trim() || payload_status === "submitting"}
                        >
                            <Save className="h-4 w-4" />
                            Save changes
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
