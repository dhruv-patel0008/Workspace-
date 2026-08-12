import React from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import MinutesIndexTable from '@/components/workspace/minutes-index-table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { Link } from "@inertiajs/react"
import { can } from '@/hooks/use-auth';

interface Client {
    id: number;
    name: string;
}

interface Creator {
    id: number;
    name: string;
}

interface Props {
    clients: Client[];
    creators: Creator[];
}

export default function MinutesIndex({ clients, creators }: Props) {
    const breadcrumbs = [
        { title: 'Meeting Minutes', href: '/minutes' },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Meeting Minutes" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                {/* Header */}
                <div className="flex justify-between">
                    <Heading
                        title="Meeting Minutes"
                        description="Browse, filter, and manage all generated meeting minutes"
                    />
                    {can('minutes.create') && (
                        <Button asChild>
                            <Link href={route('minutes.create')}>
                                <Plus className="h-4 w-4 mr-2" />
                                Create New Minute
                            </Link>
                        </Button>
                    )}

                </div>

                {/* Table */}
                <MinutesIndexTable clients={clients} creators={creators} />
            </div>
        </AppLayout>
    );
}
