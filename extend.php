<?php
use Flarum\Extend;
use Hooey\ComplaintHelper\Controller\ComplaintController;
return [
    (new Extend\Frontend('forum'))->js(__DIR__.'/js/forum.js')->route('/complaint', 'hooey.complaint'),
    (new Extend\Frontend('admin'))->js(__DIR__.'/js/admin.js'),
    (new Extend\Routes('api'))
        ->get('/hooey/complaints/counts', 'hooey.complaints.counts', ComplaintController::class)
        ->get('/hooey/complaints/houses', 'hooey.complaints.houses', ComplaintController::class)
        ->post('/hooey/complaints/ticket', 'hooey.complaints.ticket', ComplaintController::class),
    (new Extend\Settings())
        ->default('leungking-complaint-helper.estate', '')
        ->default('leungking-complaint-helper.address', '')
        ->default('leungking-complaint-helper.mini_program', '@深圳-民意速办')
        ->default('leungking-complaint-helper.phone', '12345')
        ->default('leungking-complaint-helper.ticket_enabled', '1')
        ->default('leungking-complaint-helper.counts_public', '1')
        ->serializeToForum('complaintEstate', 'leungking-complaint-helper.estate')
        ->serializeToForum('complaintAddress', 'leungking-complaint-helper.address')
        ->serializeToForum('complaintMiniProgram', 'leungking-complaint-helper.mini_program')
        ->serializeToForum('complaintPhone', 'leungking-complaint-helper.phone')
        ->serializeToForum('complaintTicketEnabled', 'leungking-complaint-helper.ticket_enabled')
        ->serializeToForum('complaintCountsPublic', 'leungking-complaint-helper.counts_public'),
    (new Extend\Locales(__DIR__.'/locale')),
];
