<?php

namespace Tests\Feature;

use App\Models\AuctionCategory;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class MainSiteVerticalExclusionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Ensure SQLite test schema includes production auction_categories columns.
        if (! Schema::hasColumn('auction_categories', 'slug')) {
            Schema::table('auction_categories', function (Blueprint $table) {
                $table->string('slug')->nullable()->after('name');
            });
        }

        if (! Schema::hasColumn('auction_categories', 'sub_category_id')) {
            Schema::table('auction_categories', function (Blueprint $table) {
                $table->unsignedBigInteger('sub_category_id')->nullable()->after('parent_id');
            });
        }
    }

    protected function createRootCategory(string $name, string $slug): AuctionCategory
    {
        $id = DB::table('auction_categories')->insertGetId([
            'name' => $name,
            'slug' => $slug,
            'parent_id' => null,
            'sub_category_id' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return AuctionCategory::query()->findOrFail($id);
    }

    protected function createActiveListing(
        User $seller,
        AuctionCategory $category,
        string $title,
        ?string $featuredName = null
    ): Listing {
        return Listing::create([
            'user_id' => $seller->id,
            'category_id' => $category->id,
            'listing_type' => 'normal',
            'title' => $title,
            'status' => 'active',
            'featured_name' => $featuredName,
            'listing_data' => [
                'price' => 5000,
            ],
        ]);
    }

    public function test_home_and_marketplace_hide_property_renovation_and_builder_listings_and_sections(): void
    {
        $seller = User::factory()->create(['email_verified_at' => now()]);

        $electronics = $this->createRootCategory('Electronics', 'electronics');
        $properties = $this->createRootCategory('Properties', 'properties');
        $renovation = $this->createRootCategory('Home Renovation', 'home-renovation');
        $builder = $this->createRootCategory('Home Builder', 'home-builder');

        config([
            'property.root_category_id' => $properties->id,
            'property.frontend_url' => 'https://property.example.test',
            'property.hide_listings_from_main_site' => true,
            'renovation.root_category_id' => $renovation->id,
            'renovation.builder_root_category_id' => $builder->id,
            'renovation.frontend_url' => 'https://builds.example.test',
            'renovation.hide_listings_from_main_site' => true,
        ]);

        // Create 3+ listings per category so Home category sections would trigger if not excluded.
        $this->createActiveListing($seller, $electronics, 'Laptop Showcase 1', 'home_featured');
        $this->createActiveListing($seller, $electronics, 'Laptop Showcase 2');
        $this->createActiveListing($seller, $electronics, 'Laptop Showcase 3');

        $propertyListing = $this->createActiveListing($seller, $properties, 'Luxury Villa', 'home_featured');
        $this->createActiveListing($seller, $properties, 'Corner Plot');
        $this->createActiveListing($seller, $properties, 'Apartment Unit');

        $renovationListing = $this->createActiveListing($seller, $renovation, 'Kitchen Remodel', 'home_featured');
        $this->createActiveListing($seller, $renovation, 'Ceiling Design');
        $this->createActiveListing($seller, $renovation, 'Bathroom Tiling');

        $builderListing = $this->createActiveListing($seller, $builder, 'Grey Structure Package', 'home_featured');
        $this->createActiveListing($seller, $builder, 'Turnkey Construction');
        $this->createActiveListing($seller, $builder, 'Cement & Steel');

        // 1. Home page: only Electronics appears in featuredAuctions and categorySections.
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Home')
                ->where('featuredAuctions', function ($items) {
                    $titles = collect($items)->pluck('title')->all();
                    $this->assertSame(['Laptop Showcase 1'], $titles);
                    return true;
                })
                ->where('categorySections', function ($sections) use ($electronics) {
                    $categoryIds = collect($sections)->map(fn ($s) => data_get($s, 'category.id'))->all();
                    $this->assertSame([$electronics->id], $categoryIds);
                    return true;
                })
            );

        // 2. Marketplace page: excludes Property, Renovation, and Builder listings.
        $this->get('/marketplace?type=normal')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Marketplace/Index')
                ->where('products.data', function ($items) {
                    $titles = collect($items)->pluck('title')->all();
                    return count($titles) === 3
                        && !in_array('Luxury Villa', $titles, true)
                        && !in_array('Kitchen Remodel', $titles, true)
                        && !in_array('Grey Structure Package', $titles, true);
                })
            );

        // 3. Direct Marketplace category URLs redirect to external frontends.
        $this->get('/marketplace/properties')
            ->assertRedirect('https://property.example.test/properties');

        $this->get('/marketplace/home-renovation')
            ->assertRedirect('https://builds.example.test/properties?type=home-renovation');

        $this->get('/marketplace/home-builder')
            ->assertRedirect('https://builds.example.test/properties?type=home-builder');

        // 4. Direct /product/{slug} URLs redirect to external frontends.
        $this->get('/product/' . $propertyListing->slug)
            ->assertRedirect('https://property.example.test/properties/' . $propertyListing->slug);

        $this->get('/product/' . $renovationListing->slug)
            ->assertRedirect('https://builds.example.test/properties/' . $renovationListing->slug);

        $this->get('/product/' . $builderListing->slug)
            ->assertRedirect('https://builds.example.test/properties/' . $builderListing->slug);
    }
}
