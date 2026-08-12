import AppLayout from "@/layouts/app-layout";
import Heading from "@/components/heading";
import { BreadcrumbItem } from "@/types";
import { Head, router } from "@inertiajs/react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import PersonalTaskTable from "@/components/workspace/personal-task-table";
import UserKanbanView from "@/pages/tasks/user-kanban-view";
import { useState, useEffect } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export default function TasksListPage({
    departments,
    taskTypes,
}: {
    departments: any[];
    taskTypes: any[];
}) {
    // 1. Initialize state safely checking sessionStorage (with fallback to "table")
    const [view, setView] = useState<"kanban" | "table">(() => {
        if (typeof window !== "undefined") {
            const savedView = sessionStorage.getItem("tasks_view");
            if (savedView === "kanban" || savedView === "table") {
                return savedView;
            }
        }
        return "table";
    });

    // 2. Sync sessionStorage whenever the view state changes
    const handleViewChange = (newView: "kanban" | "table") => {
        setView(newView);
        sessionStorage.setItem("tasks_view", newView);
    };

    const breadcrumbs: BreadcrumbItem[] = [
        { title: "Assigned to me", href: route("mytasks.index") },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Tasks" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                {/* header row – title on the left, switcher + button on the right */}
                <div className="flex justify-between">
                    <Heading title="Tasks" description="Manage tasks assigned to me" />

                    <div className="flex gap-3">
                        {/* 3. Updated onValueChange handlers to use handleViewChange */}
                        <Tabs value={view} onValueChange={(v) => handleViewChange(v as "kanban" | "table")}>
                            <TabsList>
                                <TabsTrigger value="kanban">Kanban</TabsTrigger>
                                <TabsTrigger value="table">Table</TabsTrigger>
                            </TabsList>
                        </Tabs>

                        <Button onClick={() => router.visit(route("tasks.create"))}>
                            <Plus className="h-4 w-4 mr-2" />
                            Create New Task
                        </Button>
                    </div>
                </div>

                {/* content area – now wrapped only around the panels */}
                <Tabs value={view} onValueChange={(v) => handleViewChange(v as "kanban" | "table")}>
                    <TabsContent value="kanban" className="mt-4">
                        <UserKanbanView />
                    </TabsContent>

                    <TabsContent value="table" className="mt-4">
                        <PersonalTaskTable
                            withAssignee={true}
                            departments={departments}
                            taskTypes={taskTypes}
                        />
                    </TabsContent>
                </Tabs>
            </div>
        </AppLayout>
    );
}
