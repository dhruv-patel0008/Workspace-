import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
    CalendarIcon,
    ClockIcon,
    UserIcon,
    BuildingIcon,
    TagIcon,
    MessageSquareIcon,
    PaperclipIcon,
    Edit,
    Trash2,
    Upload,
    Paperclip, Send, User, X, Plus,
    ChevronDownIcon,
    ChevronRightIcon,
    RefreshCwIcon,
    Building,
    Flag
} from "lucide-react";
import { Task } from "@/types/task";
import { getStatusColor, priorityColors, TASK_PRIORITIES, TASK_STATUSES, TaskStatusKey } from "@/types/taskenums";
import { getDisplayTaskId } from "@/lib/task-util";
import AppLayout from "@/layouts/app-layout";
import { Head, router, usePage } from "@inertiajs/react";
import Heading from "@/components/heading";
import { Auth, BreadcrumbItem, SharedData } from "@/types";
import { can } from "@/hooks/use-auth"
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { getHumanHourMinutes, showFormErrors } from "@/lib/utils";

// Define a type for pending attachments to manage them in state
type PendingAttachment = {
    id: number;
    filename: string;
    blob: File;
};

export default function TaskDetailsPage({ task }: { task: Task }) {

    const [newComment, setNewComment] = useState("");
    const [newFeedback, setNewFeedback] = useState("");
    const [feedbackRating, setFeedbackRating] = useState<number | null>(null);
    const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([]);
    const { auth } = usePage<SharedData>().props;
    const [isStatusLogsExpanded, setIsStatusLogsExpanded] = useState(false)

    // The payload_status state can be used to manage button state
    const [payload_status, setPayloadStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");

    // This function is now correctly aligned with your `api.tasks.feedbacks.store` route.
    const handleAddFeedback = () => {
        // Ensure at least a comment or a rating is provided
        if (!newFeedback.trim() && !feedbackRating) {
            toast.error('Please add a comment or a rating to submit feedback.');
            return;
        }

        if (payload_status === "submitting") return;
        setPayloadStatus("submitting");

        router.post(route('api.tasks.feedbacks.store', task.id), {
            rating: feedbackRating,
            comment: newFeedback,
        }, {
            // This ensures the page doesn't fully reload, just updates the data
            preserveScroll: true,
            onStart: () => setPayloadStatus('submitting'),
            onFinish: () => setPayloadStatus('idle'),
            onSuccess: () => {
                toast.success('Feedback added successfully!');
                setNewFeedback("");
                setFeedbackRating(null);
            },
            onError: (errors) => {
                showFormErrors(errors);
                toast.error('Failed to add feedback. Please try again.');
            },
        });
    }

    const handleAddComment = () => {
        if (!newComment.trim() && pendingAttachments.length === 0) {
            toast.error('Please add a comment or attach a file.');
            return;
        }

        // Use a FormData object for file uploads
        const data = new FormData();
        data.append('body', newComment);

        pendingAttachments.forEach((attachment, index) => {
            data.append(`attachments[${index}]`, attachment.blob);
        });

        // Use Inertia's post method with FormData
        // router.post(route('api.tasks.additionalComments.store', task.id), data, {
        router.post(route('api.tasks.comments.store', task.id), data, {

            forceFormData: true, // This is crucial for file uploads
            onStart: () => setPayloadStatus('submitting'),
            onFinish: () => setPayloadStatus('idle'),
            onSuccess: () => {
                toast.success('Comment added successfully!');
                setNewComment("");
                setPendingAttachments([]);
            },
            onError: (errors) => {
                showFormErrors(errors);
                toast.error('Failed to add comment. Please try again.');
            },
        });
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files) return;

        Array.from(files).forEach((file) => {
            const attachment: PendingAttachment = {
                id: Date.now(),
                filename: file.name,
                blob: file,
            };
            setPendingAttachments((prev) => [...prev, attachment]);
        });

        // Reset file input to allow selecting the same file again
        e.target.value = "";
    };

    const formatDate = (dateString: string | null) => {
        if (!dateString) return "Not set"
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        })
    }

    const formatDateTime = (dateString: string) => {
        return new Date(dateString).toLocaleString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        })
    }

    const onEdit = (task: Task) => {
        router.visit(route("tasks.edit", task.id))
    }

    const onDelete = (task: Task) => {
        router.delete(route("api.tasks.destroy", task.id), {
            preserveScroll: true,
            onSuccess: () => {
                router.visit(route("tasks.index"))
            },
            onError: (error) => {
                showFormErrors(error);
            },
        })
    }

    const onToggleFlag = (task: Task) => {
        router.post(route("tasks.toggle-flag", task.id), {}, {
            preserveScroll: true,
            onError: (error) => {
                showFormErrors(error);
            },
        })
    }

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'All Tasks',
            href: route('tasks.index'),
        },
        {
            title: 'View Task',
            href: route('tasks.show', task.id),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Tasks" />
            <div className="container mx-auto px-4 py-6 space-y-6">
                <div className="flex flex-col space-y-4">
                    <div className="flex justify-between">
                        <div className="flex items-center gap-3">
                            <Heading title={task.title} description={getDisplayTaskId(task.id)} />
                            {task.is_flagged && (
                                <Badge variant="destructive" className="gap-1">
                                    <Flag className="h-3 w-3" />
                                    Flagged{task.flagged_by_user?.name ? ` by ${task.flagged_by_user.name}` : ''}
                                </Badge>
                            )}
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant={task.is_flagged ? "secondary" : "outline"}
                                onClick={() => onToggleFlag(task)}
                                hidden={!can('tasks.flag_task')}
                            >
                                <Flag className="h-4 w-4 mr-2" />
                                {task.is_flagged ? 'Remove Flag' : 'Flag for Review'}
                            </Button>

                            <Button onClick={() => onEdit(task)} hidden={!can('tasks.edit_others') && task.assignee_id !== auth.user.id}>
                                <Edit className="h-4 w-4 mr-2" />
                                Edit Task
                            </Button>

                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="destructive" hidden={!can('is_admin') && !(can('tasks.delete') && task.assignee_id === auth.user.id)}>
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        Delete Task
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Delete Task</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Are you sure you want to delete <strong>{task.title}</strong>? This action cannot be undone.
                                            All associated data will be permanently removed.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => onDelete(task)} className="bg-red-600 hover:bg-red-700">
                                            Delete Task
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Task Details */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Task Details</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                    <div className="flex items-center space-x-2">
                                        <BuildingIcon className="h-4 w-4 text-muted-foreground" />
                                        <div>
                                            <p className="text-sm font-medium">Client</p>
                                            <p className="text-sm text-muted-foreground">{task.client?.name}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <UserIcon className="h-4 w-4 text-muted-foreground mt-1" />
                                        <div className="flex flex-col">
                                            <p className="text-sm font-medium">Assignee</p>
                                            <p className="text-sm text-foreground">
                                                {task.assignee?.name || "Unassigned"}
                                            </p>
                                            {task.assigned_by?.name && task.assigned_by_id !== task.assignee_id && (
                                                <span className="text-xs text-muted-foreground mt-0.5">
                                                    (By {task.assigned_by.name})
                                                </span>
                                            )}

                                        </div>
                                    </div>

                                    <div className="flex items-center space-x-2">
                                        <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                                        <div>
                                            <p className="text-sm font-medium">Due Date</p>
                                            <p className="text-sm text-muted-foreground">{formatDate(task.due_date)}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center space-x-4">
                                    <Badge className={`${getStatusColor(task.status)} border`}>
                                        {TASK_STATUSES[task.status]}
                                    </Badge>
                                    <Badge className={`${priorityColors[task.priority]} border`}>
                                        {TASK_PRIORITIES[task.priority as keyof typeof TASK_PRIORITIES]}
                                    </Badge>
                                    <Badge variant="outline">
                                        <Building className="mr-1 h-3 w-3" />
                                        {task.type?.department?.name}
                                    </Badge>
                                    <Badge variant="outline">
                                        <TagIcon className="mr-1 h-3 w-3" />
                                        {task.type?.name}
                                    </Badge>
                                </div>

                                <div>
                                    <h4 className="font-medium mb-2">Description</h4>
                                    <p className="text-sm text-muted-foreground leading-relaxed">{task.description ?? "--"}</p>
                                </div>

                                {task.tags && (
                                    <div>
                                        <h4 className="font-medium mb-2">Tags</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {task.tags.split(',').map((tag: string, index: number) => (
                                                <Badge key={index} variant="secondary">
                                                    {tag}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Comments Section */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center">
                                    <MessageSquareIcon className="mr-2 h-5 w-5" />
                                    Comments ({task.comments?.length || 0})
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* Existing Comments */}
                                <div className="space-y-4 max-h-96 overflow-y-auto">
                                    {task.comments?.map((comment) => (
                                        <div key={comment.id} className="border rounded-lg p-4">
                                            <div className="flex items-start space-x-3">
                                                <Avatar className="h-8 w-8">
                                                    <AvatarImage src={comment.author?.avatar || "/placeholder.svg"} />
                                                    <AvatarFallback>
                                                        {comment.author?.name
                                                            ?.split(" ")
                                                            .map((n) => n[0])
                                                            .join("")}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="flex-1 space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <p className="font-medium text-sm">{comment.author?.name}</p>
                                                        <p className="text-xs text-muted-foreground">{formatDateTime(comment.created_at)}</p>
                                                    </div>
                                                    <p className="text-sm text-muted-foreground leading-relaxed">{comment.body}</p>

                                                    {comment.attachments && comment.attachments.length > 0 && (
                                                        <div className="space-y-1">
                                                            {comment.attachments.map((attachment) => (
                                                                <div
                                                                    key={attachment.id}
                                                                    className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded p-2"
                                                                >
                                                                    <Paperclip className="h-3 w-3" />
                                                                    <span>{attachment.filename}</span>
                                                                    {attachment.url !== null && (
                                                                        <a href={attachment.url} download={attachment.filename} className="ms-auto">
                                                                            <Button
                                                                                type="button"
                                                                                variant="ghost"
                                                                                size="sm"
                                                                                className="text-emerald-600 hover:text-emerald-600 hover:bg-emerald-100"
                                                                            >
                                                                                Download
                                                                            </Button>
                                                                        </a>

                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}

                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <Separator />

                                {/* Add New Comment */}
                                <div className="space-y-3">
                                    <h4 className="font-medium">Add Comment</h4>
                                    <Textarea
                                        placeholder="Write your comment here..."
                                        value={newComment}
                                        onChange={(e) => setNewComment(e.target.value)}
                                        className="min-h-[100px]"
                                    />
                                    {/* Display selected files */}
                                    {pendingAttachments.length > 0 && (
                                        <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                                            {pendingAttachments.map((file) => (
                                                <Badge key={file.id} variant="secondary" className="pl-1 pr-2 py-1">
                                                    <PaperclipIcon className="w-3 h-3 mr-1" />
                                                    {file.filename}
                                                    <button
                                                        className="ml-2 text-red-500 hover:text-red-700"
                                                        onClick={() => setPendingAttachments(pendingAttachments.filter(a => a.id !== file.id))}
                                                    >
                                                        &times;
                                                    </button>
                                                </Badge>
                                            ))}
                                        </div>
                                    )}
                                    <div className="flex justify-between items-center">
                                        <div className="flex gap-2">
                                            <input
                                                type="file"
                                                multiple
                                                onChange={handleFileSelect}
                                                className="hidden"
                                                id="file-upload"
                                            />
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => document.getElementById("file-upload")?.click()}
                                            >
                                                <Upload className="h-4 w-4 mr-2" />
                                                Select Files
                                            </Button>
                                        </div>
                                        <Button
                                            onClick={handleAddComment}
                                            disabled={!newComment.trim() && pendingAttachments.length === 0 || payload_status === 'submitting'}
                                        >
                                            {payload_status === 'submitting' ? 'Posting...' : 'Post Comment'}
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Status Change Logs Section */}
                        <Card>
                            <CardHeader>
                                <button
                                    onClick={() => setIsStatusLogsExpanded(!isStatusLogsExpanded)}
                                    className="flex items-center space-x-2 hover:text-muted-foreground transition-colors w-full text-left"
                                >
                                    {isStatusLogsExpanded ? (
                                        <ChevronDownIcon className="h-4 w-4" />
                                    ) : (
                                        <ChevronRightIcon className="h-4 w-4" />
                                    )}
                                    <RefreshCwIcon className="h-5 w-5" />
                                    <CardTitle>Status Change Logs ({task.status_logs?.length})</CardTitle>
                                </button>
                            </CardHeader>
                            {isStatusLogsExpanded && (
                                <CardContent className="space-y-4">
                                    <div className="relative">
                                        {task.status_logs?.map((log, index) => (
                                            <div key={log.id} className="relative flex items-start space-x-4 pb-6">
                                                {task.status_logs && index < task.status_logs.length - 1 && (
                                                    <div className="absolute left-4 top-8 w-0.5 h-full bg-border" />
                                                )}
                                                <div className="relative z-10 flex-shrink-0">
                                                    <Avatar className="h-8 w-8 border-2 border-background">
                                                        <AvatarImage src={log.user?.avatar || "/placeholder.svg"} />
                                                        <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                                                            {log.user?.name
                                                                ?.split(" ")
                                                                .map((n) => n[0])
                                                                .join("")}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                </div>
                                                <div className="flex-1 min-w-0 bg-muted/30 rounded-lg p-3 border">
                                                    <div className="flex items-start justify-between">
                                                        <div className="space-y-1">
                                                            <div className="flex items-center space-x-2 flex-wrap">
                                                                <span className="font-medium text-sm">{log.user?.name}</span>
                                                                {log.old_status && log.new_status && (
                                                                    <div className="flex items-center space-x-2">
                                                                        <span className="text-xs text-muted-foreground">changed status from</span>
                                                                        <Badge variant="outline" className={getStatusColor(log.old_status as TaskStatusKey)}>
                                                                            {TASK_STATUSES[log.old_status as TaskStatusKey]}
                                                                        </Badge>
                                                                        <span className="text-xs text-muted-foreground">to</span>
                                                                        <Badge variant="default" className={getStatusColor(log.new_status as TaskStatusKey)}>
                                                                            {TASK_STATUSES[log.new_status as TaskStatusKey]}
                                                                        </Badge>
                                                                    </div>
                                                                )}
                                                                {log.old_count !== null && log.new_count !== null && (
                                                                    <div className="flex items-center space-x-2">
                                                                        <span className="text-xs text-muted-foreground">updated count from</span>
                                                                        <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded font-medium">
                                                                            {log.old_count}
                                                                        </span>
                                                                        <span className="text-xs text-muted-foreground">to</span>
                                                                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded font-medium">
                                                                            {log.new_count}
                                                                        </span>
                                                                        {log.target_count && (
                                                                            <span className="text-xs text-muted-foreground">
                                                                                (target: {log.target_count})
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <span className="text-xs text-muted-foreground block">
                                                                {formatDateTime(log.created_at)}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            )}
                        </Card>
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-6">
                        {/* Feedback Section */}
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center">
                                    <MessageSquareIcon className="mr-2 h-4 w-4" />
                                    Feedback ({task.feedbacks?.length || 0})
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {/* Existing Feedback */}
                                <div className="space-y-2 max-h-48 overflow-y-auto">
                                    {task.feedbacks?.map((feedback) => (
                                        <div key={feedback.id} className="border rounded p-2 text-xs">
                                            <div className="flex items-center justify-between mb-1">
                                                <div className="flex items-center space-x-1">
                                                    <span className="font-medium text-xs">
                                                        {feedback.from_user?.name || feedback.fromClientContact?.name || "Unknown"}
                                                    </span>
                                                    <Badge variant="outline" className="text-xs px-1 py-0">
                                                        {feedback.from_user_id ? "Team" : "Client"}
                                                    </Badge>
                                                </div>
                                                {feedback.rating && (
                                                    <div className="flex">
                                                        {[...Array(5)].map((_, i) => (
                                                            <span
                                                                key={i}
                                                                className={`text-xs ${i < feedback.rating! ? "text-yellow-400" : "text-gray-300"}`}
                                                            >
                                                                ★
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                            {feedback.comment && (
                                                <p className="text-xs text-muted-foreground leading-relaxed mb-1">{feedback.comment}</p>
                                            )}
                                            <p className="text-xs text-muted-foreground">{formatDateTime(feedback.created_at)}</p>
                                        </div>
                                    ))}
                                </div>

                                {/* Add New Feedback */}
                                {can('tasks.add_feedback') && (
                                    <div className="space-y-2 pt-2 border-t">
                                        <div className="flex items-center space-x-1">
                                            <span className="text-xs text-muted-foreground">Rating:</span>
                                            <div className="flex space-x-1">
                                                {[1, 2, 3, 4, 5].map((rating) => (
                                                    <button
                                                        key={rating}
                                                        onClick={() => setFeedbackRating(feedbackRating === rating ? null : rating)}
                                                        className={`text-xl ${feedbackRating && rating <= feedbackRating ? "text-yellow-400" : "text-gray-300"
                                                            } hover:text-yellow-400`}
                                                    >
                                                        ★
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <Textarea
                                            placeholder="Add feedback..."
                                            value={newFeedback}
                                            onChange={(e) => setNewFeedback(e.target.value)}
                                            className="min-h-[60px] text-xs"
                                        />

                                        <Button
                                            size="sm"
                                            onClick={handleAddFeedback}
                                            // Update the disabled state check
                                            disabled={(!newFeedback.trim() && !feedbackRating) || payload_status === 'submitting'}
                                            className="w-full"
                                        >
                                            {/* Update the button text based on payload_status */}
                                            {payload_status === 'submitting' ? 'Submitting...' : 'Submit Feedback'}
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Time Tracking */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center">
                                    <ClockIcon className="mr-2 h-5 w-5" />
                                    Time Tracking
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex justify-between">
                                    <span className="text-sm text-muted-foreground">Estimated</span>
                                    <span className="text-sm font-medium">{getHumanHourMinutes(task.estimated_hours || 0)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-sm text-muted-foreground">Time Spent</span>
                                    <span className="text-sm font-medium">{getHumanHourMinutes(task.time_spent_hours)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-sm text-muted-foreground">Remaining</span>
                                    <span className="text-sm font-medium">
                                        {getHumanHourMinutes(Math.max(0, (task.estimated_hours || 0) - task.time_spent_hours))}
                                    </span>
                                </div>
                                {task.estimated_hours !== null && task.estimated_hours > 0 && (
                                    <div className="w-full bg-secondary rounded-full h-2">
                                        <div
                                            className="bg-primary h-2 rounded-full transition-all duration-300"
                                            style={{
                                                width: `${Math.min(100, (task.time_spent_hours / task.estimated_hours) * 100)}%`,
                                            }}
                                        />
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Task Information */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Task Information</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex justify-between">
                                    <span className="text-sm text-muted-foreground">Created by</span>
                                    <span className="text-sm">{task.creator?.name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-sm text-muted-foreground">Created On</span>
                                    <span className="text-sm">{formatDateTime(task.created_at)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-sm text-muted-foreground">Updated On</span>
                                    <span className="text-sm">{formatDateTime(task.updated_at)}</span>
                                </div>
                                {task.start_date && (
                                    <div className="flex justify-between">
                                        <span className="text-sm text-muted-foreground">Started On</span>
                                        <span className="text-sm">{formatDateTime(task.start_date)}</span>
                                    </div>
                                )}
                                {task.completed_at && (
                                    <div className="flex justify-between">
                                        <span className="text-sm text-muted-foreground">Completed On</span>
                                        <span className="text-sm">{formatDateTime(task.completed_at)}</span>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* QA Review */}
                        {task.qa_status && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Validation & Review</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <Badge variant="outline">Validation {task.qa_status}</Badge>
                                    {task.qa_reviewed_on && (
                                        <p className="text-sm text-muted-foreground mt-2">On {formatDateTime(task.qa_reviewed_on)} by {task.qa_reviewer?.name}</p>
                                    )}
                                    <br />
                                    <Badge variant="outline">Review {task.approved_by ? "approved" : "pending"}</Badge>
                                    {task.approved_at && (
                                        <p className="text-sm text-muted-foreground mt-2">On {formatDateTime(task.approved_at)} by {task.approver?.name}</p>
                                    )}
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
