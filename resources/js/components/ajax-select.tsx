import type React from "react"
import { useState, useRef, useEffect, useMemo } from "react"
import { ChevronDown, Search, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { debounce } from "lodash"

export interface SelectOption {
    id: string
    label: string
    value: string
    isHeader?: boolean
}

interface AjaxSelectProps {
    id?: string
    placeholder?: string
    ajaxUrl?: string
    loadedOptions: SelectOption[]
    defaultValue?: SelectOption
    onSelectionChange?: (option: SelectOption | null) => void
    className?: string
    disabled?: boolean
    /** When true (or when ajaxUrl is omitted), the component only filters the provided loadedOptions. */
    disableAjax?: boolean
}

export function AjaxSelect({
    id,
    placeholder = "Search...",
    ajaxUrl,
    loadedOptions,
    defaultValue,
    onSelectionChange,
    className,
    disabled = false,
    disableAjax = false,
}: AjaxSelectProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedOption, setSelectedOption] = useState<SelectOption | null>(defaultValue || null)
    const [highlightedIndex, setHighlightedIndex] = useState(-1)
    const [options, setOptions] = useState<SelectOption[]>(loadedOptions)
    const isStatic = disableAjax || !ajaxUrl

    const containerRef = useRef<HTMLDivElement>(null)
    const searchInputRef = useRef<HTMLInputElement>(null)
    const optionsRef = useRef<HTMLDivElement>(null)

    let abortController: AbortController | null = null;

    // create debounced fetch function once
    const debouncedFetch = useMemo(() => {
        if (isStatic || !ajaxUrl) return null
        return debounce(async (value: string) => {
            abortController?.abort();
            abortController = new AbortController();

            try {
                const u = new URL(ajaxUrl, window.location.origin);
                u.searchParams.set("q", value);

                const res = await fetch(u.toString(), { signal: abortController.signal });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);

                const json = await res.json();
                setOptions(
                    (json.data ?? []).map((item: any) => ({
                        value: String(item.id),
                        label: String(item.name ?? ""),
                        id: String(item.id),
                    }))
                );
            } catch (err: any) {
                if (err?.name === "AbortError") return; // ignore cancels
                console.error("Fetch error:", err);
                setOptions([]);
            }
        }, 300);
    }, [ajaxUrl, isStatic]);

    useEffect(() => {
        // cleanup debounce on unmount
        return () => debouncedFetch?.cancel();
    }, [debouncedFetch]);

    const handleSearchQueryChange = (value: string) => {
        setSearchQuery(value)
        setHighlightedIndex(-1)

        if (isStatic) {
            const q = value.trim().toLowerCase()
            if (!q) {
                setOptions(loadedOptions)
                return
            }

            const matches = loadedOptions.filter(opt =>
                !opt.isHeader && opt.label.toLowerCase().includes(q)
            )
            const filtered: SelectOption[] = []
            let currentHeader: SelectOption | null = null

            loadedOptions.forEach((option) => {
                if (option.isHeader) {
                    currentHeader = option
                } else {
                    if (option.label.toLowerCase().includes(q)) {
                        if (currentHeader) {
                            filtered.push(currentHeader)
                            currentHeader = null
                        }
                        filtered.push(option)
                    }
                }
            })

            setOptions(filtered)
            return
        }

        const q = value.trim();
        if (!q) {
            setOptions([]);
            debouncedFetch?.cancel(); // stop pending calls
            return;
        }

        debouncedFetch?.(q);
    }

    useEffect(() => {
        setOptions(loadedOptions)
    }, [loadedOptions])

    useEffect(() => {
        if (defaultValue) {
            setSelectedOption(defaultValue)
        } else {
            setSelectedOption(null)
        }
    }, [defaultValue])

    // Handle option selection
    const handleOptionSelect = (option: SelectOption) => {
        setSelectedOption(option)
        setIsOpen(false)
        setSearchQuery("")
        setHighlightedIndex(-1)
        onSelectionChange?.(option)
    }

    // Handle clear selection
    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation()
        setSelectedOption(null)
        setSearchQuery("")
        onSelectionChange?.(null)
    }

    // Handle keyboard navigation
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (disabled) return

        switch (e.key) {
            case "Enter":
                e.preventDefault()
                if (isOpen && highlightedIndex >= 0 && options[highlightedIndex]) {
                    handleOptionSelect(options[highlightedIndex])
                } else if (!isOpen) {
                    setIsOpen(true)
                }
                break
            case "Escape":
                setIsOpen(false)
                setSearchQuery("")
                setHighlightedIndex(-1)
                break
            case "ArrowDown":
                e.preventDefault()
                if (!isOpen) {
                    setIsOpen(true)
                } else {
                    setHighlightedIndex((prev) => (prev < options.length - 1 ? prev + 1 : 0))
                }
                break
            case "ArrowUp":
                e.preventDefault()
                if (isOpen) {
                    setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : options.length - 1))
                }
                break
            case "Tab":
                setIsOpen(false)
                break
        }
    }

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false)
                setSearchQuery("")
                setHighlightedIndex(-1)
            }
        }

        document.addEventListener("mousedown", handleClickOutside)
        return () => document.removeEventListener("mousedown", handleClickOutside)
    }, [])

    // Focus search input when dropdown opens
    useEffect(() => {
        if (isOpen && searchInputRef.current) {
            searchInputRef.current.focus()
        }
        if (isOpen && isStatic) {
            setOptions(loadedOptions)
        }
    }, [isOpen, isStatic, loadedOptions])

    // Scroll highlighted option into view
    useEffect(() => {
        if (highlightedIndex >= 0 && optionsRef.current) {
            const highlightedElement = optionsRef.current.children[highlightedIndex] as HTMLElement
            if (highlightedElement) {
                highlightedElement.scrollIntoView({
                    block: "nearest",
                    behavior: "smooth",
                })
            }
        }
    }, [highlightedIndex])

    return (
        <div ref={containerRef} className={cn("relative", className)}>
            {/* Trigger Button */}
            <button
                id={id}
                type="button"
                onClick={() => !disabled && setIsOpen(!isOpen)}
                onKeyDown={handleKeyDown}
                disabled={disabled}
                className={cn(
                    "flex w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background",
                    "hover:bg-accent hover:text-accent-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                    "disabled:cursor-not-allowed disabled:opacity-50",
                    isOpen && "ring-2 ring-ring ring-offset-2",
                )}
            >
                <span className={cn("truncate text-left", !selectedOption && "text-muted-foreground")}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>

                <div className="flex items-center gap-2">
                    {selectedOption && !disabled && (
                        <X className="h-4 w-4 text-muted-foreground hover:text-foreground" onClick={handleClear} />
                    )}
                    <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", isOpen && "rotate-180")} />
                </div>
            </button>

            {/* Dropdown */}
            {isOpen && (
                <div className="absolute top-full z-50 mt-1 w-full rounded-md border border-border bg-popover shadow-lg">
                    {/* Search Input */}
                    <div className="flex items-center border-b border-border px-3 py-2">
                        <Search className="h-4 w-4 text-muted-foreground mr-2" />
                        <input
                            ref={searchInputRef}
                            type="text"
                            placeholder="Type to search..."
                            value={searchQuery}
                            onChange={(e) => {
                                handleSearchQueryChange(e.target.value)
                            }}
                            onKeyDown={handleKeyDown}
                            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                        />
                    </div>

                    {/* Options List */}
                    <div ref={optionsRef} className="max-h-60 overflow-auto py-1" role="listbox">
                        {options.length === 0 ? (
                            <div className="px-3 py-2 text-sm text-muted-foreground">No options found</div>
                        ) : (
                            options.map((option, index) => {
                                const isHeader = !!option.isHeader;
                                const hasHeaders = options.some(opt => opt.isHeader);

                                return (
                                    <button
                                        key={option.id}
                                        type="button"
                                        onClick={() => !isHeader && handleOptionSelect(option)}
                                        disabled={isHeader}
                                        className={cn(
                                            "w-full px-3 py-2 text-left text-sm transition-colors",
                                            isHeader && [
                                                "sticky top-[-4px] z-10",
                                                "font-bold text-primary",
                                                "bg-popover border-y border-border/50",
                                                "cursor-default opacity-100 py-1.5"
                                            ],
                                            (!isHeader && hasHeaders) && "pl-8",
                                            !isHeader && "hover:bg-accent hover:text-accent-foreground focus:bg-accent",
                                            !isHeader && index === highlightedIndex && "bg-accent text-accent-foreground",
                                            !isHeader && selectedOption?.id === option.id && "bg-primary/10 text-primary font-medium",
                                        )}
                                        role={isHeader ? "presentation" : "option"}
                                    >
                                        {option.label}
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
