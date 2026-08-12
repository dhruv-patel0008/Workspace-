import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Briefcase, Mail, Phone, Network } from "lucide-react"
import { User } from "@/types"

interface UserDetailsModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    user: User | null
}

export function UserDetailsModal({ open, onOpenChange, user }: UserDetailsModalProps) {
    if (!user) return null

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className={"max-w-4xl p-0 gap-0 border-2 " + (user.is_department_head && "bg-gradient-to-br from-teal-50 to-teal-200")}
            >
                {/* Header */}
                <DialogHeader className="p-6 pb-4 flex-row items-center space-y-0 gap-4">
                    <Avatar className="h-16 w-16">
                        <AvatarImage src={user.avatar || "/placeholder.svg"} alt={user.name} />
                        <AvatarFallback className="text-lg border-2">
                            {user.name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")}
                        </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                        <h2 className="text-2xl font-semibold text-foreground">
                            {user.name}
                        </h2>
                        <p className="text-muted-foreground">{user.employee_id}</p>
                    </div>
                </DialogHeader>

                {/* Content */}
                <div className="p-6">

                    <div className="flex items-center gap-3 text-muted-foreground">
                        <Briefcase className="h-4 w-4" />
                        <span className="text-foreground">{user.designation ?? '--'}</span>
                    </div>
                    <div className="flex items-center gap-3 text-muted-foreground">
                        <Network className="h-4 w-4" />
                        <span className="text-foreground">
                            {user.department ? user.department.name : '--'}
                            {user.is_department_head ? " - Head" : ""}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4">
                        {/* Left Column - User Details */}
                        <div className="space-y-2">
                            <div className="space-y-2 ">
                                <div className="flex items-center gap-3">
                                    <Mail className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-foreground">{user.email}</span>
                                </div>

                                <div className="flex items-center gap-3">
                                    <Phone className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-foreground">{user.mobile || '--'}</span>
                                </div>
                            </div>
                        </div>

                        {/* Right Column - Biography & Social */}
                        <div className="space-y-6">
                            <div>
                                <h3 className="font-medium text-foreground mb-2">Reporting Head</h3>
                                <p className="text-muted-foreground leading-relaxed">{user.manager ? user.manager.name : '--'}</p>
                            </div>
                        </div>
                    </div>

                </div>
            </DialogContent>
        </Dialog>
    )
}
