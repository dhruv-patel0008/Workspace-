<?php

namespace App\Utils;

class PermissionUtil
{
    public static function geTypedPermissionsGrouped(): array
    {
        $permissions = config('user-permissions');
        $typedPermissions = [];
        foreach ($permissions as $group => $perms) {
            $tempPermissions = [];
            foreach ($perms as $key => $label) {
                $tempPermissions[] = [
                    'key' => $key,
                    'label' => $label
                ];
            }
            $typedPermissions[] = [
                'groupName' => $group,
                'permissions' => $tempPermissions
            ];
        }
        return $typedPermissions;
    }
}