import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { PermissionGroupConfig, Role } from "@/types/workspace"
import { Checkbox } from "../ui/checkbox"
import { set } from "date-fns"

interface RoleFormProps {
    formData: Role
    setFormData: (data: Role) => void
    onSubmit: (e: React.FormEvent) => void
    onBack: () => void
    userPermissions: PermissionGroupConfig[]
}

export default function RoleForm({ formData, setFormData, onSubmit, onBack, userPermissions }: RoleFormProps) {
    const [errors, setErrors] = useState<Record<string, string>>({})

    const validateForm = () => {
        const newErrors: Record<string, string> = {}
        if (!formData.name.trim()) newErrors.name = "Required"
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!validateForm()) return

        onSubmit(e);
    }

    return (
        <Card>
            <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Basic Information */}
                    <div className="">
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                                <div className="space-y-2">
                                    <Label htmlFor="name" className="text-xs font-medium">
                                        Role Name *
                                    </Label>
                                    <Input
                                        id="name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="Role name"
                                        className={`h-9 text-sm ${errors.name ? "border-red-500" : ""}`}
                                    />
                                    {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
                                </div>
                            </div>
                        </div>
                    </div>

                    {userPermissions.length > 0 && userPermissions.map((group) => (
                        <div className="space-y-4 mt-6" key={group.groupName}>
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 border-b pb-2">{group.groupName}</h3>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                                {group.permissions.map((permission) => (
                                    <div key={permission.key} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={permission.key}
                                            checked={formData.permissions?.some(p => p.name === permission.key)}
                                            onCheckedChange={(checked) => {
                                                setFormData({
                                                    ...formData,
                                                    permissions: checked
                                                        ? [...(formData.permissions || []), { id: 0, name: permission.key }]
                                                        : formData.permissions?.filter(p => p.name !== permission.key) || [],
                                                })
                                            }}
                                        />
                                        <Label htmlFor={permission.key} className="text-sm">
                                            {permission.label}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}

                    {/* Form Actions */}
                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <Button type="button" variant="outline" onClick={onBack} className="px-6 bg-transparent">
                            Cancel
                        </Button>
                        <Button type="submit" className="px-6">
                            Save changes
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    )
}
