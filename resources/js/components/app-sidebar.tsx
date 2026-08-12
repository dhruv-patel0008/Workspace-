import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem
} from '@/components/ui/sidebar';
import { type NavItem } from '@/types';
import { Link } from '@inertiajs/react';
import {
    Box,
    BriefcaseBusiness,
    Columns3,
    Layers,
    LayoutGrid,
    LayoutTemplate,
    ListChecks,
    ListTodo,
    Users,
    ClipboardCheck,
    CalendarClock,
    ScrollText,
    MonitorCheck
} from 'lucide-react';
import AppLogo from './app-logo';
import useAuth from '@/hooks/use-auth';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: route('dashboard'),
        icon: LayoutGrid,
    },
];

const taskNavItems: NavItem[] = [
    {
        title: 'All Tasks',
        href: route('tasks.index'),
        icon: ListChecks,
    },
    {
        title: 'Assigned to me',
        href: route('mytasks.index'),
        icon: ListTodo,
    },
    {
        title: 'Minutes',
        href: route('minutes.index'),
        icon: CalendarClock,
        permission: 'minutes.view'
    }
];

const adminNavItems: NavItem[] = [
    {
        title: 'People & Org',
        href: '#',
        icon: Users,
        children: [
            { title: 'Users', href: route('users.index'), permission: 'users.view' },
            { title: 'Roles', href: route('roles.index'), permission: 'roles.view' },
            { title: 'Teams', href: route('teams.index'), permission: 'teams.view' },
            { title: 'Departments', href: route('departments.index'), permission: 'departments.view' },
        ]
    },
    {
        title: 'Clients',
        href: route('clients.index'),
        icon: BriefcaseBusiness,
        permission: 'clients.view'
    },
    {
        title: 'Task Types',
        href: route('task-types.index'),
        icon: Box,
        permission: 'task_types.view'
    },
    {
        title: 'Services',
        href: route('services.index'),
        icon: Layers,
        permission: 'services.view'
    },
    {
        title: 'Templates',
        href: route('templates.index'),
        icon: LayoutTemplate,
        permission: 'templates.view'
    },
    {
        title: 'SLA Policies',
        href: route('sla_policies.index'),
        icon: ScrollText,
        permission: 'sla_policies.view'
    }
];

const reportNavItems: NavItem[] = [
    {
        title: 'Task Overview',
        href: route('tasks.overview'),
        icon: Columns3,
        permission: 'tasks.overview_page'
    },
    {
        title: 'SLA Dashboard',
        href: route('slapolicylistReport.index'),
        icon: MonitorCheck,
        permission: 'reports.slapolicy_view'
    },
    {
        title: 'Reports',
        href: '#',
        icon: ClipboardCheck,
        children: [
            {
                title: 'Checklist Report',
                href: route('checklist.index'),
                permission: 'reports.checklist_view'
            },
            {
                title: 'Employee Utilization Report',
                href: route('employeeUtilizationReport.index'),
                permission: 'reports.employee_utilization_view'
            },
            {
                title: 'Customer Project Report',
                href: route('customerProjectReport.index'),
                permission: 'reports.customer_project_view'
            },
            {
                title: 'Department Report',
                href: route('departmentReport.index'),
                permission: 'reports.department_report_view'
            },
            {
                title: 'Client Detailed Report',
                href: route('clientDetailedReport.index'),
                permission: 'reports.client_detailed_view'
            },
            {
                title: 'User Detailed Report',
                href: route('userDetailedReport.index'),
                permission: 'reports.user_detailed_report_view'
            },
            {
                title: 'Blocker Text Report',
                href: route('blocker.index'),
                permission: 'reports.blocker_report_view'
            },
            {
                title: 'Feedback Email Logs',
                href: route('feedbackLogs.index'),
                permission: 'reports.feedback_logs_view'
            },
        ]
    }
];

const footerNavItems: NavItem[] = [];

export function AppSidebar() {
    const { filterNavItems } = useAuth();
    const filteredTaskNavItems = filterNavItems(taskNavItems);
    const filteredAdminNavItems = filterNavItems(adminNavItems);
    const filteredReportNavItems = filterNavItems(reportNavItems);

    return (
        <Sidebar collapsible="icon" variant="floating">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={route('dashboard')} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} groupLabel="App" />
                <NavMain items={filteredTaskNavItems} groupLabel="Operations" />
                {filteredReportNavItems.length > 0 && (
                    <NavMain items={filteredReportNavItems} groupLabel="Analytics" />
                )}
                {filteredAdminNavItems.length > 0 && (
                    <NavMain items={filteredAdminNavItems} groupLabel="Configuration" />
                )}
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
