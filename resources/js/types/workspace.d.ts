import { User } from "."
import { TaskType } from "./task"

export interface Service {
    id: number
    name: string
    description: string | null
    task_types?: TaskType[]
    task_types_count?: number
    clients_count?: number
    created_at: string
}

export interface Client {
    id: number
    name: string
    status: "active" | "inactive"
    service_type: "recurring" | "one_time"
    services: string | null
    assigned_services?: Service[]
    email: string
    mobile: string | null
    accent_color: string | null
    logo: string | null
    onboarding_date: string
    client_contacts: ClientContact[]
    team?: Team
    support_person1?: User
    support_person2?: User
}

export interface ClientContact {
    id: number
    name: string
    email: string
    mobile: string | null
}

type ClientPayload = Client & {
    logoFile: File | null,
    payload_status?: "submitting" | "success" | "error"
    service_ids?: number[]
    [key: string]: FormDataConvertible
};

export interface Department {
    id: number
    name: string
    description: string | null,
    members?: User[]
    users_count?: number
}

export interface SlaPolicy {
    id: number
    name: string
    working_minutes: number
}

type DepartmentPayload = Department & {
    [key: string]: FormDataConvertible
};

export interface Team {
    id: number
    name: string
    description: string | null
    lead: User | null
    members: User[],
    members_count?: number
}

type TeamPayload = Team & {
    [key: string]: FormDataConvertible
};

export interface Permission {
    id?: number
    name: string
}

export interface Role {
    id: number
    name: string
    users_count?: number
    permissions?: Permission[]
}

export interface PermissionGroupConfig {
    groupName: string
    permissions: PermissionConfig[]
}

export interface PermissionConfig {
    key: string
    label: string
}
