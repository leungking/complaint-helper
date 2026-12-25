<?php
namespace Hooey\ComplaintHelper\Controller;
use Flarum\Http\RequestUtil;
use Flarum\Settings\SettingsRepositoryInterface;
use Illuminate\Database\ConnectionInterface;
use Laminas\Diactoros\Response\JsonResponse;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\RequestHandlerInterface;
/**
 * Public counts only; ticket numbers and user ids are never returned.
 *
 * Ticket backfill is limited to active accounts (email confirmed,
 * not suspended) holding an active residence certification
 * (status='active', not expired), admins excepted, so arbitrary
 * registered accounts cannot inflate the counts. A ticket number
 * is globally unique: the same person re-submitting is idempotent,
 * a different person submitting an existing number is refused
 * without learning who filed it.
 */
class ComplaintController implements RequestHandlerInterface
{
    public const TYPES = ['elevator','property','renovation','parking','noise','other'];
    public function __construct(private ConnectionInterface $db, private SettingsRepositoryInterface $settings) {}
    private function on(string $key): bool
    {
        return (string) $this->settings->get('leungking-complaint-helper.'.$key, '1') !== '0';
    }
    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        if ($request->getMethod() === 'GET' && str_ends_with($request->getUri()->getPath(), '/houses')) {
            return $this->houses($request);
        }
        if ($request->getMethod() === 'GET') {
            if (!$this->on('counts_public')) {
                return new JsonResponse(['counts' => array_fill_keys(self::TYPES, 0), 'total' => 0]);
            }
            $rows = $this->db->table('hooey_complaint_tickets')->selectRaw('type, COUNT(*) c')->groupBy('type')->get();
            $counts = array_fill_keys(self::TYPES, 0); $total = 0;
            foreach ($rows as $r) { if (isset($counts[$r->type])) { $counts[$r->type] = (int)$r->c; $total += (int)$r->c; } }
            return new JsonResponse(['counts' => $counts, 'total' => $total]);
        }
        if (!$this->on('ticket_enabled')) return new JsonResponse(['error' => 'ticket_disabled'], 403);
        $actor = RequestUtil::getActor($request);
        if (!$actor || $actor->isGuest()) return new JsonResponse(['error' => 'login_required'], 401);
        if (!$this->isActiveUser($actor)) return new JsonResponse(['error' => 'account_inactive'], 403);
        if (!$actor->isAdmin() && !$this->isCertifiedResident((int) $actor->id)) {
            return new JsonResponse(['error' => 'resident_required'], 403);
        }
        $in = $request->getParsedBody() ?: [];
        $type = in_array($in['type'] ?? '', self::TYPES, true) ? $in['type'] : 'other';
        // Normalized so case variants of one ticket stay one ticket.
        $ticket = mb_strtoupper(trim((string)($in['ticket_no'] ?? '')));
        if ($ticket === '' || mb_strlen($ticket) > 64 || preg_match('/\s/u', $ticket)) return new JsonResponse(['error' => 'ticket_invalid'], 422);

        $existing = $this->db->table('hooey_complaint_tickets')->where('ticket_no', $ticket)->first();
        if ($existing) {
            return (int) $existing->user_id === (int) $actor->id
                ? new JsonResponse(['ok' => true, 'duplicate' => true])
                : new JsonResponse(['error' => 'ticket_taken'], 409);
        }

        $recent = $this->db->table('hooey_complaint_tickets')->where('user_id', $actor->id)->where('created_at', '>', date('Y-m-d H:i:s', time()-3600))->count();
        if ($recent >= 10) return new JsonResponse(['error' => 'rate_limited'], 429);

        try {
            $this->db->table('hooey_complaint_tickets')->insert(['user_id'=>$actor->id,'type'=>$type,'ticket_no'=>$ticket,'created_at'=>date('Y-m-d H:i:s'),'updated_at'=>date('Y-m-d H:i:s')]);
        } catch (\Throwable $e) {
            // Lost a race against the global unique index: re-read
            // and answer exactly like the pre-check above.
            $raced = $this->db->table('hooey_complaint_tickets')->where('ticket_no', $ticket)->first();
            if ($raced) {
                return (int) $raced->user_id === (int) $actor->id
                    ? new JsonResponse(['ok' => true, 'duplicate' => true])
                    : new JsonResponse(['error' => 'ticket_taken'], 409);
            }
            throw $e;
        }
        return new JsonResponse(['ok' => true, 'duplicate' => false]);
    }

    private function isActiveUser($actor): bool
    {
        if (!(bool) $actor->getAttribute('is_email_confirmed')) return false;
        $suspendedUntil = $actor->getAttribute('suspended_until');
        if ($suspendedUntil !== null && $suspendedUntil !== '') {
            $until = $suspendedUntil instanceof \DateTimeInterface
                ? $suspendedUntil->getTimestamp()
                : strtotime((string) $suspendedUntil);
            if ($until !== false && $until > time()) return false;
        }
        return true;
    }

    /** Active residence certification, read directly (no hard dependency). */
    private function isCertifiedResident(int $userId): bool
    {
        try {
            $schema = $this->db->getSchemaBuilder();
            if (!$schema->hasTable('hooey_residence_memberships')) return false;
            $query = $this->db->table('hooey_residence_memberships')->where('user_id', $userId);
            if ($schema->hasColumn('hooey_residence_memberships', 'status')) {
                $query->where('status', 'active');
            }
            if ($schema->hasColumn('hooey_residence_memberships', 'expires_at')) {
                $query->where(function ($q) {
                    $q->whereNull('expires_at')->orWhere('expires_at', '>', date('Y-m-d H:i:s'));
                });
            }
            return $query->exists();
        } catch (\Throwable $e) {
            return false; // fail closed
        }
    }

    /** Building/unit/room structure only (no owner data), natural order. */
    private function houses(ServerRequestInterface $request): ResponseInterface
    {
        $q = $request->getQueryParams();
        $building = trim((string)($q['building'] ?? ''));
        $unit = trim((string)($q['unit'] ?? ''));
        $out = ['buildings' => [], 'units' => [], 'rooms' => []];
        try {
            if ($building === '') {
                $out['buildings'] = $this->db->table('hooey_residences')->distinct()->pluck('building')
                    ->sortBy(fn ($b) => (int)preg_replace('/\D/', '', $b))->values()->all();
            } elseif ($unit === '') {
                $order = ['一'=>1,'二'=>2,'三'=>3,'四'=>4,'五'=>5,'六'=>6,'七'=>7,'八'=>8,'九'=>9,'十'=>10];
                $out['units'] = $this->db->table('hooey_residences')->where('building', $building)->distinct()->pluck('unit')
                    ->sortBy(fn ($u) => $order[mb_substr($u, 0, 1)] ?? 99)->values()->all();
            } else {
                $out['rooms'] = $this->db->table('hooey_residences')->where('building', $building)->where('unit', $unit)
                    ->orderByRaw('CAST(room_no AS UNSIGNED)')->pluck('room_no')->map(fn ($r) => (string)$r)->all();
            }
        } catch (\Throwable $e) { /* residences absent: empty cascade */ }
        return new JsonResponse($out);
    }
}
