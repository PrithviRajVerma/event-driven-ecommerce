import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { productApi } from '../api/productApi';
import { Product } from '../types/product';
import { ProductGrid } from '../components/product/ProductGrid';

type SortOption = 'featured' | 'price-asc' | 'price-desc';
type PriceFilter = 'all' | 'under-50' | '50-150' | 'over-150';

export const ProductsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const initialQuery = searchParams.get('q') || '';
  const initialSort = (searchParams.get('sort') as SortOption) || 'featured';
  const initialMaxPrice = searchParams.get('maxPrice');

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [priceFilter, setPriceFilter] = useState<PriceFilter>(
    initialMaxPrice === '75' || initialMaxPrice === '50' ? 'under-50' : 'all'
  );

  useEffect(() => {
    document.title = 'Shop All Products | Kinetic Goods';
    productApi
      .getActiveProducts()
      .then(setProducts)
      .catch((err) => console.error('Failed to load products', err))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    setSearchQuery(searchParams.get('q') || '');
    const sortParam = searchParams.get('sort') as SortOption | null;
    if (sortParam && ['featured', 'price-asc', 'price-desc'].includes(sortParam)) {
      setSortBy(sortParam);
    }
  }, [searchParams]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSortBy('featured');
    setPriceFilter('all');
    setSearchParams({});
  };

  const filteredProducts = products
    .filter((p) => {
      const matchesSearch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description?.toLowerCase().includes(searchQuery.toLowerCase());

      const price = Number(p.price);
      const matchesPrice =
        priceFilter === 'all' ||
        (priceFilter === 'under-50' && price < 50) ||
        (priceFilter === '50-150' && price >= 50 && price <= 150) ||
        (priceFilter === 'over-150' && price > 150);

      return matchesSearch && matchesPrice;
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return Number(a.price) - Number(b.price);
      if (sortBy === 'price-desc') return Number(b.price) - Number(a.price);
      return 0;
    });

  const hasActiveFilters = searchQuery.trim() !== '' || priceFilter !== 'all' || sortBy !== 'featured';

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-[#141413]">
            All Products
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            Curated tech, workspace tools, and everyday carry ready for dispatch.
          </p>
        </div>
        {!isLoading && (
          <span className="text-xs font-semibold text-[#57534E] tabular-nums">
            Showing {filteredProducts.length} of {products.length} items
          </span>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#E6E2D8] space-y-4">
        <div className="flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
            <input
              type="search"
              placeholder="Search by name or keyword..."
              aria-label="Filter products by keyword"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413] placeholder:text-[#78716C] focus:border-[#166534] transition"
            />
          </div>

          <div className="flex items-center gap-3 justify-between md:justify-end">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#78716C] shrink-0" />
              <label htmlFor="sort-select" className="sr-only">
                Sort products
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="text-sm font-medium border border-[#E6E2D8] rounded-xl px-3.5 py-2.5 bg-[#F7F5F0] text-[#141413] focus:border-[#166534]"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Price Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {[
            { id: 'all', label: 'All Prices' },
            { id: 'under-50', label: 'Under $50' },
            { id: '50-150', label: '$50 – $150' },
            { id: 'over-150', label: '$150+' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setPriceFilter(pill.id as PriceFilter)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                priceFilter === pill.id
                  ? 'bg-[#141413] text-[#F7F5F0]'
                  : 'bg-[#EFECE6] text-[#57534E] hover:text-[#141413]'
              }`}
            >
              {pill.label}
            </button>
          ))}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 transition ml-auto"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      <ProductGrid
        products={filteredProducts}
        isLoading={isLoading}
        onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
      />
    </div>
  );
};
