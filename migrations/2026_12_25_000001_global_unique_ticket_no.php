<?php

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Schema\Builder;

/**
 * Ticket numbers are globally unique (one government ticket, one
 * ledger row), not just unique per user. Existing duplicates across
 * users are collapsed to the earliest row before the index is added
 * so the migration cannot fail on legacy data.
 */
return [
    'up' => function (Builder $schema) {
        if (! $schema->hasTable('hooey_complaint_tickets')) {
            return;
        }

        $connection = $schema->getConnection();

        $duplicates = $connection->table('hooey_complaint_tickets')
            ->selectRaw('ticket_no, MIN(id) AS keep_id, COUNT(*) AS c')
            ->groupBy('ticket_no')
            ->having('c', '>', 1)
            ->get();

        foreach ($duplicates as $row) {
            $connection->table('hooey_complaint_tickets')
                ->where('ticket_no', $row->ticket_no)
                ->where('id', '!=', $row->keep_id)
                ->delete();
        }

        $indexes = [];
        try {
            foreach ($connection->select('SHOW INDEX FROM hooey_complaint_tickets') as $index) {
                $indexes[] = $index->Key_name;
            }
        } catch (\Throwable $e) {
            // Non-MySQL: fall through and let the schema builder try.
        }

        if (! in_array('hooey_complaint_tickets_ticket_no_unique', $indexes, true)) {
            $schema->table('hooey_complaint_tickets', function (Blueprint $table) {
                $table->unique('ticket_no', 'hooey_complaint_tickets_ticket_no_unique');
            });
        }
    },
    'down' => function (Builder $schema) {
        if (! $schema->hasTable('hooey_complaint_tickets')) {
            return;
        }

        try {
            $schema->table('hooey_complaint_tickets', function (Blueprint $table) {
                $table->dropUnique('hooey_complaint_tickets_ticket_no_unique');
            });
        } catch (\Throwable $e) {
            // Index already gone.
        }
    },
];
