// MoMGenerator.tsx
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    Loader2,
    Copy,
    Sparkles,
} from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import Heading from '@/components/heading';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { TipTapEditor } from '@/components/ui/tiptap-editor';
import { ShineBorder } from '@/components/shine-border';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { formatDuration } from '@/lib/meeting-duration';

/* ---------- TYPES ---------- */
interface Client {
    id: number;
    name: string;
}
interface Props {
    clients: Client[];
}

export default function MoMGenerator({ clients }: Props) {
    /* ---------- form state ---------- */
    const [clientId, setClientId] = useState<string>('');
    const [selectedDate, setSelectedDate] = useState<Date | undefined>();
    const [hour12, setHour12] = useState('09');
    const [minute, setMinute] = useState('00');
    const [ampm, setAmpm] = useState<'AM' | 'PM'>('AM');

    const [selectedEndDate, setSelectedEndDate] = useState<Date | undefined>();
    const [endHour12, setEndHour12] = useState('10');
    const [endMinute, setEndMinute] = useState('00');
    const [endAmpm, setEndAmpm] = useState<'AM' | 'PM'>('AM');

    const selectedTime = useMemo(() => {
        const h = parseInt(hour12, 10);
        const h24 = ampm === 'PM' && h !== 12 ? h + 12 : ampm === 'AM' && h === 12 ? 0 : h;
        return `${String(h24).padStart(2, '0')}:${minute}`;
    }, [hour12, minute, ampm]);

    const selectedEndTime = useMemo(() => {
        const h = parseInt(endHour12, 10);
        const h24 = endAmpm === 'PM' && h !== 12 ? h + 12 : endAmpm === 'AM' && h === 12 ? 0 : h;
        return `${String(h24).padStart(2, '0')}:${endMinute}`;
    }, [endHour12, endMinute, endAmpm]);

    const meetingDuration = useMemo(
        () => formatDuration(selectedDate, selectedTime, selectedEndDate, selectedEndTime),
        [selectedDate, selectedTime, selectedEndDate, selectedEndTime]
    );

    // 👇 Memoized client name and formatted date for context
    const selectedClientName = useMemo(() => {
        const client = clients.find(c => String(c.id) === clientId);
        return client ? client.name : null;
    }, [clientId, clients]);

    const formattedMeetingDate = selectedDate ? format(selectedDate, 'PPP') : null;
    // 👆 END ADDED

    const [rawMinutes, setRawMinutes] = useState('');
    const [professionalMinutes, setProfessionalMinutes] =
        useState('<p>Professional minutes will appear here after generation.</p>');
    const [editorValue, setEditorValue] = useState(professionalMinutes);

    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    /* keep editor in sync */
    useEffect(() => {
        setEditorValue(professionalMinutes);
    }, [professionalMinutes]);

    /* ---------- AI generate ---------- */

    const generateMinutes = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault();
            const text = rawMinutes.trim();

            if (text.length < 20) {
                setError('Please enter at least 20 characters.');
                return;
            }
            if (!clientId || !selectedDate) {
                setError('Please select both a client and a meeting date/time.');
                return;
            }

            // Include client and date/time in the payload for AI context
            const payload = {
                raw_minutes: text,
                client_id: clientId,
                client_name: selectedClientName,
                meeting_date: formattedMeetingDate,
                meeting_time: selectedTime,
            };

            setError(null);
            setIsLoading(true);
            setProfessionalMinutes('<p>Awaiting response…</p>');

            try {
                const csrfMeta = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]');
                const csrfToken = csrfMeta?.content ?? 'dummy-token';
                const res = await fetch('/minutes/generate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrfToken },
                    body: JSON.stringify(payload),
                });
                const data = await res.json();
                if (res.ok && data.success) {
                    let aiResponse = data.professional_minutes || '';

                    // 1. Define Header Content (Required Metadata)
                    const headerContent = `
                    <h3>Meeting Minutes for ${selectedClientName || 'Selected Client'}</h3>
                    <p><strong>Date:</strong> ${formattedMeetingDate || 'N/A'} | <strong>Time:</strong> ${hour12}:${minute} ${ampm}</p>
                `;

                    // 2. Aggressive Cleaning of AI Body: Remove unwanted lists and headers
                    if (typeof aiResponse === 'string') {
                        aiResponse = aiResponse.replace(/^#\s(Attendees|Discussion|Action Items|Summary)\s*$/gim, '');
                        aiResponse = aiResponse.replace(/^(\s*[\*\-]\s*.*|[\w\s]+\s*\([\w\s]+\)\s*|[\w\s]+\s*–\s*.*)$/gim, '');

                        aiResponse = aiResponse.replace(/(\n\s*){2,}/g, '\n\n').trim();

                        if (!aiResponse.trim().startsWith('<')) {
                            aiResponse = aiResponse.replace(/\n\s*\n/g, '</p><p>');
                            aiResponse = aiResponse.replace(/\n/g, '<br>');
                            aiResponse = `<p>${aiResponse}</p>`;
                        }
                    }

                    // 3. Prepend the header to the AI response
                    const finalContent = headerContent + aiResponse;

                    setProfessionalMinutes(finalContent);

                } else {
                    const msg = data.message || 'Unknown error';
                    setError(`Generation failed: ${msg}`);
                    setProfessionalMinutes(`<p>Error: ${msg}</p>`);
                }
            } catch {
                setError('Network error');
                setProfessionalMinutes('<p>Network error</p>');
            } finally {
                setIsLoading(false);
            }
        },
        [rawMinutes, clientId, selectedDate, selectedClientName, formattedMeetingDate, selectedTime, hour12, minute, ampm]
    );


    /* ---------- editor actions ---------- */
    const handleCopy = async () => {
        await navigator.clipboard.writeText(editorValue);
        toast.success('Copied to clipboard');
    };

    /* ---------- store ---------- */
    const storeMinutes = () => {
        if (!clientId) return toast.error('Please select a client');
        if (!selectedDate) return toast.error('Please pick a meeting date');
        if (!selectedEndDate) return toast.error('Please pick a meeting end date');
        if (!meetingDuration) return toast.error('Meeting end must be after the start time');

        const payload = {
            client_id: clientId,
            meeting_date: format(selectedDate, 'yyyy-MM-dd'),
            meeting_time: selectedTime,
            meeting_end_date: format(selectedEndDate, 'yyyy-MM-dd'),
            meeting_end_time: selectedEndTime,
            notes: '',
            raw_minutes: rawMinutes,
            professional_mom: editorValue,
        };

        const csrf =
            document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';

        const request = fetch('/minutes/store', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrf,
            },
            body: JSON.stringify(payload),
        }).then(async (res) => {
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Server error');
            return data;
        });

        // show toast while request runs
        toast.promise(request, {
            loading: 'Saving…',
            success: 'Minutes stored!',
            error: (e) => e.message,
        });

        request.then(() => {
            window.location.href = '/minutes';
        });
    };

    return (
        <AppLayout breadcrumbs={[
            { title: 'Meeting Minutes', href: '/minutes' },
            { title: 'Create', href: '/minutes/create' },
        ]}>
            <Head title="Create Meeting Minutes" />

            <div className="container mx-auto px-4 py-6 space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <Heading
                        title="Create Meeting Minutes"
                        description="Generate professional meeting minutes from raw notes using AI"
                    />
                </div>

                {/* Main Content Grid */}
                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Left Column - Input & Output */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Raw Minutes Input */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Meeting Details</CardTitle>
                                <CardDescription>Select client and meeting date/time</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">

                                <div className='grid grid-cols-1 md:grid-cols-2 gap-4 mb-4'>
                                    <div className="space-y-2">
                                        <Label htmlFor="client-select">Client *</Label>
                                        <Select value={clientId} onValueChange={setClientId}>
                                            <SelectTrigger id="client-select">
                                                <SelectValue placeholder="Select client..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {clients.map((c) => (
                                                    <SelectItem key={c.id} value={String(c.id)}>
                                                        {c.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <DateTimePicker
                                        label="Meeting Start Date & Time *"
                                        date={selectedDate}
                                        onDateChange={setSelectedDate}
                                        hour12={hour12}
                                        onHour12Change={setHour12}
                                        minute={minute}
                                        onMinuteChange={setMinute}
                                        ampm={ampm}
                                        onAmpmChange={setAmpm}
                                    />
                                    <DateTimePicker
                                        label="Meeting End Date & Time *"
                                        date={selectedEndDate}
                                        onDateChange={setSelectedEndDate}
                                        hour12={endHour12}
                                        onHour12Change={setEndHour12}
                                        minute={endMinute}
                                        onMinuteChange={setEndMinute}
                                        ampm={endAmpm}
                                        onAmpmChange={setEndAmpm}
                                    />
                                    <div className="flex items-end">
                                        <p className="text-sm text-muted-foreground">
                                            {meetingDuration
                                                ? `Duration: ${meetingDuration}`
                                                : selectedDate && selectedEndDate
                                                    ? 'End must be after start time'
                                                    : ''}
                                        </p>
                                    </div>
                                </div>

                                <form onSubmit={generateMinutes} className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="raw-minutes">Meeting Summary</Label>
                                        <Textarea
                                            id="raw-minutes"
                                            rows={10}
                                            value={rawMinutes}
                                            onChange={(e) => setRawMinutes(e.target.value)}
                                            placeholder="Jane to review by EOD. Decision: approve new design."
                                            disabled={isLoading}
                                            className="resize-none"
                                        />
                                    </div>
                                    {error && (
                                        <Alert variant="destructive">
                                            <AlertTitle>Error</AlertTitle>
                                            <AlertDescription>{error}</AlertDescription>
                                        </Alert>
                                    )}
                                    <Button
                                        type="submit"
                                        variant="outline" className="relative overflow-hidden rounded-lg px-6 py-3 bg-transparent"
                                        disabled={isLoading || rawMinutes.trim().length < 20 || !clientId || !selectedDate}
                                    >
                                        <ShineBorder shineColor={["#A07CFE", "#FE8FB5", "#FFBE7B"]} duration={100} borderWidth={2} />
                                        {isLoading ? (
                                            <>
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                Generating...
                                            </>
                                        ) : (
                                            'Rewire with AI'
                                        )}
                                    </Button>
                                </form>
                                <div className="flex items-center justify-between">
                                    <Label>Generated Content</Label>
                                    <Button variant="outline" size="sm" onClick={handleCopy} className="gap-2">
                                        <Copy className="h-4 w-4" /> Copy to Clipboard
                                    </Button>
                                </div>
                                <TipTapEditor
                                    value={editorValue}
                                    onChange={(md) => setEditorValue(md)}
                                    className="min-h-[300px]"
                                />
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right Column - Meeting Details */}
                    <div className="space-y-6">
                        <Card hidden={true}>
                            <CardContent className="space-y-4">
                                {/* Additional Notes */}
                                <div className="space-y-2">
                                    <Label htmlFor="additional-notes">Additional Notes</Label>
                                    <Textarea
                                        id="additional-notes"
                                        rows={4}
                                        placeholder="Any additional comments, agenda items, or reminders..."
                                        className="resize-none"
                                    />
                                </div>
                            </CardContent>
                        </Card>


                    </div>
                </div>

                <div className="flex justify-end gap-4 pt-6">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => router.visit(route('minutes.index'))}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={storeMinutes}
                        disabled={isLoading || !clientId || !selectedDate || !selectedEndDate || !meetingDuration || !editorValue.trim()}
                    >
                        Save Minutes
                    </Button>
                </div>
            </div>
        </AppLayout>
    );
}
