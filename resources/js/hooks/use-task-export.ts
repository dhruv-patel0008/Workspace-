import { useState } from 'react';
import { toast } from 'sonner';
import { Task } from "@/types/task";
import { exportToExcel, exportToCSV, exportToPDF } from '@/lib/export-utils';
import { TransformedData, ExportColumn } from "@/lib/report-mappers";

interface UseTaskExportProps {
    routeUrl: string;
    routeParams: Record<string, any>;
    columns: ExportColumn[];
    filename?: string;
    // Pass the specific mapper function here
    mapper: (tasks: Task[], columns: ExportColumn[]) => TransformedData;
}

export const useTaskExport = () => {
    const [isExporting, setIsExporting] = useState(false);

    const handleExport = async (
        format: 'excel' | 'csv' | 'pdf',
        { routeUrl, routeParams, columns, mapper, filename = 'report' }: UseTaskExportProps
    ) => {
        if (isExporting) return;
        setIsExporting(true);

        try {
            // 1. Fetch Data
            const u = new URL(routeUrl, window.location.origin);
            Object.entries(routeParams).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== "all") {
                    u.searchParams.set(key, val.toString());
                }
            });
            u.searchParams.set("per_page", "100000");

            const res = await fetch(u);
            const response = await res.json();
            const allTasks: Task[] = response.data || [];

            if (!allTasks.length) {
                toast.warning("No data found for export.");
                return;
            }

            // 2. Transform Data using the passed mapper
            const { headers, flatData, groupedData } = mapper(allTasks, columns);

            // 3. Generate File
            switch (format) {
                case 'excel': exportToExcel(flatData, headers, filename); break;
                case 'csv': exportToCSV(flatData, headers, filename); break;
                case 'pdf': await exportToPDF(groupedData, headers, filename); break;
            }

        } catch (error) {
            console.error('Export error:', error);
            toast.error('Export failed. Please try again.');
        } finally {
            setIsExporting(false);
        }
    };

    return { isExporting, handleExport };
};
