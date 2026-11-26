import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal, X, ArrowRight } from 'lucide-react';
import { productApi } from '../api/productApi';
import { Product } from '../types/product';
import { ProductGrid } from '../components/product/ProductGrid';

type SortOption = 'featured' | 'price-asc' | 'price-desc';
type PriceFilter = 'all' | 'under-50' | '50-150' | 'over-150';

export const HomePage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('all');

  useEffect(() => {
    document.title = 'Kinetic Goods — Shop Tech & Lifestyle Essentials';
    productApi
      .getActiveProducts()
      .then(setProducts)
      .catch((err) => console.error('Failed to load products', err))
      .finally(() => setIsLoading(false));
  }, []);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSortBy('featured');
    setPriceFilter('all');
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

  const hasActiveFilters =
    searchQuery.trim() !== '' || priceFilter !== 'all' || sortBy !== 'featured';

  return (
    <div className="space-y-6 pb-16">
      {/* Compact Storefront Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-[#141413]">
            Shop All Essentials
          </h1>
          <p className="text-sm text-[#57534E] mt-0.5">
            In-stock tech, desk gear, and everyday carry ready for instant dispatch.
          </p>
        </div>

        <div className="flex items-center gap-4">
          {!isLoading && (
            <span className="text-xs font-semibold text-[#57534E] tabular-nums">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
            </span>
          )}
          <Link
            to="/products"
            className="text-xs font-semibold text-[#166534] hover:text-[#14532D] inline-flex items-center gap-1"
          >
            <span>Full Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Filter, Search & Sort Controls */}
      <div className="bg-white p-4 rounded-2xl border border-[#E6E2D8] space-y-3">
        <div className="flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
            <input
              type="search"
              placeholder="Filter products by name or keyword..."
              aria-label="Filter products"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413] placeholder:text-[#78716C] focus:border-[#166534] transition"
            />
          </div>

          <div className="flex items-center gap-2 justify-end">
            <SlidersHorizontal className="w-4 h-4 text-[#78716C] shrink-0" />
            <label htmlFor="home-sort-select" className="sr-only">
              Sort products
            </label>
            <select
              id="home-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="text-sm font-medium border border-[#E6E2D8] rounded-xl px-3.5 py-2 bg-[#F7F5F0] text-[#141413] focus:border-[#166534]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Price Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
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
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Immediate Shoppable Product Grid */}
      <ProductGrid
        products={filteredProducts}
        isLoading={isLoading}
        onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
      />
    </div>
  );
};
