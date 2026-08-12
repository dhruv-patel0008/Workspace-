import { LucideIcon } from 'lucide-react';
import type { Config } from 'ziggy-js';
import { Department, Role } from './workspace';

export interface Auth {
    user: User;
    permissions?: string[];
    is_admin?: boolean;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    href: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
    children?: NavItemChild[];
    permission?: string;
}

export interface NavItemChild {
    title: string;
    href: string;
    isActive?: boolean;
    permission?: string;
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    ziggy: Config & { location: string };
    sidebarOpen: boolean;
    flash?: {
        success: string | null;
        error: string | null;
    }
    [key: string]: unknown;
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    mobile?: string;
    employee_id?: string;
    department_id?: number;
    department?: Department;
    designation?: string;
    manager: User | null;
    is_department_head: boolean;
    is_team_lead: boolean;
    created_at: string;
    updated_at: string;
    role?: Role;
    roles?: Role[];
    [key: string]: unknown; // This allows for additional properties...
}

export interface Department {
    id: number;
    name: string;
    description?: string;
    created_at: string;
    updated_at: string;
}
type UserPayload = User & {
    [key: string]: FormDataConvertible;
}
