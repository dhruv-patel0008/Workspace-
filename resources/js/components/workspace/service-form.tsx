import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Search } from "lucide-react"
import { TaskType } from "@/types/task"
import { Service } from "@/types/workspace"

interface ServiceFormData {
    id?: number
    name: string
    description: string
    task_type_ids: number[]
}

interface ServiceFormProps {
    formData: ServiceFormData
    setFormData: (data: ServiceFormData) => void
    onSubmit: (e: React.FormEvent) => void
    onBack: () => void
    taskTypes: TaskType[]
    isEdit?: boolean
}

export default function ServiceForm({ formData, setFormData, onSubmit, onBack, taskTypes, isEdit = false }: ServiceFormProps) {
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [taskTypeSearch, setTaskTypeSearch] = useState("")

    const validate = () => {
        const newErrors: Record<string, string> = {}
        if (!formData.name.trim()) newErrors.name = "Service name is required"
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!validate()) return
        onSubmit(e)
    }

    const toggleTaskType = (id: number) => {
        const current = formData.task_type_ids
        setFormData({
            ...formData,
            task_type_ids: current.includes(id)
                ? current.filter((x) => x !== id)
                : [...current, id],
        })
    }

    const filteredTaskTypes = taskTypes.filter((tt) =>
        tt.name.toLowerCase().includes(taskTypeSearch.toLowerCase())
    )

    return (
        <Card>
            <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Left: Basic Info */}
                        <div className="space-y-4">
                            <h3 className="text-sm font-semibold border-b pb-2">Service Details</h3>

                            <div className="space-y-1">
                                <Label htmlFor="name" className="text-xs font-medium">Service Name *</Label>
                                <Input
                                    id="name"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g. Social Media Management"
                                    className={`h-9 text-sm ${errors.name ? "border-red-500" : ""}`}
                                />
                                {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
                            </div>

                            <div className="space-y-1">
                                <Label htmlFor="description" className="text-xs font-medium">Description</Label>
                                <textarea
                                    id="description"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Brief description of this service..."
                                    rows={4}
                                    className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
                                />
                            </div>
                        </div>

                        {/* Right: Task Types */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between border-b pb-2">
                                <h3 className="text-sm font-semibold">Task Types</h3>
                                {formData.task_type_ids.length > 0 && (
                                    <Badge variant="secondary">{formData.task_type_ids.length} selected</Badge>
                                )}
                            </div>

                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                                <Input
                                    placeholder="Search task types..."
                                    value={taskTypeSearch}
                                    onChange={(e) => setTaskTypeSearch(e.target.value)}
                                    className="pl-9 h-8 text-sm"
                                />
                            </div>

                            <div className="border rounded-md overflow-y-auto max-h-64 divide-y">
                                {filteredTaskTypes.length === 0 ? (
                                    <p className="text-sm text-muted-foreground text-center py-4">No task types found</p>
                                ) : (
                                    filteredTaskTypes.map((tt) => (
                                        <label
                                            key={tt.id}
                                            className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-muted/50 transition-colors"
                                        >
                                            <Checkbox
                                                checked={formData.task_type_ids.includes(tt.id)}
                                                onCheckedChange={() => toggleTaskType(tt.id)}
                                            />
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium truncate">{tt.name}</p>
                                                {tt.department && (
                                                    <p className="text-xs text-muted-foreground">{tt.department.name}</p>
                                                )}
                                            </div>
                                        </label>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <Button type="button" variant="outline" onClick={onBack} className="px-6 bg-transparent">
                            Cancel
                        </Button>
                        <Button type="submit" className="px-6">
                            {isEdit ? "Update Service" : "Create Service"}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    )
}

export type { ServiceFormData }
