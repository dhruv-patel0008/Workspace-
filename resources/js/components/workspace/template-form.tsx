import React, { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Paperclip, Plus, Search, Trash2, X, Save } from "lucide-react"
import { Badge } from "@/components/ui/badge"

// --- Mock Types (Assumes these are defined elsewhere in the project) ---
interface User {
    id: number;
    name: string;
    email: string;
}

interface Team {
    id: number;
    name: string;
}

interface TemplateAttachment {
    id: number;
    filename: string;
}

// --- Template Form Data Type ---
interface TemplatePayload {
    id?: number; // Optional ID for existing templates
    title: string;
    description: string;
    teamId: number | null;
    isPublic: boolean;
    members: User[];
    attachments: TemplateAttachment[];
}

interface TemplateFormProps {
    template?: TemplatePayload; // Optional template data for editing
    onSubmit: (data: TemplatePayload) => void;
    onDelete?: (id: number) => void;
    onBack: () => void;
    users: User[];
    teams: Team[];
}

export default function TemplateForm({ template, onSubmit, onDelete, onBack, users, teams }: TemplateFormProps) {
    const [formData, setFormData] = useState<TemplatePayload>(
        template || {
            title: "",
            description: "",
            teamId: null,
            isPublic: false,
            members: [],
            attachments: [],
        }
    );
    const isEditMode = !!template?.id;
    const [searchQuery, setSearchQuery] = useState("");
    const [showSearchResults, setShowSearchResults] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSaving, setIsSaving] = useState(false);

    // Filter users based on search query and if they are already added
    const filteredUsers = users.filter(user =>
        user.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !formData.members.find(member => member.id === user.id)
    );

    useEffect(() => {
        if (isEditMode) {
            setFormData(template as TemplatePayload);
        }
    }, [isEditMode, template]);

    const handleMemberSelect = (userId: number) => {
        const user = users.find(u => u.id === userId);
        if (user) {
            setFormData({
                ...formData,
                members: [...formData.members, user]
            });
        }
        setSearchQuery("");
        setShowSearchResults(false);
    };

    const handleRemoveMember = (userId: number) => {
        setFormData({
            ...formData,
            members: formData.members.filter(member => member.id !== userId)
        });
    };

    const handleInputChange = (field: keyof TemplatePayload, value: any) => {
        setFormData({
            ...formData,
            [field]: value,
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            // Placeholder for API call
            await onSubmit(formData);
            // On success, navigate back or show a success message
            onBack();
        } catch (error) {
            console.error("Failed to save template:", error);
            // Set an error state to display a message to the user
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!isEditMode || !onDelete) return;

        // In a real application, you would use a custom modal instead of window.confirm
        if (window.confirm("Are you sure you want to delete this template? This action cannot be undone.")) {
            try {
                // Placeholder for API call
                await onDelete(formData.id as number);
                // On success, navigate back
                onBack();
            } catch (error) {
                console.error("Failed to delete template:", error);
            }
        }
    };

    const isFormEnabled = formData.title.trim() !== "";

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <div className="grid md:grid-cols-2 gap-6">
                {/* Form Sections */}
                <div className="flex flex-col gap-6">
                    {/* Template Details */}
                    <Card>
                        <CardHeader>
                            <CardTitle>{isEditMode ? "Edit Template" : "Create New Template"}</CardTitle>
                            <CardDescription>Main information about the template.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="title">Template Title<span className="text-red-500">*</span></Label>
                                <Input
                                    id="title"
                                    placeholder="Enter template title..."
                                    value={formData.title}
                                    onChange={(e) => handleInputChange("title", e.target.value)}
                                    required
                                />
                                {errors.title && <p className="text-sm text-red-500">{errors.title}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description">Description</Label>
                                <Textarea
                                    id="description"
                                    placeholder="Provide a detailed description for this template..."
                                    value={formData.description}
                                    onChange={(e) => handleInputChange("description", e.target.value)}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Template Attachments */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Attachments</CardTitle>
                            <CardDescription>Files to be included in the template.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="relative">
                                <Button variant="outline" className="w-full justify-start text-muted-foreground">
                                    <Paperclip className="h-4 w-4 mr-2" />
                                    <span>Attach files...</span>
                                </Button>
                                {/* This is a placeholder for file upload functionality */}
                                <input type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" multiple />
                            </div>
                            {formData.attachments.length > 0 && (
                                <div className="mt-4 space-y-2">
                                    {formData.attachments.map((attachment) => (
                                        <div key={attachment.id} className="flex items-center justify-between p-2 rounded-md bg-gray-100 dark:bg-gray-800">
                                            <span className="text-sm">{attachment.filename}</span>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-gray-500 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700"
                                                onClick={() => handleInputChange("attachments", formData.attachments.filter(a => a.id !== attachment.id))}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Visibility and Members Section */}
                <div className="flex flex-col gap-6">
                    {/* Visibility */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Visibility</CardTitle>
                            <CardDescription>Who can access and use this template?</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="is_public"
                                    checked={formData.isPublic}
                                    onCheckedChange={(checked) => handleInputChange("isPublic", checked as boolean)}
                                />
                                <Label htmlFor="is_public">Make this template public</Label>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="team">Share with Team</Label>
                                <Select
                                    value={formData.teamId?.toString() || ""}
                                    onValueChange={(value) => handleInputChange("teamId", parseInt(value, 10))}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a team..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {teams.map((team) => (
                                            <SelectItem key={team.id} value={team.id.toString()}>{team.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Assigned Members */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Assigned Members</CardTitle>
                            <CardDescription>Members who will be automatically assigned to new tasks created from this template.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="relative">
                                <Label className="sr-only" htmlFor="member-search">Search Members</Label>
                                <div className="relative">
                                    <Input
                                        id="member-search"
                                        placeholder="Search and add members..."
                                        value={searchQuery}
                                        onChange={(e) => {
                                            setSearchQuery(e.target.value);
                                            setShowSearchResults(true);
                                        }}
                                        onFocus={() => setShowSearchResults(true)}
                                        onBlur={() => setTimeout(() => setShowSearchResults(false), 200)}
                                        className="pr-10"
                                    />
                                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                </div>
                                {showSearchResults && searchQuery.length > 0 && filteredUsers.length > 0 && (
                                    <div className="absolute z-10 w-full mt-1 bg-background border rounded-md shadow-lg max-h-48 overflow-auto">
                                        {filteredUsers.map((user) => (
                                            <div
                                                key={user.id}
                                                className="flex items-center p-2 cursor-pointer hover:bg-muted"
                                                onMouseDown={() => handleMemberSelect(user.id)}
                                            >
                                                <Plus className="h-4 w-4 mr-2 text-muted-foreground" />
                                                <span>{user.name}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="mt-4 space-y-2">
                                {formData.members.map((member) => (
                                    <Badge key={member.id} className="flex justify-between items-center rounded-full px-3 py-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
                                        <span>{member.name}</span>
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveMember(member.id)}
                                            className="ml-2 p-1 hover:bg-destructive hover:text-white rounded-full transition-colors"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </Badge>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Form Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t">
                {isEditMode && (
                    <Button type="button" variant="ghost" onClick={handleDelete} className="text-red-500 hover:text-red-700 hover:bg-red-100">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Template
                    </Button>
                )}
                <Button type="button" variant="outline" onClick={onBack} className="px-6 bg-transparent">
                    Cancel
                </Button>
                <Button type="submit" disabled={!isFormEnabled || isSaving} className="px-6">
                    <Save className="h-4 w-4 mr-2" />
                    {isSaving ? "Saving..." : (isEditMode ? "Save Changes" : "Create Template")}
                </Button>
            </div>
        </form>
    )
}
