<?php
use Flarum\Extend;
use Hooey\ComplaintHelper\Controller\ComplaintController;
return [
    (new Extend\Frontend('forum'))->js(__DIR__.'/js/forum.js')->route('/complaint', 'hooey.complaint'),
    (new Extend\Routes('api'))
        ->get('/hooey/complaints/counts', 'hooey.complaints.counts', ComplaintController::class)
        ->get('/hooey/complaints/houses', 'hooey.complaints.houses', ComplaintController::class)
        ->post('/hooey/complaints/ticket', 'hooey.complaints.ticket', ComplaintController::class),
    (new Extend\Settings())
        ->default('leungking-complaint-helper.estate', '')
        ->default('leungking-complaint-helper.address', '')
        ->serializeToForum('complaintEstate', 'leungking-complaint-helper.estate')
        ->serializeToForum('complaintAddress', 'leungking-complaint-helper.address'),
    (new Extend\Locales(__DIR__.'/locale')),
];
