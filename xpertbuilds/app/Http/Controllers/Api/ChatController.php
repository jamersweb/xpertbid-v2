<?php

namespace App\Http\Controllers\Api;

use App\Events\MessageSent;
use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\Message;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class ChatController extends Controller
{
    public function unreadPeopleCount(): JsonResponse
    {
        $userId = (int) Auth::id();
        if (! $userId) {
            return response()->json(['unread_people' => 0]);
        }

        $count = Conversation::query()
            ->where(function ($q) use ($userId) {
                $q->where(fn ($sub) => $sub->where('user_one_id', $userId)->where('user_one_deleted', false))
                    ->orWhere(fn ($sub) => $sub->where('user_two_id', $userId)->where('user_two_deleted', false));
            })
            ->whereHas('messages', function ($q) use ($userId) {
                $q->where('sender_id', '!=', $userId)->where('is_read', false);
            })
            ->count();

        return response()->json(['unread_people' => $count]);
    }

    public function index(Request $request): JsonResponse
    {
        $user = Auth::user();
        $userId = (int) $user->id;
        $role = strtolower((string) ($user->role ?? ''));
        $isAdminView = $request->boolean('admin_view') && (
            in_array($role, ['admin', 'superadmin'], true) || $user->can('chat-list')
        );

        if (! $isAdminView) {
            $user->forceFill(['last_active_at' => now()])->saveQuietly();
        }

        $query = Conversation::query()
            ->with([
                'userOne:id,name,email,profile_pic,role,last_active_at',
                'userTwo:id,name,email,profile_pic,role,last_active_at',
                'product:id,title,slug,price,minimum_bid,list_type,images',
                'buyerRequestOffer:id,buyer_request_id,seller_id,price,status',
                'buyerRequestOffer.buyerRequest:id,title,slug,status',
                'buyerRequestOffer.buyerRequest.images',
                'messages' => fn ($q) => $q->latest()->limit(1),
            ]);

        if ($isAdminView) {
            $participantId = $request->integer('participant_id');
            if ($participantId > 0) {
                $query->where(fn ($q) => $q->where('user_one_id', $participantId)->orWhere('user_two_id', $participantId));
            }
        } else {
            $query->where(function ($q) use ($userId) {
                $q->where(fn ($sub) => $sub->where('user_one_id', $userId)->where('user_one_deleted', false))
                    ->orWhere(fn ($sub) => $sub->where('user_two_id', $userId)->where('user_two_deleted', false));
            });
        }

        $conversations = $query->orderByDesc('updated_at')->get()->map(function (Conversation $conv) use ($userId, $isAdminView) {
            $isUserOne = (int) $conv->user_one_id === $userId;
            $otherUser = $isAdminView
                ? $conv->userOne
                : ($isUserOne ? $conv->userTwo : $conv->userOne);

            $unreadCount = $isAdminView
                ? 0
                : $conv->messages()
                    ->where('sender_id', '!=', $userId)
                    ->where('is_read', false)
                    ->count();

            $lastMessage = $conv->messages->first();

            return [
                'id' => $conv->id,
                'user_one_id' => $conv->user_one_id,
                'user_two_id' => $conv->user_two_id,
                'user_one' => $conv->userOne,
                'user_two' => $conv->userTwo,
                'other_user' => $otherUser,
                'product' => $conv->product,
                'buyer_request_offer' => $conv->buyerRequestOffer,
                'is_important' => $isUserOne ? $conv->user_one_important : $conv->user_two_important,
                'unread_count' => $unreadCount,
                'last_message' => $lastMessage,
                'updated_at' => $conv->updated_at?->toIso8601String(),
            ];
        });

        return response()->json(['conversations' => $conversations]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $user = Auth::user();
        $userId = (int) $user->id;
        $role = strtolower((string) ($user->role ?? ''));
        $isAdmin = in_array($role, ['admin', 'superadmin'], true) || $user->can('chat-list');
        $isAdminView = $request->boolean('admin_view') && $isAdmin;

        $conversation = Conversation::query()
            ->with([
                'userOne:id,name,email,profile_pic,role,last_active_at',
                'userTwo:id,name,email,profile_pic,role,last_active_at',
                'product:id,title,slug,price,minimum_bid,list_type,images',
                'buyerRequestOffer:id,buyer_request_id,seller_id,price,status',
                'buyerRequestOffer.buyerRequest:id,title,slug,status',
                'buyerRequestOffer.buyerRequest.images',
            ])
            ->findOrFail($id);

        $isParticipant = (int) $conversation->user_one_id === $userId || (int) $conversation->user_two_id === $userId;
        abort_unless($isParticipant || $isAdmin, 403);

        if (! $isAdminView && $isParticipant) {
            $conversation->messages()
                ->where('sender_id', '!=', $userId)
                ->where('is_read', false)
                ->update(['is_read' => true]);
        }

        $messages = $conversation->messages()
            ->with('sender:id,name,profile_pic,role')
            ->orderBy('id')
            ->get();

        $isUserOne = (int) $conversation->user_one_id === $userId;

        return response()->json([
            'conversation' => [
                'id' => $conversation->id,
                'user_one' => $conversation->userOne,
                'user_two' => $conversation->userTwo,
                'other_user' => $isUserOne ? $conversation->userTwo : $conversation->userOne,
                'product' => $conversation->product,
                'buyer_request_offer' => $conversation->buyerRequestOffer,
                'is_important' => $isUserOne ? $conversation->user_one_important : $conversation->user_two_important,
            ],
            'messages' => $messages,
        ]);
    }

    public function initiate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'product_id' => ['nullable', 'integer', 'exists:listings,id'],
            'buyer_request_offer_id' => ['nullable', 'integer', 'exists:buyer_request_offers,id'],
        ]);

        $authId = (int) Auth::id();
        $otherId = (int) $validated['user_id'];
        $buyerRequestOfferId = isset($validated['buyer_request_offer_id']) ? (int) $validated['buyer_request_offer_id'] : null;
        $productId = $buyerRequestOfferId ? null : (isset($validated['product_id']) ? (int) $validated['product_id'] : null);

        if ($authId === $otherId) {
            return response()->json(['message' => 'You cannot chat with yourself.'], 400);
        }

        $conversation = Conversation::query()
            ->where(function ($q) use ($authId, $otherId) {
                $q->where(fn ($sub) => $sub->where('user_one_id', $authId)->where('user_two_id', $otherId))
                    ->orWhere(fn ($sub) => $sub->where('user_one_id', $otherId)->where('user_two_id', $authId));
            })
            ->when($buyerRequestOfferId, fn ($q) => $q->where('buyer_request_offer_id', $buyerRequestOfferId))
            ->when(! $buyerRequestOfferId && $productId, fn ($q) => $q->where('product_id', $productId))
            ->first();

        if (! $conversation) {
            $conversation = Conversation::create([
                'user_one_id' => $authId,
                'user_two_id' => $otherId,
                'product_id' => $productId,
                'buyer_request_offer_id' => $buyerRequestOfferId,
            ]);
        } else {
            // Restore if previously deleted by current user
            if ((int) $conversation->user_one_id === $authId && $conversation->user_one_deleted) {
                $conversation->update(['user_one_deleted' => false]);
            } elseif ((int) $conversation->user_two_id === $authId && $conversation->user_two_deleted) {
                $conversation->update(['user_two_deleted' => false]);
            }
        }

        return response()->json(['id' => $conversation->id, 'conversation' => $conversation]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'conversation_id' => ['required', 'integer', 'exists:conversations,id'],
            'body' => ['nullable', 'string', 'max:5000'],
            'attachment' => ['nullable', 'file', 'max:15360', 'mimes:jpeg,png,jpg,gif,webp,pdf,doc,docx,xls,xlsx,ppt,pptx,txt'],
        ]);

        $user = Auth::user();
        $userId = (int) $user->id;
        $role = strtolower((string) ($user->role ?? ''));
        $isAdmin = in_array($role, ['admin', 'superadmin'], true) || $user->can('chat-edit');

        $conversation = Conversation::query()->findOrFail((int) $validated['conversation_id']);
        $isParticipant = (int) $conversation->user_one_id === $userId || (int) $conversation->user_two_id === $userId;
        abort_unless($isParticipant || $isAdmin, 403);

        $body = trim((string) ($validated['body'] ?? ''));
        if ($body === '' && ! $request->hasFile('attachment')) {
            return response()->json(['message' => 'Message text or attachment is required.'], 422);
        }

        $type = 'text';
        $attachmentPath = null;

        if ($request->hasFile('attachment')) {
            [$type, $attachmentPath] = $this->storeChatAttachment($request->file('attachment'));
        }

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'sender_id' => $userId,
            'body' => $body !== '' ? $body : null,
            'type' => $type,
            'attachment_path' => $attachmentPath,
            'is_read' => false,
        ]);

        // Un-delete conversation for both participants when a new message arrives
        $conversation->forceFill([
            'user_one_deleted' => false,
            'user_two_deleted' => false,
            'updated_at' => now(),
        ])->save();

        $message->load('sender:id,name,profile_pic,role');

        try {
            broadcast(new MessageSent($message))->toOthers();
        } catch (\Throwable $e) {
            Log::debug('Chat broadcast skipped', ['error' => $e->getMessage()]);
        }

        return response()->json(['message' => $message], 201);
    }

    public function deleteConversation(int $id): JsonResponse
    {
        $userId = (int) Auth::id();
        $conversation = Conversation::query()->findOrFail($id);

        if ((int) $conversation->user_one_id === $userId) {
            $conversation->update(['user_one_deleted' => true]);
        } elseif ((int) $conversation->user_two_id === $userId) {
            $conversation->update(['user_two_deleted' => true]);
        } else {
            abort(403);
        }

        return response()->json(['deleted' => true]);
    }

    public function toggleImportant(int $id): JsonResponse
    {
        $userId = (int) Auth::id();
        $conversation = Conversation::query()->findOrFail($id);

        if ((int) $conversation->user_one_id === $userId) {
            $conversation->update(['user_one_important' => ! $conversation->user_one_important]);
            $important = $conversation->user_one_important;
        } elseif ((int) $conversation->user_two_id === $userId) {
            $conversation->update(['user_two_important' => ! $conversation->user_two_important]);
            $important = $conversation->user_two_important;
        } else {
            abort(403);
        }

        return response()->json(['is_important' => (bool) $important]);
    }

    /**
     * @return array{0: string, 1: string}
     */
    protected function storeChatAttachment(UploadedFile $file): array
    {
        $mime = (string) $file->getMimeType();
        $ext = strtolower($file->getClientOriginalExtension());
        $baseName = time().'_'.Str::random(10);

        if (str_starts_with($mime, 'image/')) {
            $dir = public_path('assets/images/chat');
            if (! is_dir($dir)) {
                mkdir($dir, 0755, true);
            }

            if ($ext !== 'gif' && function_exists('imagewebp')) {
                $realPath = $file->getRealPath();
                $source = match ($ext) {
                    'jpg', 'jpeg' => @imagecreatefromjpeg($realPath),
                    'png' => @imagecreatefrompng($realPath),
                    'webp' => @imagecreatefromwebp($realPath),
                    default => false,
                };
                if ($source) {
                    $w = imagesx($source);
                    $h = imagesy($source);
                    if ($w > 1600 && $h > 0) {
                        $nh = (int) round(($h / $w) * 1600);
                        $resized = imagecreatetruecolor(1600, $nh);
                        imagealphablending($resized, false);
                        imagesavealpha($resized, true);
                        imagecopyresampled($resized, $source, 0, 0, 0, 0, 1600, $nh, $w, $h);
                        imagedestroy($source);
                        $source = $resized;
                    } else {
                        imagepalettetotruecolor($source);
                        imagealphablending($source, true);
                        imagesavealpha($source, true);
                    }
                    $webpName = $baseName.'.webp';
                    if (@imagewebp($source, $dir.DIRECTORY_SEPARATOR.$webpName, 82)) {
                        imagedestroy($source);

                        return ['image', '/assets/images/chat/'.$webpName];
                    }
                    imagedestroy($source);
                }
            }

            $filename = $baseName.'.'.$ext;
            $file->move($dir, $filename);

            return ['image', '/assets/images/chat/'.$filename];
        }

        $dir = public_path('assets/files/chat');
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
        $filename = $baseName.'.'.$ext;
        $file->move($dir, $filename);

        return ['file', '/assets/files/chat/'.$filename];
    }
}

