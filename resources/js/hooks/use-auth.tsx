import { NavItem, SharedData } from '@/types';
import { usePage } from '@inertiajs/react';

export default function useAuth() {
    const { auth } = usePage<SharedData>().props;
    const permissions = auth.permissions ?? [];

    const can = (permOrAbility: string): boolean => {
        return auth.is_admin === true || permissions.includes(permOrAbility);
    };

    const filterNavItems = (items: NavItem[]): NavItem[] => {
        return items
            .map(item => {
                if (item.permission && !can(item.permission)) {
                    return null;
                }

                const children = item.children ? filterNavItems(item.children) : undefined;

                if (item.children && (!children || children.length === 0)) {
                    return null;
                }

                return { ...item, children };
            })
            .filter(Boolean) as NavItem[];
    };

    return { permissions, can, filterNavItems };
}

export function can(permOrAbility: string): boolean {
    const { auth } = usePage<SharedData>().props;
    const permissions = auth.permissions ?? [];

    return auth.is_admin === true || permissions.includes(permOrAbility);
}
