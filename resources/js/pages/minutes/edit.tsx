import React, { useState, useMemo } from 'react';
import { Head, router } from '@inertiajs/react';
import { parseISO } from 'date-fns';
import { format } from 'date-fns';
import AppLayout from '@/layouts/app-layout';
import Heading from '@/components/heading';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { TipTapEditor } from '@/components/ui/tiptap-editor';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Copy, Loader2 } from 'lucide-react';
import { showFormErrors } from '@/lib/utils';
import { ShineBorder } from '@/components/shine-border';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { formatDuration } from '@/lib/meeting-duration';

/* -------------- types -------------- */
interface Client { id: number; name: string }
interface Minutes {
    id: number;
    client_id: number;
    meeting_date: string;
    meeting_time: string;
    meeting_end_date: string;
    meeting_end_time: string;
    raw_minutes: string;
    professional_mom: string;
    notes: string;
}
interface Props { clients: Client[]; minutes: Minutes }

/* -------------- HELPER: Convert DB Markdown to HTML -------------- */
const convertMarkdownToHtml = (content: string) => {
    if (!content) return '';

    if (/^\s*<(p|h[1-6]|div|ul|ol)/i.test(content)) {
        return content;
    }

    let html = content;

    // 1. Convert Headers (### -> h3)
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    const sections = html.split(/\n{2,}/);

    html = sections.map(section => {
        const trimmed = section.trim();
        if (!trimmed) return '';

        if (trimmed.startsWith('<h') && trimmed.endsWith('>')) {
            return trimmed;
        }
        return `<p>${trimmed.replace(/\n/g, '<br>')}</p>`;
    }).join('');

    return html;
};

export default function MinutesEdit({ clients, minutes }: Props) {
    /* -------------- parse time from ISO datetime format -------------- */
    const parseTimeFromISOString = (isoString: string): { hour12: string; minute: string; ampm: 'AM' | 'PM' } => {
        if (!isoString) return { hour12: '09', minute: '00', ampm: 'AM' };

        const timePart = isoString.split('T')[1];
        if (!timePart) return { hour12: '09', minute: '00', ampm: 'AM' };

        const [hours, minutes] = timePart.split(':');
        const hoursNum = parseInt(hours, 10);

        const hour12 = hoursNum % 12 || 12;
        const ampm = hoursNum < 12 ? 'AM' : 'PM';

        return {
            hour12: String(hour12).padStart(2, '0'),
            minute: minutes.padStart(2, '0'),
            ampm: ampm as 'AM' | 'PM'
        };
    };

    const initialTime = parseTimeFromISOString(minutes.meeting_time);
    const initialEndTime = parseTimeFromISOString(minutes.meeting_end_time);

    /* -------------- form state -------------- */
    const [clientId, setClientId] = useState(String(minutes.client_id));
    const [meetDate, setMeetDate] = useState<Date | undefined>(parseISO(minutes.meeting_date));
    const [hour12, setHour12] = useState(initialTime.hour12);
    const [minute, setMinute] = useState(initialTime.minute);
    const [ampm, setAmpm] = useState<'AM' | 'PM'>(initialTime.ampm);

    const [meetEndDate, setMeetEndDate] = useState<Date | undefined>(
        minutes.meeting_end_date ? parseISO(minutes.meeting_end_date) : undefined
    );
    const [endHour12, setEndHour12] = useState(initialEndTime.hour12);
    const [endMinute, setEndMinute] = useState(initialEndTime.minute);
    const [endAmpm, setEndAmpm] = useState<'AM' | 'PM'>(initialEndTime.ampm);

    const [rawMinutes, setRawMinutes] = useState(minutes.raw_minutes);
    const [professionalMinutes, setProfessionalMinutes] = useState(() =>
        convertMarkdownToHtml(minutes.professional_mom)
    );

    const [notes, setNotes] = useState(minutes.notes);
    const [isLoading, setIsLoading] = useState(false);
    const [regenerating, setRegenerating] = useState(false);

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
        () => formatDuration(meetDate, selectedTime, meetEndDate, selectedEndTime),
        [meetDate, selectedTime, meetEndDate, selectedEndTime]
    );

    const displayTime = useMemo(() => {
        return `${hour12}:${minute} ${ampm}`;
    }, [hour12, minute, ampm]);

    /* ---------- editor actions ---------- */
    const handleCopy = async () => {
        await navigator.clipboard.writeText(professionalMinutes);
        toast.success('Copied to clipboard');
    };

    /* -------------- regenerate -------------- */
    const handleRegenerate = async () => {
        const text = rawMinutes.trim();
        if (text.length < 20) return toast.error('At least 20 characters required to regenerate.');

        const selectedClientName = clients.find(c => String(c.id) === clientId)?.name;
        const formattedMeetingDate = meetDate ? format(meetDate, 'PPP') : null;

        setRegenerating(true);

        const payload = {
            raw_minutes: text,
            client_id: clientId,
            client_name: selectedClientName,
            meeting_date: formattedMeetingDate,
            meeting_time: selectedTime,
        };

        try {
            const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
            const res = await fetch('/minutes/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf },
                body: JSON.stringify(payload),
            });
            const data = await res.json();

            if (res.ok && data.success) {
                let aiResponse = data.professional_minutes || '';

                const headerContent = `
                    <h3>Meeting Minutes for ${selectedClientName || 'Selected Client'}</h3>
                    <p><strong>Date:</strong> ${formattedMeetingDate || 'N/A'} | <strong>Time:</strong> ${displayTime}</p>
                    <p>&nbsp;</p>
                `;

                if (typeof aiResponse === 'string') {
                    aiResponse = aiResponse.replace(/^#+\s*Meeting\s*Minutes.*$/gim, '');
                    aiResponse = aiResponse.replace(/^#+\s*Summary.*$/gim, '');

                    aiResponse = aiResponse.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

                    const sections = aiResponse.split(/\n{2,}/);
                    aiResponse = sections.map(s => {
                        const trimmed = s.trim();
                        if (!trimmed) return '';
                        return `<p>${trimmed.replace(/\n/g, '<br>')}</p>`;
                    }).join('');
                }

                setProfessionalMinutes(headerContent + aiResponse);
                toast.success('Minutes regenerated.');
            } else {
                toast.error(data.message || 'Regeneration failed.');
            }
        } catch {
            toast.error('Network error.');
        } finally {
            setRegenerating(false);
        }
    };

    /* -------------- submit -------------- */
    const handleSubmit = (e?: React.FormEvent) => {
        if (e) e.preventDefault();

        if (!clientId || !meetDate || !meetEndDate || !professionalMinutes.trim()) {
            toast.error('Please complete all required fields.');
            return;
        }
        if (!meetingDuration) {
            toast.error('Meeting end must be after the start time.');
            return;
        }
        setIsLoading(true);
        const payload = {
            client_id: clientId,
            meeting_date: format(meetDate, 'yyyy-MM-dd'),
            meeting_time: selectedTime,
            meeting_end_date: format(meetEndDate, 'yyyy-MM-dd'),
            meeting_end_time: selectedEndTime,
            notes,
            raw_minutes: rawMinutes,
            professional_mom: professionalMinutes,
        };
        router.put(route('minutes.update', minutes.id), payload, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Minutes updated.');
                router.visit(route('minutes.index'), { preserveState: true });
            },
            onError: showFormErrors,
            onFinish: () => setIsLoading(false),
        });
    };

    return (
        <AppLayout breadcrumbs={[
            { title: 'Meeting Minutes', href: '/minutes' },
            { title: 'Edit', href: route('minutes.edit', minutes.id) },
        ]}>
            <Head title="Edit Meeting Minutes" />

            <div className="container mx-auto px-4 py-6 space-y-6">
                <div className="flex items-center justify-between">
                    <Heading
                        title="Edit Meeting Minutes"
                        description="Update client, date/time, notes and the polished document"
                    />
                </div>

                <form onSubmit={handleSubmit} className="space-y-6" id="edit-minutes-form">
                    <div className="grid gap-6 lg:grid-cols-3">
                        <div className="lg:col-span-2 space-y-6">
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
                                            date={meetDate}
                                            onDateChange={setMeetDate}
                                            hour12={hour12}
                                            onHour12Change={setHour12}
                                            minute={minute}
                                            onMinuteChange={setMinute}
                                            ampm={ampm}
                                            onAmpmChange={setAmpm}
                                        />
                                        <DateTimePicker
                                            label="Meeting End Date & Time *"
                                            date={meetEndDate}
                                            onDateChange={setMeetEndDate}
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
                                                    : meetDate && meetEndDate
                                                        ? 'End must be after start time'
                                                        : ''}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="raw-minutes">Meeting Summary</Label>
                                        <Textarea
                                            id="raw-minutes"
                                            rows={10}
                                            value={rawMinutes}
                                            onChange={(e) => setRawMinutes(e.target.value)}
                                            placeholder="Jane to review by EOD. Decision: approve new design."
                                            className="resize-none"
                                        />
                                    </div>

                                    {rawMinutes.trim().length >= 20 && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={handleRegenerate}
                                            disabled={regenerating}
                                            className="relative overflow-hidden rounded-lg px-6 py-3 bg-transparent"
                                        >
                                            <ShineBorder shineColor={["#A07CFE", "#FE8FB5", "#FFBE7B"]} duration={100} borderWidth={2} />
                                            {regenerating ? (
                                                <>
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                    Generating...
                                                </>
                                            ) : (
                                                'Rewire with AI'
                                            )}
                                        </Button>
                                    )}
                                    <div className="flex items-center justify-between">
                                        <Label>Generated Content</Label>
                                        <Button type='button' variant="outline" size="sm" onClick={handleCopy} className="gap-2">
                                            <Copy className="h-4 w-4" /> Copy to Clipboard
                                        </Button>
                                    </div>

                                    <TipTapEditor
                                        value={professionalMinutes}
                                        onChange={(md) => setProfessionalMinutes(md)}
                                        className="min-h-[300px] prose prose-sm max-w-none dark:prose-invert prose-headings:font-bold prose-h3:text-lg prose-p:my-2"
                                    />
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </form>
                <div className="flex justify-end gap-4 pt-6">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => router.visit(route('minutes.index'))}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={() => handleSubmit()}
                        disabled={isLoading}
                    >
                        {isLoading ? 'Saving...' : 'Save Minutes'}
                    </Button>
                </div>
            </div>
        </AppLayout>
    );
}
