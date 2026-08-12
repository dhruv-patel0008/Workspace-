import React, { useCallback, useEffect, useState, useRef } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Loader2, Mail, X } from 'lucide-react'
import { debounce } from 'lodash'
import { toast } from 'sonner'
import { TipTapEditor } from '@/components/ui/tiptap-editor'
import { router } from '@inertiajs/react'

// Types
export interface Recipient {
    email: string;
    name?: string;
    type: 'user' | 'client' | 'manual';
    id?: number | string;
}

interface SearchResult {
    id: number | string;
    name: string;
    email: string;
    type: 'user' | 'client';
}

interface SendMinutesEmailDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    minute: {
        id: number
        client: { id: number; name: string; email?: string }
        meeting_date: string
        professional_mom: string
    } | null
}

const convertMarkdownToHtml = (content: string) => {
    if (!content) return '';
    if (/^\s*<(p|h[1-6]|div|ul|ol)/i.test(content)) return content;

    let html = content;
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    const sections = html.split(/\n{2,}/);
    html = sections.map(section => {
        const trimmed = section.trim();
        if (!trimmed) return '';
        if (trimmed.startsWith('<h') && trimmed.endsWith('>')) return trimmed;
        return `<p>${trimmed.replace(/\n/g, '<br>')}</p>`;
    }).join('');

    return html;
};

const getBadgeVariant = (type: string) => {
    switch (type) {
        case 'client': return "default";
        case 'user': return "secondary";
        default: return "outline";
    }
}

export default function SendMinutesEmailDialog({ open, onOpenChange, minute }: SendMinutesEmailDialogProps) {
    const [recipients, setRecipients] = useState<Recipient[]>([])
    const [emailSubject, setEmailSubject] = useState('')
    const [emailBody, setEmailBody] = useState('')

    // Search State
    const [recipientInput, setRecipientInput] = useState('')
    const [searchResults, setSearchResults] = useState<SearchResult[]>([])
    const [isSearching, setIsSearching] = useState(false)
    const [showResults, setShowResults] = useState(false)
    const searchRef = useRef<HTMLDivElement>(null)

    // Reset and Pre-fill when minute changes or dialog opens
    useEffect(() => {
        if (open && minute) {
            const initialRecipients: Recipient[] = [];
            if (minute.client.email) {
                initialRecipients.push({
                    email: minute.client.email,
                    name: minute.client.name,
                    type: 'client',
                    id: minute.client.id
                });
            }
            setRecipients(initialRecipients);
            setEmailSubject(`Meeting Minutes - ${minute.client.name} - ${new Date(minute.meeting_date).toLocaleDateString()}`);
            setEmailBody(convertMarkdownToHtml(minute.professional_mom));
        }
    }, [open, minute]);

    // Handle clicking outside search results
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setShowResults(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchRecipients = useCallback(
        debounce(async (query: string) => {
            if (!query || query.length < 2) {
                setSearchResults([]);
                setIsSearching(false);
                return;
            }

            try {
                // @ts-ignore
                const u = new URL(route('api.userAndClients.fetch'), window.location.origin);
                u.searchParams.set('q', query);

                const res = await fetch(u);
                if (res.ok) {
                    const responseBody = await res.json();
                    let mappedResults: SearchResult[] = [];

                    // Updated logic for { data: [...] } structure
                    if (responseBody.data && Array.isArray(responseBody.data)) {
                        mappedResults = responseBody.data.map((item: any) => ({
                            id: item.id,
                            name: item.name,
                            email: item.email,
                            type: item.type // API now returns 'user' or 'client'
                        }));
                    }

                    setSearchResults(mappedResults);
                    setShowResults(true);
                }
            } catch (error) {
                console.error("Search error", error);
            } finally {
                setIsSearching(false);
            }
        }, 300),
        []
    );

    const handleRecipientInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setRecipientInput(val);
        setIsSearching(true);
        fetchRecipients(val);
    };

    const handleRecipientKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (['Enter', ',', 'Tab'].includes(e.key)) {
            e.preventDefault();
            const val = recipientInput.trim().replace(/,$/, '');

            if (val) {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (emailRegex.test(val)) {
                    addRecipient({ email: val, type: 'manual' });
                    setRecipientInput('');
                    setShowResults(false);
                } else {
                    toast.error("Invalid email format");
                }
            }
        }
    };

    const addRecipient = (recipient: Recipient) => {
        if (recipients.some(r => r.email.toLowerCase() === recipient.email.toLowerCase())) {
            setRecipientInput('');
            setShowResults(false);
            return;
        }
        setRecipients([...recipients, recipient]);
        setRecipientInput('');
        setShowResults(false);
    };

    // FIXED: Added event handling to stop propagation
    const removeRecipient = (e: React.MouseEvent, emailToRemove: string) => {
        e.preventDefault();
        e.stopPropagation();
        setRecipients((current) => current.filter(r => r.email !== emailToRemove));
    };

    const handleSendEmail = () => {
        // Implement the send logic call here
        console.log("Sending email to:", recipients, "Subject:", emailSubject, "Body:", emailBody);


        router.post(route('minutes.email.send', minute?.id), { recipients, subject: emailSubject, body: emailBody }, {
            onSuccess: () => { toast.success('Email queued!'); onOpenChange(false); }
        })

        toast.success("Email queued for sending!");
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Send Meeting Minutes</DialogTitle>
                    <DialogDescription>
                        Send the minutes for <strong>{minute?.client.name}</strong> ({minute && new Date(minute.meeting_date).toLocaleDateString()})
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div className="space-y-2 relative" ref={searchRef}>
                        <Label>Recipients</Label>
                        <div className="min-h-[40px] p-2 border rounded-md flex flex-wrap gap-2 items-center bg-background">
                            {recipients.map((r) => (
                                <Badge
                                    key={r.email}
                                    variant={getBadgeVariant(r.type)}
                                    className="flex items-center gap-1 pr-1"
                                >
                                    {r.name ? `${r.name} (${r.type === 'client' ? 'Client' : 'User'})` : r.email}
                                    {/* FIXED: Wrapped in button with stopPropagation logic */}
                                    <button
                                        type="button"
                                        className="ml-1 rounded-full outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 p-0.5 hover:bg-black/10 dark:hover:bg-white/10"
                                        onClick={(e) => removeRecipient(e, r.email)}
                                    >
                                        <X className="h-3 w-3 cursor-pointer" />
                                    </button>
                                </Badge>
                            ))}
                            <input
                                type="text"
                                className="flex-1 min-w-[150px] outline-none text-sm bg-transparent"
                                placeholder="Add email or search user..."
                                value={recipientInput}
                                onChange={handleRecipientInputChange}
                                onKeyDown={handleRecipientKeyDown}
                            />
                        </div>

                        {showResults && (searchResults.length > 0 || isSearching) && (
                            <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-60 overflow-auto rounded-md border bg-popover text-popover-foreground shadow-md">
                                {isSearching && searchResults.length === 0 ? (
                                    <div className="p-2 text-sm text-center text-muted-foreground flex items-center justify-center gap-2">
                                        <Loader2 className="h-4 w-4 animate-spin" /> Searching...
                                    </div>
                                ) : (
                                    searchResults.map((result) => (
                                        <div
                                            key={`${result.type}-${result.id}`}
                                            className="cursor-pointer px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground flex justify-between items-center"
                                            onClick={() => addRecipient({
                                                email: result.email,
                                                name: result.name,
                                                type: result.type,
                                                id: result.id
                                            })}
                                        >
                                            <div className="flex flex-col w-full">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-medium">{result.name}</span>
                                                    {result.type === 'client' && <Badge variant="secondary" className="text-[10px] h-5 px-1">Client</Badge>}
                                                    {result.type === 'user' && <Badge variant="outline" className="text-[10px] h-5 px-1">User</Badge>}
                                                </div>
                                                <span className="text-xs text-muted-foreground">{result.email}</span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                        <p className="text-[10px] text-muted-foreground">Type comma, enter or tab to add manual email.</p>
                    </div>

                    <div className="space-y-2">
                        <Label>Subject</Label>
                        <Input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} />
                    </div>

                    <div className="space-y-2">
                        <Label>Message</Label>
                        <TipTapEditor
                            value={emailBody}
                            onChange={setEmailBody}
                            className="min-h-[200px] border rounded-md"
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSendEmail} disabled={recipients.length === 0}>
                        <Mail className="h-4 w-4 mr-2" /> Send Email
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
