import { useState } from "react"
import { User } from "@/types"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { TeamPayload } from "@/types/workspace"
import { Plus, Search, X } from "lucide-react"
import { Badge } from "../ui/badge"
import { Textarea } from "../ui/textarea"

export default function TeamForm({ formData, setFormData, onSubmit, onBack, users, managers }: { formData: TeamPayload, setFormData: (data: TeamPayload) => void, onSubmit: (e: React.FormEvent) => void, onBack: () => void, users: User[], managers: User[] }) {

    const [errors, setErrors] = useState<Record<string, string>>({})
    const [searchQuery, setSearchQuery] = useState("")
    const [showSearchResults, setShowSearchResults] = useState(false)
    const filteredUsers = users.filter(user =>
        user.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !formData.members.find(member => member.id === user.id)
    )
    const handleMemberSelect = (userId: number) => {
        const user = users.find(u => u.id === userId);
        if (user) {
            setFormData({
                ...formData,
                members: [...formData.members, user]
            })
        }
        setSearchQuery("")
        setShowSearchResults(false)
    }

    const validateForm = () => {
        const newErrors: Record<string, string> = {}

        if (!formData.name.trim()) newErrors.name = "Required"
        if (!formData.lead) newErrors.lead = "Required"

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
                                        Team Name *
                                    </Label>
                                    <Input
                                        id="name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="Team name"
                                        className={`h-9 text-sm ${errors.name ? "border-red-500" : ""}`}
                                    />
                                    {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="manager" className="text-xs font-medium">
                                        Team Lead
                                    </Label>
                                    <Select value={formData.lead?.id.toString()}
                                        onValueChange={(value) => setFormData({ ...formData, lead: managers.find(manager => manager.id.toString() === value) || null })}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select manager" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {managers.map((manager) => (
                                                <SelectItem key={manager.id} value={manager.id.toString()}>
                                                    {manager.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.lead && <p className="text-xs text-red-500">{errors.lead}</p>}
                                </div>

                                <div></div>

                                <div className="space-y-2 col-span-2">
                                    <Label htmlFor="description">Description</Label>
                                    <Textarea
                                        id="description"
                                        value={formData.description ?? ''}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        rows={3}
                                    />
                                </div>

                            </div>
                        </div>
                    </div>

                    <div className="pt-5">
                        <div className="space-y-4">

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">

                                <div className="space-y-4 col-span-3">
                                    <Label>Team Members</Label>

                                    {/* Search Input */}
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                                        <Input
                                            placeholder="Search users by name"
                                            value={searchQuery}
                                            onChange={(e) => {
                                                setSearchQuery(e.target.value)
                                                setShowSearchResults(e.target.value.length > 0)
                                            }}
                                            onFocus={() => setShowSearchResults(searchQuery.length > 0)}
                                            className="pl-10"
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") e.preventDefault()
                                            }}
                                        />

                                        {/* Search Results Dropdown */}
                                        {showSearchResults && (
                                            <div className="absolute z-10 w-full mt-1 bg-background border rounded-lg shadow-lg max-h-64 overflow-y-auto">
                                                {filteredUsers.length === 0 ? (
                                                    <div className="p-3 text-sm text-muted-foreground">
                                                        {searchQuery ? "No users found" : "Start typing to search users"}
                                                    </div>
                                                ) : (
                                                    filteredUsers.map((user) => (
                                                        <button
                                                            key={user.id}
                                                            type="button"
                                                            onClick={() => handleMemberSelect(user.id)}
                                                            className="w-full p-3 text-left hover:bg-muted flex items-center justify-between group"
                                                        >
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm font-medium text-foreground">{user.name}</p>
                                                                <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <Badge variant="secondary" className="text-xs">
                                                                    {user.department?.name || "No Dept"}
                                                                </Badge>
                                                                <Plus className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
                                                            </div>
                                                        </button>
                                                    ))
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Selected Users Display */}
                                    {formData.members.length > 0 && (
                                        <div className="space-y-3">
                                            <Label className="text-sm text-muted-foreground">Selected Members ({formData.members.length})</Label>
                                            <div className="border rounded-lg p-4 space-y-2 overflow-y-auto grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                                                {formData.members.map((user) => (
                                                    <div key={user.id} className="flex items-center justify-between p-2 bg-muted rounded-md">
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-sm font-medium text-foreground">{user.name}</p>
                                                            <p className="text-xs text-muted-foreground">{user.email}</p>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <Badge variant="secondary" className="text-xs">
                                                                {user.department?.name || "No Dept"}
                                                            </Badge>
                                                            <button
                                                                type="button"
                                                                onClick={() => setFormData({ ...formData, members: formData.members.filter(member => member.id !== user.id) })}
                                                                className="p-1 hover:bg-destructive hover:text-white rounded-full transition-colors"
                                                            >
                                                                <X className="h-3 w-3" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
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
