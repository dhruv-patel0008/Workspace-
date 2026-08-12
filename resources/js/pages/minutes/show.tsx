import React from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import Heading from '@/components/heading';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Calendar, Clock, Timer, User, FileText, Building } from 'lucide-react';
import { format } from 'date-fns';
import { router } from "@inertiajs/react"
import { formatDuration } from '@/lib/meeting-duration';

/* ---------- types ---------- */
interface Client {
    id: number;
    name: string;
}

interface Creator {
    id: number;
    name: string;
}

interface Minutes {
    id: number;
    meeting_date: string;
    meeting_time: string; // This is time format like "09:00:00" or "14:30:00"
    meeting_end_date: string | null;
    meeting_end_time: string | null;
    client: Client;
    created_by: Creator;
    raw_minutes: string;
    professional_mom: string;
    notes: string | null;
    created_at: string;
    updated_at: string;
}

interface Props {
    minutes: Minutes;
}

export default function MinutesShow({ minutes }: Props) {
    /* -------------- format time for display -------------- */
    const formatTimeForDisplay = (timeString: string) => {
        // timeString is like "09:00:00" or "14:30:00"
        const [hours, minutes] = timeString.split(':');
        const hoursNum = parseInt(hours, 10);

        // Convert to 12-hour format
        const hour12 = hoursNum % 12 || 12; // Convert 0 to 12, 13 to 1, etc.
        const ampm = hoursNum >= 12 ? 'PM' : 'AM';

        return `${hour12}:${minutes} ${ampm}`;
    };

    const displayTime = formatTimeForDisplay(minutes.meeting_time);
    const displayEndTime = minutes.meeting_end_time ? formatTimeForDisplay(minutes.meeting_end_time) : null;
    const displayTimeRange = displayEndTime ? `${displayTime} – ${displayEndTime}` : displayTime;

    const duration = formatDuration(
        minutes.meeting_date,
        minutes.meeting_time,
        minutes.meeting_end_date ?? undefined,
        minutes.meeting_end_time ?? undefined,
    );

    return (
        <AppLayout breadcrumbs={[
            { title: 'Dashboard', href: '/' },
            { title: 'Meeting Minutes', href: '/minutes' },
            { title: 'Details', href: route('minutes.show', minutes.id) },
        ]}>
            <Head title={`Minutes · ${minutes.client.name}`} />

            <div className="container mx-auto px-4 py-6 space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <Heading
                        title="Meeting Minutes"
                        description={`Client: ${minutes.client.name} · Date: ${format(new Date(minutes.meeting_date), 'PPP')}`}
                    />
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => router.visit(route('minutes.index'))}>
                            Back
                        </Button>
                        <Button onClick={() => router.visit(route('minutes.edit', minutes.id))}>
                            Edit
                        </Button>
                    </div>
                </div>

                {/* Meeting Details Card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Meeting Details</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="flex items-center gap-2">
                            <Building className="h-4 w-4 text-muted-foreground" />
                            <div>
                                <p className="text-sm text-muted-foreground">Client</p>
                                <p className="font-medium">{minutes.client.name}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <div>
                                <p className="text-sm text-muted-foreground">Meeting Date</p>
                                <p className="font-medium">{format(new Date(minutes.meeting_date), 'PPP')}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <div>
                                <p className="text-sm text-muted-foreground">Time</p>
                                <p className="font-medium">{displayTimeRange}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Timer className="h-4 w-4 text-muted-foreground" />
                            <div>
                                <p className="text-sm text-muted-foreground">Duration</p>
                                <p className="font-medium">{duration ?? '—'}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <div>
                                <p className="text-sm text-muted-foreground">Created by</p>
                                <p className="font-medium">{minutes.creator.name}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Raw Minutes */}
                <Card>
                    <CardHeader>
                        <CardTitle>Raw Minutes</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="whitespace-pre-wrap text-sm text-muted-foreground">{minutes.raw_minutes}</div>
                    </CardContent>
                </Card>

                {/* Professional Minutes */}
                <Card>
                    <CardHeader>
                        <CardTitle>Professional Minutes</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div
                            className="prose prose-sm max-w-none text-sm"
                            dangerouslySetInnerHTML={{ __html: minutes.professional_mom }}
                        />
                    </CardContent>
                </Card>

                {/* Additional Notes */}
                {minutes.notes && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Additional Notes</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="whitespace-pre-wrap text-sm text-muted-foreground">{minutes.notes}</div>
                        </CardContent>
                    </Card>
                )}

                {/* Footer Meta */}
                <Card>
                    <CardContent className="flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-2 py-4">
                        <span>Created: {format(new Date(minutes.created_at), 'PPP p')}</span>
                        <span>Last updated: {format(new Date(minutes.updated_at), 'PPP p')}</span>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
