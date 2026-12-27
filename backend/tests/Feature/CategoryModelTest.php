<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CategoryModelTest extends TestCase
{
    use RefreshDatabase;

    public function test_category_supports_nested_parent_and_children_relationships(): void
    {
        $parent = Category::factory()->create([
            'name' => 'Electronics',
            'slug' => 'electronics',
        ]);

        $child = Category::factory()->create([
            'name' => 'Laptops',
            'slug' => 'laptops',
            'parent_id' => $parent->id,
        ]);

        $this->assertTrue($child->parent->is($parent));
        $this->assertCount(1, $parent->children);
        $this->assertTrue($parent->children->first()->is($child));
    }

    public function test_category_and_product_relationship(): void
    {
        $category = Category::factory()->create();
        $product = Product::factory()->create([
            'category_id' => $category->id,
        ]);

        $this->assertTrue($product->category->is($category));
        $this->assertCount(1, $category->products);
        $this->assertTrue($category->products->first()->is($product));
    }

    public function test_deleting_category_nullifies_product_and_child_references(): void
    {
        $parent = Category::factory()->create();
        $child = Category::factory()->create(['parent_id' => $parent->id]);
        $product = Product::factory()->create(['category_id' => $parent->id]);

        $parent->delete();

        $this->assertNull($child->fresh()->parent_id);
        $this->assertNull($product->fresh()->category_id);
    }

    public function test_category_slug_must_be_unique(): void
    {
        Category::factory()->create(['slug' => 'unique-slug']);

        $this->expectException(QueryException::class);

        Category::factory()->create(['slug' => 'unique-slug']);
    }
}
