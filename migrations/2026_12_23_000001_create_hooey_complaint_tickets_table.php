<?php
use Flarum\Database\Migration;
use Illuminate\Database\Schema\Blueprint;
return Migration::createTable('hooey_complaint_tickets', function (Blueprint $table) {
    $table->increments('id');
    $table->integer('user_id')->unsigned();
    $table->string('type', 40)->default('other');
    $table->string('ticket_no', 64);
    $table->timestamps();
    $table->index(['type', 'id']);
    $table->unique(['user_id', 'ticket_no']);
    $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
});
