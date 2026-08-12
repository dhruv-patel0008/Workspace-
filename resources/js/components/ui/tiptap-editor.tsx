import { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
    Bold, Italic, Underline as UnderlineIcon,
    List, ListOrdered, Heading1, Heading2
} from 'lucide-react';

interface Props {
    value: string;
    onChange: (md: string) => void;
    className?: string;
}

/* light JSON → Markdown */
function jsonToMarkdown(node: any): string {
    if (node.type === 'doc') return (node.content || []).map(jsonToMarkdown).join('');
    if (node.type === 'paragraph') return (node.content || []).map(jsonToMarkdown).join('') + '\n\n';
    if (node.type === 'heading') return '#'.repeat(node.attrs.level) + ' ' + (node.content || []).map(jsonToMarkdown).join('') + '\n\n';
    if (node.type === 'bulletList') return (node.content || []).map(jsonToMarkdown).join('');
    if (node.type === 'orderedList') return (node.content || []).map(jsonToMarkdown).join('');
    if (node.type === 'listItem') return '- ' + (node.content || []).map(jsonToMarkdown).join('').replace(/\n$/, '') + '\n';
    if (node.type === 'text') {
        let text = node.text;
        (node.marks || []).forEach((m: any) => {
            if (m.type === 'bold') text = `**${text}**`;
            if (m.type === 'italic') text = `*${text}*`;
            if (m.type === 'underline') text = `<u>${text}</u>`;
        });
        return text;
    }
    return '';
}

export function TipTapEditor({ value, onChange, className }: Props) {
    const editor = useEditor({
        extensions: [StarterKit],
        content: value,
        immediatelyRender: false,
        onUpdate: ({ editor }) => onChange(jsonToMarkdown(editor.getJSON())),
        editorProps: {
            handleKeyDown(view, event) {
                if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    view.dispatch(view.state.tr.insertText('\n\n'));
                    return true;
                }
                return false;
            },
        },
    });

    /* keep external changes in sync */
    useEffect(() => {
        if (editor && jsonToMarkdown(editor.getJSON()) !== value) {
            editor.commands.setContent(value, false);
        }
    }, [value, editor]);

    if (!editor) return null;

    return (
        <div className={cn('border rounded-md bg-background', className)}>
            {/* toolbar */}
            <div className="flex items-center gap-1 border-b p-2">
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleBold().run()} disabled={!editor.can().chain().focus().toggleBold().run()}>
                    <Bold className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleItalic().run()} disabled={!editor.can().chain().focus().toggleItalic().run()}>
                    <Italic className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleUnderline().run()}>
                    <UnderlineIcon className="h-4 w-4" />
                </Button>

                <div className="w-px h-6 bg-border mx-1" />

                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleBulletList().run()}>
                    <List className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleOrderedList().run()}>
                    <ListOrdered className="h-4 w-4" />
                </Button>

                <div className="w-px h-6 bg-border mx-1" />

                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>
                    <Heading1 className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
                    <Heading2 className="h-4 w-4" />
                </Button>
            </div>

            {/* content – pre-style */}
            <div className="p-3 min-h-[240px] max-h-[400px] overflow-y-auto whitespace-pre-wrap font-mono text-sm">
                <EditorContent editor={editor} />
            </div>
        </div>
    );
}
