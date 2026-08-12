<?php

return [
    // Task lifecycle statuses
    'statuses' => [
        'assigned'     => 'Assigned',
        'in_progress'  => 'In Progress',
        'submitted'    => 'Submitted',
        'in_qa'        => 'In Validation',
        'in_review'    => 'In Review',
        'completed'    => 'Completed',
        'cancelled'    => 'Cancelled',
        'on_hold'      => 'On Hold',
    ],

    // Priorities
    'priorities' => [
        'P0' => 'Critical',
        'P1' => 'High',
        'P2' => 'Medium',
        'P3' => 'Low',
        'P4' => 'Trivial',
    ],

    // QA statuses
    'qa_statuses' => [
        'pending'  => 'Pending',
        'approved' => 'Approved',
        'rework'   => 'QA Rework',
    ],

    // Rework reasons
    'rework_reasons' => [
        'qa_issue'       => 'QA Issue',
        'client_change'  => 'Client Change',
        'assignee_leave' => 'Assignee Leave',
        'other'          => 'Other',
    ],

    // Archive tasks after specified days
    'archive_days' => '7',

    // Task archival statuses
    'archive_statuses' => ['completed', 'cancelled'],

    // Service rule enforcement: when true, tasks can only be created with task types
    // that belong to a service assigned to the selected client.
    'enforce_service_rules' => env('ENFORCE_SERVICE_RULES', false),
];
