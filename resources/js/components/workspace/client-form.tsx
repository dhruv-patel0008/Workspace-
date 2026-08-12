import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Plus, X, CalendarIcon } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { ClientContact, ClientPayload, Service, Team } from "@/types/workspace"
import { accentColors } from "@/lib/accent-colors"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select"
import { User } from "@/types"

const accent_colors = accentColors;

interface ClientFormProps {
    formData: ClientPayload,
    setFormData: (data: ClientPayload) => void,
    onSubmit: (e: React.FormEvent) => void,
    onBack: () => void,
    support_managers: User[],
    teams: Team[],
    services?: Service[],
}

export default function ClientForm({ formData, setFormData, onSubmit, onBack, support_managers, teams, services = [] }: ClientFormProps) {

    const [selectedDate, setSelectedDate] = useState<Date>(new Date())
    const [errors, setErrors] = useState<Record<string, string>>({})

    const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setFormData({
                ...formData,
                logoFile: file,
            })
        }
    };

    const validateForm = () => {
        const newErrors: Record<string, string> = {}

        if (!formData.name.trim()) newErrors.name = "Required"
        if (!formData.email.trim()) newErrors.email = "Required"
        else if (!formData.email.includes("@")) newErrors.email = "Invalid email"
        if (!formData.onboarding_date) newErrors.onboarding_date = "Required"

        formData.client_contacts.forEach((contact: ClientContact, index: number) => {
            if (contact.name.trim() || contact.email.trim()) {
                if (!contact.name.trim()) newErrors[`contact_${index}_name`] = "Required"
                if (!contact.email.trim()) newErrors[`contact_${index}_email`] = "Required"
                else if (!contact.email.includes("@")) newErrors[`contact_${index}_email`] = "Invalid"
            }
        })

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!validateForm()) return
        onSubmit(e);
    }

    const addContactPerson = () => {
        setFormData({
            ...formData,
            client_contacts: [...formData.client_contacts, { id: Date.now(), name: "", email: "", mobile: "" }],
        })
    }

    const removeContactPerson = (id: number) => {
        if (formData.client_contacts.length > 1) {
            setFormData({
                ...formData,
                client_contacts: formData.client_contacts.filter((contact: ClientContact) => contact.id !== id),
            })
        }
    }

    const updateContactPerson = (id: number, field: keyof ClientContact, value: string) => {
        setFormData({
            ...formData,
            client_contacts: formData.client_contacts.map((contact: ClientContact) =>
                contact.id === id ? { ...contact, [field]: value } : contact,
            ),
        })
    }

    const handleDateSelect = (date: Date | undefined) => {
        if (date) {
            setSelectedDate(date)
            setFormData({ ...formData, onboarding_date: date.toISOString().split("T")[0] })
        }
    }

    return (
        <Card>
            <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Basic Information */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 border-b pb-2">Basic Information</h3>

                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <Label htmlFor="name" className="text-xs font-medium">
                                        Client Name *
                                    </Label>
                                    <Input
                                        id="name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="Company name"
                                        className={`h-9 text-sm ${errors.name ? "border-red-500" : ""}`}
                                    />
                                    {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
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
                                    <Label className="text-xs font-medium">Onboarding Date *</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button
                                                variant="outline"
                                                className={cn(
                                                    "w-full h-9 text-sm justify-start text-left font-normal",
                                                    !selectedDate && "text-muted-foreground",
                                                    errors.onboarding_date && "border-red-500",
                                                )}
                                            >
                                                <CalendarIcon className="mr-2 h-4 w-4" />
                                                {selectedDate ? format(selectedDate, "PPP") : <span>Pick a date</span>}
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="start">
                                            <Calendar mode="single" selected={selectedDate} onSelect={handleDateSelect} />
                                        </PopoverContent>
                                    </Popover>
                                    {errors.onboarding_date && <p className="text-xs text-red-500">{errors.onboarding_date}</p>}
                                </div>

                            </div>
                        </div>

                        <div className="space-y-4">
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 border-b pb-2">Business Details</h3>

                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <Label htmlFor="logo" className="text-xs font-medium">
                                        Company Logo
                                    </Label>
                                    <div className="relative">
                                        <input
                                            id="logo"
                                            type="file"
                                            accept="image/*"
                                            onChange={handleLogoChange}
                                            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-3 file:border-0 file:text-xs file:font-medium file:bg-gray-200 file:text-gray-700 hover:file:bg-gray-300 border border-gray-300 rounded-md h-8"
                                        />
                                    </div>
                                    {formData.logo && (
                                        <div className="flex items-center gap-2 mt-1">
                                            <img
                                                src={formData.logo || "/placeholder.svg"}
                                                alt="Logo preview"
                                                className="w-6 h-6 object-cover rounded"
                                            />
                                            <span className="text-xs text-gray-500">Logo selected</span>
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-xs font-medium">Brand Color</Label>
                                    <div className="flex gap-2 flex-wrap">
                                        {accent_colors.map((colorOption) => (
                                            <button
                                                key={colorOption.color}
                                                type="button"
                                                className={`w-8 h-8 rounded-md border-2 transition-all ${formData.accent_color === colorOption.color
                                                    ? "border-gray-900 scale-110"
                                                    : "border-gray-200 hover:border-gray-300"
                                                    }`}
                                                style={{ backgroundColor: colorOption.color }}
                                                onClick={() => setFormData({ ...formData, accent_color: colorOption.color })}
                                                title={colorOption.name}
                                            />
                                        ))}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        Selected: {accent_colors.find((c) => c.color === formData.accent_color)?.name}
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 gap-4">

                                    <div className="space-y-2">
                                        <Label className="text-xs font-medium">Service Type</Label>
                                        <div className="flex flex-col gap-1">
                                            <label className="flex items-center space-x-2 cursor-pointer">
                                                <input
                                                    type="radio"
                                                    name="service_type"
                                                    value="recurring"
                                                    checked={formData.service_type === "recurring"}
                                                    onChange={(e) =>
                                                        setFormData({ ...formData, service_type: e.target.value as "recurring" | "one_time" })
                                                    }
                                                    className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                                                />
                                                <span className="text-sm">Recurring</span>
                                            </label>
                                            <label className="flex items-center space-x-2 cursor-pointer">
                                                <input
                                                    type="radio"
                                                    name="service_type"
                                                    value="one_time"
                                                    checked={formData.service_type === "one_time"}
                                                    onChange={(e) =>
                                                        setFormData({ ...formData, service_type: e.target.value as "recurring" | "one_time" })
                                                    }
                                                    className="w-4 h-4 text-green-600 border-gray-300 focus:ring-green-500"
                                                />
                                                <span className="text-sm">One time</span>
                                            </label>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label className="text-xs font-medium">Status</Label>
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id="active-status"
                                                checked={formData.status === "active"}
                                                onCheckedChange={(checked) =>
                                                    setFormData({ ...formData, status: checked ? "active" : "inactive" })
                                                }
                                            />
                                            <Label htmlFor="active-status" className="text-sm cursor-pointer">
                                                Active Client
                                            </Label>
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            {formData.status === "active" ? "Client is currently active" : "Client is inactive"}
                                        </p>
                                    </div>

                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4 mt-6">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 border-b pb-2">Team and Support</h3>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                            <div className="space-y-2">
                                <Label htmlFor="team" className="text-xs font-medium">
                                    Team
                                </Label>
                                <Select value={formData.team?.id.toString()}
                                    onValueChange={(value) => setFormData({ ...formData, team: teams.find(tm => tm.id.toString() === value) })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select support team" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="-1">No team</SelectItem>
                                        {teams.map((tm) => (
                                            <SelectItem key={tm.id} value={tm.id.toString()}>
                                                {tm.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="support_person1" className="text-xs font-medium">
                                    Support Person 1
                                </Label>
                                <Select value={formData.support_person1?.id.toString()}
                                    onValueChange={(value) => setFormData({ ...formData, support_person1: support_managers.find(manager => manager.id.toString() === value) })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select support person 1" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="-1">None</SelectItem>
                                        {support_managers.map((manager) => (
                                            manager.id !== formData.support_person2?.id && (
                                                <SelectItem key={manager.id} value={manager.id.toString()}>
                                                    {manager.name}
                                                </SelectItem>
                                            )
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="support_person2" className="text-xs font-medium">
                                    Support Person 2
                                </Label>
                                <Select value={formData.support_person2?.id.toString()}
                                    onValueChange={(value) => setFormData({ ...formData, support_person2: support_managers.find(manager => manager.id.toString() === value) })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select support person 2" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="-1">None</SelectItem>
                                        {support_managers.map((manager) => (
                                            manager.id !== formData.support_person1?.id && (
                                                <SelectItem key={manager.id} value={manager.id.toString()}>
                                                    {manager.name}
                                                </SelectItem>
                                            )
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                    </div>

                    {/* Services */}
                    {services.length > 0 && (
                        <div className="space-y-3 mt-6">
                            <div className="flex items-center justify-between border-b pb-2">
                                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Assigned Services</h3>
                                {(formData.service_ids ?? []).length > 0 && (
                                    <Badge variant="secondary">{(formData.service_ids ?? []).length} selected</Badge>
                                )}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                {services.map((svc) => {
                                    const isChecked = (formData.service_ids ?? []).includes(svc.id)
                                    return (
                                        <label
                                            key={svc.id}
                                            className="flex items-center gap-2 border rounded-md px-3 py-2 cursor-pointer hover:bg-muted/50 transition-colors"
                                        >
                                            <Checkbox
                                                checked={isChecked}
                                                onCheckedChange={(checked) => {
                                                    const current = formData.service_ids ?? []
                                                    setFormData({
                                                        ...formData,
                                                        service_ids: checked
                                                            ? [...current, svc.id]
                                                            : current.filter((id) => id !== svc.id),
                                                    })
                                                }}
                                            />
                                            <span className="text-sm">{svc.name}</span>
                                        </label>
                                    )
                                })}
                            </div>
                        </div>
                    )}

                    {/* Contact Persons */}
                    <div className="space-y-3 mt-10">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Contact Persons (Clients)</h3>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={addContactPerson}
                                className="h-8 text-xs bg-transparent"
                            >
                                <Plus className="h-3 w-3 mr-1" />
                                Add
                            </Button>
                        </div>

                        <div className="space-y-3">
                            {formData.client_contacts.map((contact: ClientContact, index: number) => (
                                <div key={contact.id} className="border rounded-md p-3 bg-gray-50/50 dark:bg-gray-800/50">
                                    <div className="flex items-center justify-between mb-2">
                                        <Badge variant="secondary" className="text-xs h-5 overflow-hidden">
                                            Contact {index + 1}
                                        </Badge>
                                        {formData.client_contacts.length > 1 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeContactPerson(contact.id)}
                                                className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                                            >
                                                <X className="h-3 w-3" />
                                            </Button>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-3 gap-2">
                                        <div className="space-y-1">
                                            <Label className="text-xs">Name</Label>
                                            <Input
                                                value={contact.name}
                                                onChange={(e) => updateContactPerson(contact.id, "name", e.target.value)}
                                                placeholder="John Smith"
                                                className={`h-8 text-sm ${errors[`contact_${index}_name`] ? "border-red-500" : ""}`}
                                            />
                                            {errors[`contact_${index}_name`] && (
                                                <p className="text-xs text-red-500">{errors[`contact_${index}_name`]}</p>
                                            )}
                                        </div>

                                        <div className="space-y-1">
                                            <Label className="text-xs">Email</Label>
                                            <Input
                                                type="email"
                                                value={contact.email}
                                                onChange={(e) => updateContactPerson(contact.id, "email", e.target.value)}
                                                placeholder="john@company.com"
                                                className={`h-8 text-sm ${errors[`contact_${index}_email`] ? "border-red-500" : ""}`}
                                            />
                                            {errors[`contact_${index}_email`] && (
                                                <p className="text-xs text-red-500">{errors[`contact_${index}_email`]}</p>
                                            )}
                                        </div>

                                        <div className="space-y-1">
                                            <Label className="text-xs">Mobile</Label>
                                            <Input
                                                value={contact.mobile ?? ""}
                                                onChange={(e) => updateContactPerson(contact.id, "mobile", e.target.value)}
                                                placeholder="+1 (555) 123-4567"
                                                className={`h-8 text-sm ${errors[`contact_${index}_mobile`] ? "border-red-500" : ""}`}
                                            />
                                            {errors[`contact_${index}_mobile`] && (
                                                <p className="text-xs text-red-500">{errors[`contact_${index}_mobile`]}</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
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