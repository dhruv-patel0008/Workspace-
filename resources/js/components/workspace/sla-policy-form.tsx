import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

interface SlaPolicyFormData {
    id?: number;
    name: string;
    working_minutes: number;
    payload_status?: "idle" | "submitting" | "error";
}

interface Props {
    formData: SlaPolicyFormData;
    setFormData: (data: SlaPolicyFormData) => void;
    onSubmit: (e: React.FormEvent) => void;
    onBack: () => void;
    isEditing: boolean;
}

export default function SlaPolicyForm({ formData, setFormData, onSubmit, onBack, isEditing }: Props) {
    const [hours, setHours] = useState<number | ''>(
        formData.working_minutes ? Math.floor(formData.working_minutes / 60) : ''
    );

    // Update form data when hours change
    useEffect(() => {
        const minutes = (typeof hours === 'number' ? hours : 0) * 60;
        setFormData({
            ...formData,
            working_minutes: minutes
        });
    }, [hours]);

    // Update local hours when formData.working_minutes changes
    useEffect(() => {
        setHours(formData.working_minutes ? Math.floor(formData.working_minutes / 60) : '');
    }, [formData.working_minutes]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit(e);
    };

    const handleNameChange = (value: string) => {
        setFormData({
            ...formData,
            name: value
        });
    };

    const isProcessing = formData.payload_status === "submitting";

    return (
        <form onSubmit={handleSubmit} className="grid gap-4 py-4 max-w-lg">
            <div className="grid gap-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                    id="title"
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    required
                    autoFocus
                    disabled={isProcessing}
                />
            </div>

            <div className="grid gap-2">
                <Label htmlFor="hours">Working hours *</Label>
                <Input
                    id="hours"
                    type="number"
                    min="0"
                    step="1"
                    value={hours}
                    onChange={(e) => setHours(e.target.value === '' ? '' : Number(e.target.value))}
                    required
                    disabled={isProcessing}
                />
                <p className="text-sm text-muted-foreground">
                    {hours ? `Equivalent to ${(typeof hours === 'number' ? hours : 0) * 60} minutes` : 'Enter working hours'}
                </p>
            </div>

            <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={onBack} disabled={isProcessing}>
                    Cancel
                </Button>
                <Button type="submit" disabled={isProcessing}>
                    {isProcessing ? 'Saving...' : (isEditing ? 'Update Policy' : 'Create Policy')}
                </Button>
            </div>
        </form>
    );
}
