<?php

namespace App\Services;

use App\Models\BuyerRequest;
use App\Models\BuyerRequestImage;
use App\Models\BuyerRequestOffer;
use App\Models\SellerBuyerRequestPreference;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class BuyerRequestService
{
    public function __construct(
        private readonly BuyerRequestAlertSender $alertSender
    ) {}

    public function createRequest(User $buyer, array $data, array $images = []): BuyerRequest
    {
        $buyerRequest = DB::transaction(function () use ($buyer, $data, $images) {
            $requestModel = BuyerRequest::create([
                'user_id' => $buyer->id,
                'title' => $data['title'],
                'description' => $data['description'] ?? null,
                'category_id' => $data['category_id'],
                'sub_category_id' => $data['sub_category_id'] ?? null,
                'child_category_id' => $data['child_category_id'] ?? null,
                'location_label' => $data['location_label'] ?? null,
                'country' => $data['country'] ?? null,
                'state' => $data['state'] ?? null,
                'city' => $data['city'] ?? null,
                'budget' => isset($data['budget']) && $data['budget'] !== '' ? (float) $data['budget'] : null,
                'latitude' => $data['latitude'] ?? null,
                'longitude' => $data['longitude'] ?? null,
                'status' => BuyerRequest::STATUS_OPEN,
            ]);

            $this->storeImages($requestModel, $images);

            return $requestModel;
        });

        $this->notifyMatchedSellers($buyerRequest);

        return $buyerRequest->fresh(['category', 'subCategory', 'childCategory', 'images']);
    }

    public function updateRequest(BuyerRequest $buyerRequest, array $data, array $newImages = [], array $removeImageIds = []): BuyerRequest
    {
        if ($buyerRequest->status === BuyerRequest::STATUS_FULFILLED) {
            throw ValidationException::withMessages([
                'status' => 'Fulfilled requests cannot be edited.',
            ]);
        }

        return DB::transaction(function () use ($buyerRequest, $data, $newImages, $removeImageIds) {
            $buyerRequest->update([
                'title' => $data['title'],
                'description' => $data['description'] ?? null,
                'category_id' => $data['category_id'],
                'sub_category_id' => $data['sub_category_id'] ?? null,
                'child_category_id' => $data['child_category_id'] ?? null,
                'location_label' => $data['location_label'] ?? null,
                'country' => $data['country'] ?? null,
                'state' => $data['state'] ?? null,
                'city' => $data['city'] ?? null,
                'budget' => isset($data['budget']) && $data['budget'] !== '' ? (float) $data['budget'] : null,
                'latitude' => $data['latitude'] ?? null,
                'longitude' => $data['longitude'] ?? null,
            ]);

            if (! empty($removeImageIds)) {
                $toRemove = $buyerRequest->images()->whereIn('id', $removeImageIds)->get();
                foreach ($toRemove as $img) {
                    $fullPath = public_path(ltrim((string) $img->path, '/'));
                    if (File::exists($fullPath)) {
                        File::delete($fullPath);
                    }
                    $img->delete();
                }
            }

            $existingCount = $buyerRequest->images()->count();
            $allowed = max(0, 8 - $existingCount);
            if ($allowed > 0 && ! empty($newImages)) {
                $this->storeImages($buyerRequest, array_slice($newImages, 0, $allowed), $existingCount);
            }

            return $buyerRequest->fresh(['category', 'subCategory', 'childCategory', 'images']);
        });
    }

    public function closeRequest(BuyerRequest $buyerRequest): BuyerRequest
    {
        if (! $buyerRequest->isOpen()) {
            throw ValidationException::withMessages([
                'status' => 'Only open buyer requests can be closed.',
            ]);
        }

        DB::transaction(function () use ($buyerRequest) {
            $buyerRequest->update([
                'status' => BuyerRequest::STATUS_CLOSED,
                'closed_at' => now(),
            ]);

            $pendingOffers = $buyerRequest->offers()
                ->where('status', BuyerRequestOffer::STATUS_PENDING)
                ->with('seller')
                ->get();

            foreach ($pendingOffers as $offer) {
                if ($offer->seller) {
                    $this->alertSender->send(
                        $offer->seller,
                        $buyerRequest,
                        'request_closed',
                        "Buyer Request Closed: {$buyerRequest->title}",
                        "The buyer closed the request \"{$buyerRequest->title}\".",
                        route('buyer-requests.show', $buyerRequest->slug)
                    );
                }
            }
        });

        return $buyerRequest->fresh();
    }

    public function submitOffer(User $seller, BuyerRequest $buyerRequest, array $data): BuyerRequestOffer
    {
        if ((int) $buyerRequest->user_id === (int) $seller->id) {
            throw ValidationException::withMessages([
                'seller' => 'You cannot submit an offer on your own buyer request.',
            ]);
        }

        if (! $buyerRequest->isOpen()) {
            throw ValidationException::withMessages([
                'status' => 'This buyer request is no longer accepting offers.',
            ]);
        }

        $existing = $buyerRequest->offers()
            ->where('seller_id', $seller->id)
            ->whereIn('status', [BuyerRequestOffer::STATUS_PENDING, BuyerRequestOffer::STATUS_ACCEPTED])
            ->first();

        if ($existing) {
            if ($existing->status === BuyerRequestOffer::STATUS_ACCEPTED) {
                throw ValidationException::withMessages([
                    'offer' => 'Your offer has already been accepted.',
                ]);
            }

            return $this->updateOffer($existing, $data);
        }

        $offer = BuyerRequestOffer::create([
            'buyer_request_id' => $buyerRequest->id,
            'seller_id' => $seller->id,
            'price' => (float) $data['price'],
            'message' => $data['message'] ?? null,
            'status' => BuyerRequestOffer::STATUS_PENDING,
        ]);

        $buyerRequest->loadMissing('user');
        if ($buyerRequest->user) {
            $formattedPrice = number_format((float) $offer->price) . ' PKR';
            $this->alertSender->send(
                $buyerRequest->user,
                $buyerRequest,
                'offer_received',
                "New Offer Received on \"{$buyerRequest->title}\"",
                "{$seller->name} submitted an offer of {$formattedPrice} on your request \"{$buyerRequest->title}\".",
                route('buyer-requests.show', $buyerRequest->slug)
            );
        }

        return $offer;
    }

    public function updateOffer(BuyerRequestOffer $offer, array $data): BuyerRequestOffer
    {
        $offer->loadMissing(['buyerRequest.user', 'seller']);
        $buyerRequest = $offer->buyerRequest;

        if (! $buyerRequest || ! $buyerRequest->isOpen()) {
            throw ValidationException::withMessages([
                'status' => 'This buyer request is closed.',
            ]);
        }

        if ($offer->status !== BuyerRequestOffer::STATUS_PENDING) {
            throw ValidationException::withMessages([
                'status' => 'Only pending offers can be updated.',
            ]);
        }

        $offer->update([
            'price' => (float) $data['price'],
            'message' => $data['message'] ?? null,
        ]);

        if ($buyerRequest->user && $offer->seller) {
            $formattedPrice = number_format((float) $offer->price) . ' PKR';
            $this->alertSender->send(
                $buyerRequest->user,
                $buyerRequest,
                'offer_updated',
                "Offer Updated on \"{$buyerRequest->title}\"",
                "{$offer->seller->name} updated their offer to {$formattedPrice} on \"{$buyerRequest->title}\".",
                route('buyer-requests.show', $buyerRequest->slug)
            );
        }

        return $offer->fresh();
    }

    public function withdrawOffer(BuyerRequestOffer $offer): void
    {
        $offer->loadMissing(['buyerRequest.user', 'seller']);
        $buyerRequest = $offer->buyerRequest;

        if ($offer->status !== BuyerRequestOffer::STATUS_PENDING) {
            throw ValidationException::withMessages([
                'status' => 'Only pending offers can be withdrawn.',
            ]);
        }

        $offer->update(['status' => BuyerRequestOffer::STATUS_WITHDRAWN]);
        $offer->delete();

        if ($buyerRequest?->user && $offer->seller) {
            $this->alertSender->send(
                $buyerRequest->user,
                $buyerRequest,
                'offer_withdrawn',
                "Offer Withdrawn on \"{$buyerRequest->title}\"",
                "{$offer->seller->name} withdrew their offer on \"{$buyerRequest->title}\".",
                route('buyer-requests.show', $buyerRequest->slug)
            );
        }
    }

    public function acceptOffer(BuyerRequest $buyerRequest, BuyerRequestOffer $offer): BuyerRequest
    {
        if (! $buyerRequest->isOpen()) {
            throw ValidationException::withMessages([
                'status' => 'This buyer request is no longer open.',
            ]);
        }

        if ($offer->status !== BuyerRequestOffer::STATUS_PENDING) {
            throw ValidationException::withMessages([
                'offer' => 'Only pending offers can be accepted.',
            ]);
        }

        DB::transaction(function () use ($buyerRequest, $offer) {
            $offer->update(['status' => BuyerRequestOffer::STATUS_ACCEPTED]);

            $otherPending = $buyerRequest->offers()
                ->where('id', '!=', $offer->id)
                ->where('status', BuyerRequestOffer::STATUS_PENDING)
                ->with('seller')
                ->get();

            foreach ($otherPending as $other) {
                $other->update(['status' => BuyerRequestOffer::STATUS_REJECTED]);
                if ($other->seller) {
                    $this->alertSender->send(
                        $other->seller,
                        $buyerRequest,
                        'offer_rejected',
                        "Offer Update on \"{$buyerRequest->title}\"",
                        "Another offer was accepted for \"{$buyerRequest->title}\".",
                        route('buyer-requests.show', $buyerRequest->slug)
                    );
                }
            }

            $buyerRequest->update([
                'status' => BuyerRequest::STATUS_FULFILLED,
                'accepted_offer_id' => $offer->id,
                'closed_at' => now(),
            ]);

            $offer->loadMissing('seller');
            if ($offer->seller) {
                $formattedPrice = number_format((float) $offer->price) . ' PKR';
                $this->alertSender->send(
                    $offer->seller,
                    $buyerRequest,
                    'offer_accepted',
                    "Offer Accepted! \"{$buyerRequest->title}\"",
                    "Congratulations! Your offer of {$formattedPrice} for \"{$buyerRequest->title}\" has been accepted.",
                    route('buyer-requests.show', $buyerRequest->slug)
                );
            }
        });

        return $buyerRequest->fresh(['acceptedOffer.seller']);
    }

    public function rejectOffer(BuyerRequest $buyerRequest, BuyerRequestOffer $offer): BuyerRequestOffer
    {
        if ($offer->status !== BuyerRequestOffer::STATUS_PENDING) {
            throw ValidationException::withMessages([
                'offer' => 'Only pending offers can be rejected.',
            ]);
        }

        $offer->update(['status' => BuyerRequestOffer::STATUS_REJECTED]);
        $offer->loadMissing('seller');

        if ($offer->seller) {
            $this->alertSender->send(
                $offer->seller,
                $buyerRequest,
                'offer_rejected',
                "Offer Declined on \"{$buyerRequest->title}\"",
                "Your offer on \"{$buyerRequest->title}\" was declined by the buyer.",
                route('buyer-requests.show', $buyerRequest->slug)
            );
        }

        return $offer->fresh();
    }

    public function saveSellerPreferences(User $seller, array $categoryIds, array $locations): SellerBuyerRequestPreference
    {
        return DB::transaction(function () use ($seller, $categoryIds, $locations) {
            $preference = SellerBuyerRequestPreference::firstOrCreate(['user_id' => $seller->id]);
            $preference->categories()->sync(array_values(array_unique(array_map('intval', $categoryIds))));
            $preference->locations()->delete();

            foreach ($locations as $loc) {
                if (empty($loc['location_label'])) {
                    continue;
                }
                $preference->locations()->create([
                    'location_label' => $loc['location_label'],
                    'country' => $loc['country'] ?? null,
                    'state' => $loc['state'] ?? null,
                    'city' => $loc['city'] ?? null,
                    'latitude' => $loc['latitude'] ?? null,
                    'longitude' => $loc['longitude'] ?? null,
                ]);
            }

            return $preference->load(['categories', 'locations']);
        });
    }

    public function openRequestsForBrowse(?User $viewer = null): Collection
    {
        return BuyerRequest::query()
            ->where('status', BuyerRequest::STATUS_OPEN)
            ->with([
                'user:id,name,profile_pic',
                'category:id,name,slug',
                'subCategory:id,name,slug',
                'childCategory:id,name,slug',
                'images',
            ])
            ->withCount('offers')
            ->latest('id')
            ->get()
            ->map(function (BuyerRequest $req) use ($viewer) {
                $myOffer = $viewer
                    ? $req->offers()->where('seller_id', $viewer->id)->latest('id')->first()
                    : null;

                return [
                    'id' => $req->id,
                    'user_id' => $req->user_id,
                    'title' => $req->title,
                    'slug' => $req->slug,
                    'description' => $req->description,
                    'budget' => $req->budget,
                    'country' => $req->country,
                    'city' => $req->city,
                    'status' => $req->status,
                    'created_at' => $req->created_at?->toIso8601String(),
                    'offers_count' => (int) ($req->offers_count ?? 0),
                    'user' => $req->user,
                    'category' => $req->category,
                    'sub_category' => $req->subCategory,
                    'child_category' => $req->childCategory,
                    'images' => $req->images,
                    'my_offer' => $myOffer,
                ];
            });
    }

    protected function notifyMatchedSellers(BuyerRequest $buyerRequest): void
    {
        if (! $buyerRequest->category_id) {
            return;
        }

        $preferences = SellerBuyerRequestPreference::query()
            ->where('user_id', '!=', $buyerRequest->user_id)
            ->whereHas('categories', fn ($q) => $q->where('categories.id', $buyerRequest->category_id))
            ->with(['user', 'locations'])
            ->get();

        $reqCity = strtolower(trim((string) ($buyerRequest->city ?? '')));
        $reqState = strtolower(trim((string) ($buyerRequest->state ?? '')));
        $reqCountry = strtolower(trim((string) ($buyerRequest->country ?? '')));

        foreach ($preferences as $pref) {
            if (! $pref->user) {
                continue;
            }

            // If seller has saved locations, require city/state/country match; if no locations saved, match any location
            $locations = $pref->locations;
            if ($locations->isNotEmpty()) {
                $matchedLocation = $locations->contains(function ($loc) use ($reqCity, $reqState, $reqCountry) {
                    $c = strtolower(trim((string) ($loc->city ?? '')));
                    $s = strtolower(trim((string) ($loc->state ?? '')));
                    $co = strtolower(trim((string) ($loc->country ?? '')));

                    return ($c !== '' && $reqCity !== '' && $c === $reqCity)
                        || ($s !== '' && $reqState !== '' && $s === $reqState)
                        || ($co !== '' && $reqCountry !== '' && $co === $reqCountry);
                });

                if (! $matchedLocation) {
                    continue;
                }
            }

            $locText = collect([$buyerRequest->city, $buyerRequest->country])->filter()->implode(', ');
            $this->alertSender->send(
                $pref->user,
                $buyerRequest,
                'matched_request',
                "New Buyer Request Matching Your Preferences: {$buyerRequest->title}",
                "A buyer posted \"{$buyerRequest->title}\"" . ($locText ? " in {$locText}" : '') . '. Submit your offer now!',
                route('buyer-requests.show', $buyerRequest->slug)
            );
        }
    }

    protected function storeImages(BuyerRequest $buyerRequest, array $files, int $startOrder = 0): void
    {
        $targetDir = public_path('assets/images/buyer_requests');
        if (! File::exists($targetDir)) {
            File::makeDirectory($targetDir, 0755, true);
        }

        $order = $startOrder;
        foreach ($files as $file) {
            if (! $file instanceof UploadedFile) {
                continue;
            }
            $relativePath = $this->saveAsWebpOrOriginal($file, $targetDir);
            BuyerRequestImage::create([
                'buyer_request_id' => $buyerRequest->id,
                'path' => $relativePath,
                'sort_order' => $order++,
            ]);
        }
    }

    protected function saveAsWebpOrOriginal(UploadedFile $file, string $targetDir): string
    {
        $baseName = 'br_' . time() . '_' . Str::random(8);

        if (function_exists('imagecreatefromstring') && function_exists('imagewebp')) {
            $raw = @file_get_contents($file->getRealPath());
            $src = $raw ? @imagecreatefromstring($raw) : false;
            if ($src) {
                $width = imagesx($src);
                $height = imagesy($src);
                $maxDim = 1800;
                $target = $src;

                if ($width > $maxDim || $height > $maxDim) {
                    $scale = min($maxDim / $width, $maxDim / $height);
                    $newW = max(1, (int) round($width * $scale));
                    $newH = max(1, (int) round($height * $scale));
                    $resized = imagecreatetruecolor($newW, $newH);
                    imagealphablending($resized, false);
                    imagesavealpha($resized, true);
                    imagecopyresampled($resized, $src, 0, 0, 0, 0, $newW, $newH, $width, $height);
                    imagedestroy($src);
                    $target = $resized;
                }

                $filename = $baseName . '.webp';
                imagewebp($target, $targetDir . DIRECTORY_SEPARATOR . $filename, 82);
                imagedestroy($target);

                return 'assets/images/buyer_requests/' . $filename;
            }
        }

        $ext = strtolower($file->getClientOriginalExtension() ?: 'jpg');
        $filename = $baseName . '.' . $ext;
        $file->move($targetDir, $filename);

        return 'assets/images/buyer_requests/' . $filename;
    }
}

