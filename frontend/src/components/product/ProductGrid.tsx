import React from 'react';
import { Product } from '../../types/product';
import { ProductCard } from './ProductCard';
import { PackageX } from 'lucide-react';

interface ProductGridProps {
  products: Product[];
  isLoading?: boolean;
  onResetFilters?: () => void;
}

export const ProductGrid: React.FC<ProductGridProps> = ({
  products,
  isLoading = false,
  onResetFilters,
}) => {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-[#E6E2D8] overflow-hidden animate-pulse">
            <div className="aspect-[4/3] bg-[#EFECE6]" />
            <div className="p-5 space-y-3">
              <div className="h-4 bg-[#EFECE6] rounded w-3/4" />
              <div className="h-3 bg-[#EFECE6] rounded w-full" />
              <div className="h-3 bg-[#EFECE6] rounded w-2/3" />
              <div className="pt-3 flex items-center justify-between">
                <div className="h-5 bg-[#EFECE6] rounded w-16" />
                <div className="h-8 bg-[#EFECE6] rounded-full w-24" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="text-center py-16 px-6 bg-white rounded-2xl border border-dashed border-[#E6E2D8]">
        <div className="w-12 h-12 rounded-2xl bg-[#EFECE6] flex items-center justify-center mx-auto mb-3">
          <PackageX className="w-6 h-6 text-[#78716C]" />
        </div>
        <h3 className="text-base font-display font-bold text-[#141413]">No matching items found</h3>
        <p className="text-sm text-[#57534E] mt-1 max-w-sm mx-auto">
          Try adjusting your search keywords or clearing your active filters to see all available essentials.
        </p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 px-5 py-2 rounded-full bg-[#141413] text-[#F7F5F0] text-xs font-semibold hover:bg-[#141413]/90 transition"
          >
            Reset Filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
};
