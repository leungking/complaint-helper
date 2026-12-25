<?php
namespace Hooey\ComplaintHelper\Controller;
use Flarum\Http\RequestUtil;
use Flarum\Settings\SettingsRepositoryInterface;
use Illuminate\Database\ConnectionInterface;
use Laminas\Diactoros\Response\JsonResponse;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\RequestHandlerInterface;
/** Public counts only; ticket numbers and user ids are never returned. */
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
        $in = $request->getParsedBody() ?: [];
        $type = in_array($in['type'] ?? '', self::TYPES, true) ? $in['type'] : 'other';
        $ticket = trim((string)($in['ticket_no'] ?? ''));
        if ($ticket === '' || mb_strlen($ticket) > 64 || preg_match('/\s/u', $ticket)) return new JsonResponse(['error' => 'ticket_invalid'], 422);
        $recent = $this->db->table('hooey_complaint_tickets')->where('user_id', $actor->id)->where('created_at', '>', date('Y-m-d H:i:s', time()-3600))->count();
        if ($recent >= 10) return new JsonResponse(['error' => 'rate_limited'], 429);
        $exists = $this->db->table('hooey_complaint_tickets')->where('user_id', $actor->id)->where('ticket_no', $ticket)->exists();
        if (!$exists) $this->db->table('hooey_complaint_tickets')->insert(['user_id'=>$actor->id,'type'=>$type,'ticket_no'=>$ticket,'created_at'=>date('Y-m-d H:i:s'),'updated_at'=>date('Y-m-d H:i:s')]);
        return new JsonResponse(['ok' => true, 'duplicate' => $exists]);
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
