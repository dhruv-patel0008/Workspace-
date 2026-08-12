import { useState } from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AlertTriangle, Eye, EyeOff, Copy, Check } from "lucide-react"
import useAuth from "@/hooks/use-auth"
import { usePage } from "@inertiajs/react"
import { SharedData } from "@/types"

interface ServiceRuleDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    clientName: string
    taskTypeName: string
    clientId: number
    taskTypeId: number
    onConfirmBypass: (code: string, bypassUserId: number) => void
    onCancel: () => void
}

export default function ServiceRuleDialog({
    open,
    onOpenChange,
    clientName,
    taskTypeName,
    clientId,
    taskTypeId,
    onConfirmBypass,
    onCancel,
}: ServiceRuleDialogProps) {
    const { can } = useAuth()
    const { auth } = usePage<SharedData>().props
    const [bypassCode, setBypassCode] = useState("")
    const [generatedCode, setGeneratedCode] = useState<string | null>(null)
    const [codeVisible, setCodeVisible] = useState(false)
    const [copied, setCopied] = useState(false)
    const [loading, setLoading] = useState(false)
    const [codeError, setCodeError] = useState("")

    const handleGenerateCode = async () => {
        setLoading(true)
        setCodeError("")
        try {
            const u = new URL(route("api.services.bypass_code"), window.location.origin)
            u.searchParams.set("task_type_id", String(taskTypeId))
            u.searchParams.set("client_id", String(clientId))
            const res = await fetch(u)
            if (!res.ok) throw new Error("Failed to generate code")
            const json = await res.json()
            setGeneratedCode(json.code)
            setBypassCode(json.code)
            setCodeVisible(true)
        } catch {
            setCodeError("Could not generate bypass code. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    const handleCopyCode = async () => {
        if (!generatedCode) return
        await navigator.clipboard.writeText(generatedCode)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    const handleConfirm = () => {
        if (!bypassCode.trim()) {
            setCodeError("Please enter a bypass code.")
            return
        }
        setCodeError("")
        onConfirmBypass(bypassCode.trim().toUpperCase(), auth.user.id)
    }

    const handleCancel = () => {
        setBypassCode("")
        setGeneratedCode(null)
        setCodeError("")
        onCancel()
        onOpenChange(false)
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { if (!v) handleCancel() }}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <div className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-amber-500" />
                        <DialogTitle>Service Not Assigned</DialogTitle>
                    </div>
                    <DialogDescription className="pt-2">
                        The client <strong>{clientName}</strong> does not have the service required for the task type{" "}
                        <strong>{taskTypeName}</strong>.
                        <br />
                        <br />
                        To proceed, enter a bypass code. Only authorized users can generate bypass codes.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    {can("services.bypass_code") && (
                        <div className="rounded-md border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 p-3 space-y-3">
                            <p className="text-xs font-medium text-amber-800 dark:text-amber-200">
                                You have permission to generate a bypass code.
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleGenerateCode}
                                disabled={loading}
                                className="w-full"
                            >
                                {loading ? "Generating..." : "Generate Bypass Code"}
                            </Button>
                            {generatedCode && (
                                <div className="flex items-center gap-2">
                                    <div className="flex-1 relative">
                                        <Input
                                            readOnly
                                            value={codeVisible ? generatedCode : "••••••••"}
                                            className="font-mono text-sm pr-8"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setCodeVisible((v) => !v)}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                        >
                                            {codeVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                    <Button type="button" variant="ghost" size="sm" onClick={handleCopyCode} className="shrink-0">
                                        {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                                    </Button>
                                </div>
                            )}
                            {generatedCode && (
                                <p className="text-xs text-muted-foreground">Code expires in 15 minutes and can only be used once.</p>
                            )}
                        </div>
                    )}

                    <div className="space-y-1">
                        <Label htmlFor="bypass-code" className="text-sm font-medium">
                            Bypass Code
                        </Label>
                        <Input
                            id="bypass-code"
                            value={bypassCode}
                            onChange={(e) => {
                                setBypassCode(e.target.value.toUpperCase())
                                setCodeError("")
                            }}
                            placeholder="Enter bypass code..."
                            className={`font-mono uppercase ${codeError ? "border-red-500" : ""}`}
                            maxLength={8}
                        />
                        {codeError && <p className="text-xs text-red-500">{codeError}</p>}
                    </div>
                </div>

                <DialogFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={handleCancel}>
                        Cancel
                    </Button>
                    <Button type="button" onClick={handleConfirm} disabled={!bypassCode.trim()}>
                        Submit with Bypass
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
