// global.d.ts
import type { route as routeFn } from 'ziggy-js';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';

declare global {
    const route: typeof routeFn;
    interface Window {
        XLSX: typeof XLSX;
        jspdf: {
            jsPDF: new (orientation: any) => jsPDF;
            [key: string]: any;
        };
    }
}
