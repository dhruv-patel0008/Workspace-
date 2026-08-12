import AppLayoutTemplate from '@/layouts/app/app-sidebar-layout';
import { SharedData, type BreadcrumbItem } from '@/types';
import { usePage } from '@inertiajs/react';
import { useEffect, type ReactNode } from 'react';
import { toast, Toaster } from 'sonner';

interface AppLayoutProps {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
}

export default function ({ children, breadcrumbs, ...props }: AppLayoutProps) {
    const { flash } = usePage<SharedData>().props
    useEffect(() => {
        if (flash?.success) {
            setTimeout(() => {
                toast.success(flash.success);
            }, 500)
        }
        if (flash?.error) {
            setTimeout(() => {
                toast.error(flash.error);
            }, 500)
        }
    }, [flash]);

    return (
        <AppLayoutTemplate breadcrumbs={breadcrumbs} {...props}>
            {children}

            <Toaster position="top-center" richColors />
        </AppLayoutTemplate>
    );
}