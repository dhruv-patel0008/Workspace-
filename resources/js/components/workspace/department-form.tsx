import { DepartmentPayload } from "@/types/workspace";
import { useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";
import { router } from "@inertiajs/react";
import { showFormErrors } from "@/lib/utils";

interface DepartmentFormProps {
    formData: DepartmentPayload,
    setFormData: (department: DepartmentPayload) => void
    isDialogOpen: boolean,
    setIsDialogOpen: (open: boolean) => void
}

export function DepartmentForm({ formData, setFormData, isDialogOpen, setIsDialogOpen }: DepartmentFormProps) {

    const [errors, setErrors] = useState<Record<string, string>>({})
    const operationTypeCreate = formData.id > 0 ? false : true;

    const validateForm = () => {
        const newErrors: Record<string, string> = {}

        if (!formData.name.trim()) newErrors.name = "Required"

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!validateForm()) return
        const submitPath = operationTypeCreate ? route('departments.store') : route('departments.update', formData.id);

        // submit code
        if (formData.payload_status === "submitting") return;
        setFormData({ ...formData, payload_status: "submitting" });
        router.post(submitPath, formData, {
            onSuccess: () => {
                console.log("Record created!");
                setFormData({ ...formData, payload_status: "success" });
                setIsDialogOpen(false);
            },
            onError: (errors) => {
                showFormErrors(errors);
                setFormData({ ...formData, payload_status: "error" });
            },
        });
    }

    return (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent className="sm:max-w-md" aria-describedby="">
                <DialogHeader>
                    <DialogTitle>{operationTypeCreate ? 'Create New' : 'Update'} Department</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">Department Name *</Label>
                        <Input
                            id="name"
                            placeholder="e.g., Human Resources"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                        {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            value={formData.description ?? ''}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            rows={3}
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit}>Save changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}