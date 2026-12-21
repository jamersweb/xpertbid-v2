<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Mail\OrderPaymentStatusMail;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        $orders = Order::query()
            ->with(['user:id,name,email', 'items.listing:id,title,slug'])
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('order_number', 'like', "%{$search}%")
                        ->orWhere('billing_name', 'like', "%{$search}%")
                        ->orWhere('billing_email', 'like', "%{$search}%");
                });
            })
            ->when($status !== '' && $status !== 'all', fn ($q) => $q->where('status', $status))
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/Orders/Index', [
            'orders' => $orders,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }

    public function show(int $id)
    {
        $order = Order::query()
            ->with([
                'user:id,name,email,phone,profile_pic,address,city,state,country',
                'items.listing:id,user_id,title,slug,images,list_type',
                'items.listing.user:id,name,email,phone,profile_pic,address,city,state,country',
            ])
            ->findOrFail($id);

        return Inertia::render('Admin/Orders/Show', [
            'order' => $order,
        ]);
    }

    public function updateStatus(Request $request, int $id)
    {
        $validated = $request->validate([
            'status' => ['required', 'in:pending,processing,completed,cancelled'],
            'payment_status' => ['nullable', 'in:pending,paid,approved,declined,failed'],
        ]);

        $order = Order::findOrFail($id);
        $order->status = $validated['status'];
        if (! empty($validated['payment_status'])) {
            $order->payment_status = $validated['payment_status'];
        }
        $order->save();

        if ($order->billing_email) {
            $trackUrl = route('orders.show', [
                'orderNumber' => $order->order_number,
                'token' => $order->guest_token,
            ]);
            try {
                Mail::to($order->billing_email)->send(new OrderPaymentStatusMail($order, $trackUrl));
            } catch (\Throwable $e) {
                Log::warning('OrderPaymentStatusMail failed', ['order_id' => $order->id, 'error' => $e->getMessage()]);
            }
        }

        return redirect()->back()->with('success', 'Order status updated.');
    }

    public function export(Request $request): StreamedResponse
    {
        $status = trim((string) $request->input('status', ''));

        $orders = Order::query()
            ->withCount('items')
            ->when($status !== '' && $status !== 'all', fn ($q) => $q->where('status', $status))
            ->latest('id')
            ->get();

        return response()->streamDownload(function () use ($orders) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Order #', 'Customer', 'Email', 'Phone', 'City', 'Country', 'Items', 'Total (PKR)', 'Payment Method', 'Payment Status', 'Order Status', 'Created At']);
            foreach ($orders as $order) {
                fputcsv($out, [
                    $order->order_number,
                    $order->billing_name,
                    $order->billing_email,
                    $order->billing_phone,
                    $order->billing_city,
                    $order->billing_country,
                    $order->items_count,
                    $order->total,
                    $order->payment_method,
                    $order->payment_status,
                    $order->status,
                    $order->created_at?->toDateTimeString() ?? '-',
                ]);
            }
            fclose($out);
        }, 'orders_' . date('Ymd_His') . '.csv', ['Content-Type' => 'text/csv']);
    }
}

