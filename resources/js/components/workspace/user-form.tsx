import { useState } from "react"
import { User } from "@/types"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { Department, Role } from "@/types/workspace"

interface UserFormProps {
    formData: User,
    setFormData: (data: User) => void,
    onSubmit: (e: React.FormEvent) => void,
    onBack: () => void,
    departments: Department[],
    managers: User[]
    roles: Role[]
}

export default function UserForm({ formData, setFormData, onSubmit, onBack, departments, managers, roles }: UserFormProps) {

    const [errors, setErrors] = useState<Record<string, string>>({})

    const handleDepartmentChange = (value: string) => {
        const selectedDepartment = departments.find(dept => dept.id.toString() === value);
        setFormData({
            ...formData,
            department: selectedDepartment,
            manager: null
        });
    };

    const validateForm = () => {
        const newErrors: Record<string, string> = {}

        if (!formData.name.trim()) newErrors.name = "Required"
        if (!formData.email.trim()) newErrors.email = "Required"
        else if (!formData.email.includes("@")) newErrors.email = "Invalid email"

        if (formData.password && formData.password_confirmed && formData.password !== formData.password_confirmed) newErrors.password_confirmed = "Passwords do not match"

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
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 border-b pb-2">Basic Information</h3>

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                                <div className="space-y-1">
                                    <Label htmlFor="name" className="text-xs font-medium">
                                        Full Name *
                                    </Label>
                                    <Input
                                        id="name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="Full name"
                                        className={`h-9 text-sm ${errors.name ? "border-red-500" : ""}`}
                                    />
                                    {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="role" className="text-xs font-medium">
                                        Role
                                    </Label>
                                    <Select value={formData.role?.id.toString()}
                                        onValueChange={(value) => setFormData({ ...formData, role: roles.find(role => role.id.toString() === value) })}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select system role" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {roles.map((role) => (
                                                <SelectItem key={role.id} value={role.id.toString()}>
                                                    {role.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="mobile" className="text-xs font-medium">
                                        Mobile
                                    </Label>
                                    <Input
                                        id="mobile"
                                        value={formData.mobile ?? ""}
                                        onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                                        placeholder="+1 (555) 123-4567"
                                        className={`h-9 text-sm ${errors.mobile ? "border-red-500" : ""}`}
                                    />
                                    {errors.mobile && <p className="text-xs text-red-500">{errors.mobile}</p>}
                                </div>


                                <div className="space-y-1">
                                    <Label htmlFor="email" className="text-xs font-medium">
                                        Email *
                                    </Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        placeholder="contact@company.com"
                                        className={`h-9 text-sm ${errors.email ? "border-red-500" : ""}`}
                                    />
                                    {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="password" className="text-xs font-medium">
                                        Password
                                    </Label>
                                    <Input
                                        id="password"
                                        type="password"
                                        placeholder="Enter password"
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        autoComplete="new-password"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="password_confirmed" className="text-xs font-medium">
                                        Confirm Password
                                    </Label>
                                    <Input
                                        id="password_confirmed"
                                        type="password"
                                        placeholder="Confirm password"
                                        onChange={(e) => setFormData({ ...formData, password_confirmed: e.target.value })}
                                        autoComplete="new-password"
                                    />
                                    {errors.password_confirmed && <p className="text-xs text-red-500">{errors.password_confirmed}</p>}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="pt-5">
                        <div className="space-y-4">
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 border-b pb-2">Org Details</h3>

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                                <div className="space-y-1">
                                    <Label htmlFor="employee_id" className="text-xs font-medium">
                                        Employee ID
                                    </Label>
                                    <Input
                                        id="employee_id"
                                        value={formData.employee_id}
                                        onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                                        placeholder="EC0001"
                                        className={`h-9 text-sm ${errors.employee_id ? "border-red-500" : ""}`}
                                    />
                                    {errors.employee_id && <p className="text-xs text-red-500">{errors.employee_id}</p>}
                                </div>


                                <div className="space-y-2">
                                    <Label htmlFor="department" className="text-xs font-medium">
                                        Department
                                    </Label>
                                    <Select value={formData.department?.id.toString()}
                                        onValueChange={(value) => handleDepartmentChange(value)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select department" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {departments.map((dept) => (
                                                <SelectItem key={dept.id} value={dept.id.toString()}>
                                                    {dept.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="designation" className="text-xs font-medium">
                                        Designation
                                    </Label>
                                    <Input
                                        id="designation"
                                        placeholder="Software Engineer"
                                        value={formData.designation}
                                        onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="manager" className="text-xs font-medium">
                                        Reporting Head
                                    </Label>
                                    <Select value={formData.manager?.id.toString()}
                                        onValueChange={(value) => setFormData({ ...formData, manager: managers.find(manager => manager.id.toString() === value) || null })}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select Reporting Head" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {managers.map((manager) => (
                                                manager.id != formData.id && (
                                                    <SelectItem key={manager.id} value={manager.id.toString()}>
                                                        {manager.name}
                                                    </SelectItem>
                                                )
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>


                                <div className="space-y-2">
                                    <Label className="text-xs font-medium">HOD</Label>
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="active-status"
                                            checked={formData.is_department_head ? true : false}
                                            onCheckedChange={(checked) =>
                                                setFormData({ ...formData, is_department_head: checked ? true : false })
                                            }
                                        />
                                        <Label htmlFor="active-status" className="text-sm cursor-pointer">
                                            Department Head
                                        </Label>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        {formData.is_department_head ? "User is department head" : "User is not a department head"}
                                    </p>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-medium">Project Manager</Label>
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="active-status-team-lead"
                                            checked={formData.is_team_lead ? true : false}
                                            onCheckedChange={(checked) =>
                                                setFormData({ ...formData, is_team_lead: checked ? true : false })
                                            }
                                        />
                                        <Label htmlFor="active-status-team-lead" className="text-sm cursor-pointer">
                                            Project Manager
                                        </Label>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        {formData.is_team_lead ? "User is project manager" : "User is not a project manager"}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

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
