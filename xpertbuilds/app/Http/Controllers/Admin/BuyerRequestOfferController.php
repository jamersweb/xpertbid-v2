<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BuyerRequestOffer;
use Illuminate\Http\Request;
use Inertia\Inertia;

class BuyerRequestOfferController extends Controller
{
    public function index(Request $request)
    {
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        $offers = BuyerRequestOffer::query()
            ->with([
                'buyerRequest:id,title,slug,status',
                'seller:id,name,email,phone',
            ])
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('message', 'like', "%{$search}%")
                        ->orWhereHas('buyerRequest', fn ($rq) => $rq->where('title', 'like', "%{$search}%"))
                        ->orWhereHas('seller', fn ($sq) => $sq->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
                });
            })
            ->when($status !== '', fn ($q) => $q->where('status', $status))
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Admin/BuyerRequestOffers/Index', [
            'offers' => $offers,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }
}

