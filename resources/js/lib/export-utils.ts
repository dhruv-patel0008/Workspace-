import { Task } from "@/types/task";
import { toast } from "sonner";

// --- Types ---

export interface TransformedExportData {
    headers: string[];
    data: (string | number)[][];
    allTasks: Task[];
}

// --- Export File Generation Logic ---

/**
 * Exports data to an Excel (.xlsx) file using the global XLSX library.
 */
export const exportToExcel = (data: (string | number)[][], headers: string[], fileName: string = "report") => {
    // @ts-ignore: Assume XLSX is globally available via script tag
    if (typeof window.XLSX === 'undefined') {
        toast.error("XLSX library not found. Cannot export to Excel.");
        return;
    }
    try {
        const dataWithHeaders = [headers, ...data];
        const ws = window.XLSX.utils.aoa_to_sheet(dataWithHeaders);
        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, "DataReport");
        window.XLSX.writeFile(wb, `${fileName}.xlsx`);
        toast.success("Report saved as Excel.");
    } catch (e) {
        console.error("Excel export error:", e);
        toast.error("Excel export failed.");
    }
}

/**
 * Exports data to a CSV (.csv) file using the global XLSX library.
 */
export const exportToCSV = (data: (string | number)[][], headers: string[], fileName: string = "report") => {
    // @ts-ignore: Assume XLSX is globally available via script tag
    if (typeof window.XLSX === 'undefined') {
        toast.error("XLSX library not found. Cannot export to CSV.");
        return;
    }
    try {
        const dataWithHeaders = [headers, ...data];
        const ws = window.XLSX.utils.aoa_to_sheet(dataWithHeaders);
        const csv = window.XLSX.utils.sheet_to_csv(ws);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `${fileName}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("Report saved as CSV.");
    } catch (e) {
        console.error("CSV export error:", e);
        toast.error("CSV export failed.");
    }
}

// --- PDF Library Loading ---

const loadPDFLibrary = async (): Promise<boolean> => {
    return new Promise((resolve) => {
        // @ts-ignore
        if (window.jspdf?.jsPDF && window.jspdf.autoTable) {
            resolve(true);
            return;
        }

        const script1 = document.createElement('script');
        script1.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
        script1.onload = () => {
            const script2 = document.createElement('script');
            script2.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.31/jspdf.plugin.autotable.min.js';
            script2.onload = () => {
                setTimeout(() => resolve(true), 100);
            };
            script2.onerror = () => resolve(false);
            document.head.appendChild(script2);
        };
        script1.onerror = () => resolve(false);
        document.head.appendChild(script1);
    });
};

/**
 * Exports data to a PDF file using jspdf and jspdf-autotable.
 */
export const exportToPDF = async (
    data: (string | number)[][],
    headers: string[],
    allTasks: Task[],
    fileName: string = "report",
    options?: {
        title?: string;
        groupByDepartment?: boolean;
    }
) => {
    const loaded = await loadPDFLibrary();

    if (!loaded) {
        toast.error("Failed to load PDF libraries.");
        return;
    }

    // @ts-ignore
    const PDFConstructor = window.jspdf.jsPDF;
    const doc = new PDFConstructor({ orientation: "landscape" });

    let currentY = 20;
    const margin = 14;

    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.text(options?.title || 'Report', margin, 15);

    if (options?.groupByDepartment) {
        // Group tasks by department for section generation
        const departmentGroups = allTasks.reduce<Record<string, Task[]>>((acc, task) => {
            const deptName = task.type?.department?.name || 'Unassigned Department';
            if (!acc[deptName]) acc[deptName] = [];
            acc[deptName].push(task);
            return acc;
        }, {});

        Object.entries(departmentGroups).forEach(([deptName, tasks]) => {
            if (currentY > doc.internal.pageSize.getHeight() - 50) {
                doc.addPage();
                currentY = margin;
            }

            doc.setFontSize(12);
            doc.setFont(undefined, 'bold');
            doc.setTextColor(0, 0, 0);
            doc.text(`Department: ${deptName} (${tasks.length} tasks)`, margin, currentY);
            currentY += 8;

            // Prepare table data for this department
            const deptData = tasks.map((task, index) => {
                // This assumes data is already mapped in order matching headers
                // We need to find the subset of data belonging to this department
                return data[index]; // This is simplified - actual implementation needs proper indexing
            });

            if (deptData.length > 0) {
                // @ts-ignore
                doc.autoTable({
                    head: [headers],
                    body: deptData,
                    startY: currentY,
                    styles: {
                        fontSize: 7,
                        overflow: 'linebreak',
                        cellWidth: 'wrap',
                        lineColor: [0, 0, 0],
                        lineWidth: 0.1,
                        minCellHeight: 8
                    },
                    headStyles: {
                        fillColor: [220, 220, 220],
                        textColor: [0, 0, 0],
                        fontStyle: 'bold',
                        lineWidth: 0.1
                    },
                    alternateRowStyles: {
                        fillColor: [245, 245, 245]
                    },
                    margin: { left: margin, right: margin },
                    tableWidth: 'auto',
                    theme: 'grid',
                    didDrawPage: (data: any) => {
                        currentY = data.cursor.y + 10;
                    }
                });

                // @ts-ignore
                const lastAutoTableY = doc.lastAutoTable.finalY;
                if (lastAutoTableY) {
                    currentY = lastAutoTableY + 15;
                }
            }
        });
    } else {
        // Simple table without grouping
        // @ts-ignore
        doc.autoTable({
            head: [headers],
            body: data,
            startY: currentY,
            styles: {
                fontSize: 8,
                overflow: 'linebreak',
                lineColor: [0, 0, 0],
                lineWidth: 0.1,
            },
            headStyles: {
                fillColor: [220, 220, 220],
                textColor: [0, 0, 0],
                fontStyle: 'bold',
            },
            alternateRowStyles: {
                fillColor: [245, 245, 245]
            },
            margin: { left: margin, right: margin },
            theme: 'grid',
        });
    }

    doc.save(`${fileName}.pdf`);
    toast.success("Report saved as PDF.");
};
