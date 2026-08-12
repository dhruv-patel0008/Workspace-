import { useState, useEffect, useRef, useCallback } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowLeft, Loader2, LogOut, RefreshCw, Eye, EyeOff } from "lucide-react"
import { Task } from "@/types/task"
import { KanbanBoard } from "@/components/workspace/kanban-board"
import { TaskSummary } from "@/components/workspace/task-summary"
import { Link } from "@inertiajs/react"
import { Button } from "@/components/ui/button"

// Define a type for your Client data, adjust fields as needed
interface Client {
    id: number;
    name: string;
    accent_color?: string; // Assuming client might have a color property
    // ... any other client properties
}
interface User {
    id: number;
    name: string;
    // User might not have accent_color, but keep it for flexibility if needed for styling
    accent_color?: string;
    // ... any other user properties
}
export default function TaskOverviewPage() {
    const [view, setView] = useState<"projects" | "users">("projects")
    const [tickets, setTickets] = useState<Task[]>([])
    const [clients, setClients] = useState<Client[]>([])
    const [users, setUsers] = useState<User[]>([]) // Correctly use User[] type
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null)
    const [showEmptyColumns, setShowEmptyColumns] = useState(false) // New state for toggle
    const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null)

    const fetchAllClients = async (): Promise<Client[]> => {
        const u = new URL(route("api.clients.fetch"), window.location.origin);
        try {
            const res = await fetch(u);
            if (!res.ok) {
                throw new Error(`HTTP error! status: ${res.status}`);
            }
            const response = await res.json();
            return response.data as Client[];
        } catch (err) {
            console.error("Error fetching clients:", err);
            return [];
        }
    }

    const fetchAllUsers = async (): Promise<User[]> => {
        const u = new URL(route("api.users.fetch"), window.location.origin);
        try {
            const res = await fetch(u);
            if (!res.ok) {
                throw new Error(`HTTP error! status: ${res.status}`);
            }
            const response = await res.json();
            return response.data as User[]; // 🐛 FIX 1: Cast as User[]
        } catch (err) {
            console.error("Error fetching Users:", err);
            return [];
        }
    }


    const fetchTickets = async (): Promise<Task[]> => {
        const u = new URL(route("api.tasks.index"), window.location.origin);
        u.searchParams.set("mode", "overview");
        try {
            const res = await fetch(u);
            if (!res.ok) {
                throw new Error(`HTTP error! status: ${res.status}`);
            }
            const response = await res.json();
            return response.data as Task[];
        } catch (err) {
            console.error("Error fetching tasks:", err);
            throw new Error("Failed to fetch tickets.");
        }
    }

    const loadClients = useCallback(async () => {
        try {
            const clientData = await fetchAllClients();
            setClients(clientData);
        } catch (err) {
            console.error("Failed to load clients:", err);
        }
    }, [])

    const loadUsers = useCallback(async () => {
        try {
            const userData = await fetchAllUsers(); // Renamed variable
            setUsers(userData); // 🐛 FIX 2: Set to users state
        } catch (err) {
            console.error("Failed to load users:", err); // Updated log
        }
    }, [])


    const loadTickets = useCallback(async (isInitialLoad = false) => {
        try {
            if (isInitialLoad) {
                setLoading(true)
            } else {
                setRefreshing(true)
            }

            // Fetch all data concurrently
            const [ticketData,] = await Promise.all([
                fetchTickets(),
                loadClients(),
                loadUsers(),
            ]);

            setTickets(ticketData);
            setError(null);
            setLastRefreshed(new Date());

        } catch (err: any) {
            console.error("Failed to load data:", err);
            setError(err.message || "Failed to load tickets. Please try again later.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [loadClients, loadUsers])

    useEffect(() => {
        // Initial load
        if (!lastRefreshed) {
            loadTickets(true)
        }

        // Set up automatic refresh every minute
        refreshIntervalRef.current = setInterval(() => {
            loadTickets(false)
        }, 60000)

        // Clean up interval on component unmount
        return () => {
            if (refreshIntervalRef.current) {
                clearInterval(refreshIntervalRef.current)
            }
        }
    }, [lastRefreshed, loadTickets])

    // Calculate statistics for display
    const clientsWithTickets = clients.filter(client =>
        tickets.some(ticket => ticket.client_id === client.id)
    ).length;

    const usersWithTickets = users.filter(user =>
        tickets.some(ticket => ticket.assignee_id === user.id)
    ).length;

    return (
        <div className="flex min-h-screen w-full flex-col bg-gradient-to-br from-blue-400 via-blue-300 to-teal-200">
            <main className="flex flex-1 flex-col gap-4 md:gap-8 p-4">
                <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg dark:bg-zinc-700/80">
                    <Tabs
                        defaultValue="projects"
                        className="w-full"
                        onValueChange={(value) => setView(value as "projects" | "users")}
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl font-bold tracking-tight">Workspace</h1>
                                <span className="px-5 text-sm">Total Task: {tickets.length}</span>
                                <span className="px-5 text-sm">Total Clients: {clients.length}</span>
                                <span className="px-5 text-sm">Total Users: {users.length}</span>
                                {lastRefreshed && (
                                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                                        {refreshing ? (
                                            <>
                                                <RefreshCw className="h-3 w-3 animate-spin" />
                                                <span>Refreshing...</span>
                                            </>
                                        ) : (
                                            <>
                                                <span>Last updated: {lastRefreshed.toLocaleTimeString()}</span>
                                                <button
                                                    onClick={() => loadTickets(false)}
                                                    className="ml-1 p-1 rounded-full hover:bg-muted"
                                                    title="Refresh data"
                                                >
                                                    <RefreshCw className="h-3 w-3" />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="ghost" className="hover:bg-gray-300" asChild>
                                    <Link href="/dashboard">
                                        <LogOut /> Dashboard
                                    </Link>
                                </Button>

                                {/* Toggle Button for Empty Columns */}
                                <Button
                                    variant={showEmptyColumns ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => setShowEmptyColumns(!showEmptyColumns)}
                                    className="flex items-center gap-2"
                                >
                                    {showEmptyColumns ? (
                                        <>
                                            <EyeOff className="h-4 w-4" />
                                            Hide Empty Columns
                                        </>
                                    ) : (
                                        <>
                                            <Eye className="h-4 w-4" />
                                            Show Empty Columns
                                        </>
                                    )}
                                </Button>

                                <TabsList>
                                    <TabsTrigger value="projects">Project View</TabsTrigger>
                                    <TabsTrigger value="users">User View</TabsTrigger>
                                </TabsList>
                            </div>
                        </div>

                        {/* Statistics Row */}
                        <div className="flex items-center gap-4 mb-4 text-sm text-muted-foreground">
                            <span>Clients with tickets: {clientsWithTickets}</span>
                            <span>Clients without tickets: {clients.length - clientsWithTickets}</span>
                            <span>Users with tickets: {usersWithTickets}</span>
                            <span>Users without tickets: {users.length - usersWithTickets}</span>
                        </div>

                        {loading ? (
                            <div className="flex items-center justify-center h-64">
                                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                <span className="ml-2">Loading data...</span>
                            </div>
                        ) : error ? (
                            <div className="flex items-center justify-center h-64 text-destructive">
                                <p>{error}</p>
                            </div>
                        ) : (
                            <>
                                {/* Ticket Summary */}
                                <TaskSummary tickets={tickets} />

                                <TabsContent value="projects" className="mt-0">
                                    <KanbanBoard
                                        view="projects"
                                        tasks={tickets}
                                        clients={clients}
                                        showEmptyColumns={showEmptyColumns}
                                    />
                                </TabsContent>

                                <TabsContent value="users" className="mt-0">
                                    <KanbanBoard
                                        view="users"
                                        tasks={tickets}
                                        users={users}
                                        showEmptyColumns={showEmptyColumns}
                                    />
                                </TabsContent>
                            </>
                        )}
                    </Tabs>
                </div>
            </main>
        </div>
    )
}
