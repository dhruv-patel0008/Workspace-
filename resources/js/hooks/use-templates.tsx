import { useEffect, useState } from 'react';
import { Template } from '@/types/template';

export function useTemplates() {
    const [templates, setTemplates] = useState<Template[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(route('api.templates.index'))
            .then((r) => r.json())
            .then((json) => {
                setTemplates(json.data ?? []);
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, []);

    return { templates, loading };
}
