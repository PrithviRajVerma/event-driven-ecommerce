import React, { useEffect, useState, useRef } from 'react';
import { Plus, Trash2, Edit, X, Shield, PackagePlus } from 'lucide-react';
import { productApi } from '../../api/productApi';
import { inventoryApi } from '../../api/inventoryApi';
import { Product } from '../../types/product';
import { Badge } from '../../components/common/Badge';
import { useToast } from '../../context/ToastContext';

export const AdminProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [stockMap, setStockMap] = useState<Record<string, number | null>>({});
  const [isLoading, setIsLoading] = useState(true);

  // Create / Edit state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('49.99');
  const [imageUrl, setImageUrl] = useState(
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600'
  );
  const [active, setActive] = useState(true);
  const [initialStock, setInitialStock] = useState('100');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Inventory state
  const [stockModalProduct, setStockModalProduct] = useState<Product | null>(null);
  const [stockMode, setStockMode] = useState<'add' | 'set'>('add');
  const [stockQty, setStockQty] = useState(50);

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const productDialogRef = useRef<HTMLDialogElement>(null);
  const stockDialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  const { showToast } = useToast();

  const loadProducts = async () => {
    setIsLoading(true);
    try {
      const list = await productApi.getAllProductsAdmin();
      setProducts(list);

      const stockEntries = await Promise.all(
        list.map(async (p) => {
          try {
            const inv = await inventoryApi.getStock(p.id);
            return [p.id, inv.availableQuantity] as const;
          } catch {
            return [p.id, null] as const;
          }
        })
      );
      setStockMap(Object.fromEntries(stockEntries));
    } catch (err) {
      console.error('Failed to load admin products', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Catalog Admin | Kinetic Goods';
    loadProducts();
  }, []);

  const openCreateDialog = () => {
    setEditingProduct(null);
    setName('');
    setDescription('');
    setPrice('49.99');
    setImageUrl('https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600');
    setActive(true);
    setInitialStock('100');
    productDialogRef.current?.showModal();
  };

  const openEditDialog = (product: Product) => {
    setEditingProduct(product);
    setName(product.name);
    setDescription(product.description || '');
    setPrice(String(product.price));
    setImageUrl(product.imageUrl || '');
    setActive(product.active);
    productDialogRef.current?.showModal();
  };

  const closeProductDialog = () => {
    productDialogRef.current?.close();
    setEditingProduct(null);
  };

  const openStockDialog = (product: Product) => {
    const current = stockMap[product.id];
    setStockModalProduct(product);
    setStockMode(current === null ? 'set' : 'add');
    setStockQty(current === null ? 100 : 50);
    stockDialogRef.current?.showModal();
  };

  const closeStockDialog = () => {
    stockDialogRef.current?.close();
    setStockModalProduct(null);
  };

  const openDeleteDialog = (product: Product) => {
    setDeleteTarget(product);
    deleteDialogRef.current?.showModal();
  };

  const closeDeleteDialog = () => {
    deleteDialogRef.current?.close();
    setDeleteTarget(null);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingProduct) {
        const updated = await productApi.updateProduct(editingProduct.id, {
          name,
          description,
          price: parseFloat(price),
          currency: 'USD',
          imageUrl,
          active,
        });
        showToast(`Updated "${updated.name}".`, 'success');
      } else {
        const newProd = await productApi.createProduct({
          name,
          description,
          price: parseFloat(price),
          currency: 'USD',
          imageUrl,
          active,
        });
        const parsedStock = Math.max(0, parseInt(initialStock, 10) || 0);
        try {
          await inventoryApi.createInventory({
            productId: newProd.id,
            availableQuantity: parsedStock,
          });
        } catch {
          // Optional if inventory record already initialized asynchronously
        }
        showToast(`Created "${newProd.name}" in catalog.`, 'success');
      }

      closeProductDialog();
      loadProducts();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to save product.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await productApi.deleteProduct(deleteTarget.id);
      showToast(`Archived "${deleteTarget.name}".`, 'info');
      closeDeleteDialog();
      loadProducts();
    } catch {
      showToast('Failed to archive product.', 'error');
    }
  };

  const handleSaveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockModalProduct) return;

    const existingStock = stockMap[stockModalProduct.id];
    try {
      if (existingStock === null) {
        await inventoryApi.createInventory({
          productId: stockModalProduct.id,
          availableQuantity: stockQty,
        });
        showToast(`Initialized stock at ${stockQty} units for ${stockModalProduct.name}.`, 'success');
      } else if (stockMode === 'set') {
        await inventoryApi.updateStock(stockModalProduct.id, { availableQuantity: stockQty });
        showToast(`Set stock to ${stockQty} units for ${stockModalProduct.name}.`, 'success');
      } else {
        await inventoryApi.addStock(stockModalProduct.id, { quantity: stockQty });
        showToast(`Added ${stockQty} units for ${stockModalProduct.name}.`, 'success');
      }
      closeStockDialog();
      loadProducts();
    } catch {
      showToast('Failed to update inventory.', 'error');
    }
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#166534]" />
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-[#141413]">
              Catalog Administration
            </h1>
          </div>
          <p className="text-sm text-[#57534E] mt-1">
            Manage product listings, pricing, and warehouse stock levels.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateDialog}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#166534] hover:bg-[#14532D] text-white rounded-full text-xs font-semibold transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#E6E2D8] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F5F0] border-b border-[#E6E2D8] text-[#57534E] uppercase tracking-wider font-semibold">
              <tr>
                <th scope="col" className="p-4">Product</th>
                <th scope="col" className="p-4">Price</th>
                <th scope="col" className="p-4">Stock</th>
                <th scope="col" className="p-4">Status</th>
                <th scope="col" className="p-4">SKU ID</th>
                <th scope="col" className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2D8]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#57534E]">
                    Loading catalog...
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const stock = stockMap[product.id];
                  return (
                    <tr key={product.id} className="hover:bg-[#F7F5F0]/70 transition">
                      <td className="p-4 flex items-center gap-3">
                        <img
                          src={
                            product.imageUrl ||
                            'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=100'
                          }
                          alt=""
                          className="w-10 h-10 rounded-lg object-cover bg-[#EFECE6] border border-[#E6E2D8] shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="font-bold text-[#141413] block">{product.name}</span>
                          <span className="text-[11px] text-[#78716C] line-clamp-1">
                            {product.description}
                          </span>
                        </div>
                      </td>
                      <td className="p-4 font-semibold text-[#141413] tabular-nums">
                        ${Number(product.price).toFixed(2)}
                      </td>
                      <td className="p-4 font-semibold tabular-nums">
                        {stock === undefined ? (
                          <span className="text-[#78716C]">...</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openStockDialog(product)}
                            title="Click to update stock availability"
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition ${
                              stock === null || stock <= 5
                                ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                                : 'bg-[#F7F5F0] border-[#E6E2D8] text-[#141413] hover:border-[#141413]/40'
                            }`}
                          >
                            <span>{stock === null ? 'Unset' : `${stock} units`}</span>
                            <span className="text-[10px] font-medium text-[#57534E] underline">
                              Edit
                            </span>
                          </button>
                        )}
                      </td>
                      <td className="p-4">
                        <Badge variant={product.active ? 'success' : 'default'}>
                          {product.active ? 'Active' : 'Archived'}
                        </Badge>
                      </td>
                      <td className="p-4 font-mono text-[#78716C]">
                        {product.id.substring(0, 8)}
                      </td>
                      <td className="p-4 text-right space-x-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditDialog(product)}
                          aria-label={`Edit ${product.name}`}
                          className="p-2 text-[#57534E] hover:text-[#141413] hover:bg-[#EFECE6] rounded-lg transition"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openStockDialog(product)}
                          title="Manage stock availability"
                          aria-label={`Manage stock for ${product.name}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[#166534] bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-[#BBF7D0] rounded-lg font-semibold transition align-middle"
                        >
                          <PackagePlus className="w-3.5 h-3.5" />
                          <span>Stock</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteDialog(product)}
                          aria-label={`Archive ${product.name}`}
                          className="p-2 text-[#78716C] hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Product Native Dialog */}
      <dialog
        ref={productDialogRef}
        aria-labelledby="product-dialog-title"
        className="rounded-3xl max-w-md w-full p-6 bg-white border border-[#E6E2D8] shadow-2xl m-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#E6E2D8] mb-4">
          <h1 id="product-dialog-title" className="font-display font-bold text-[#141413] text-lg">
            {editingProduct ? 'Edit Product' : 'Create New Product'}
          </h1>
          <button
            type="button"
            onClick={closeProductDialog}
            aria-label="Close dialog"
            className="p-1.5 text-[#78716C] hover:text-[#141413] rounded-full hover:bg-[#EFECE6] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSaveProduct} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="prod-name" className="block font-semibold text-[#57534E] mb-1">
              Product Name
            </label>
            <input
              id="prod-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mechanical Desk Keyboard"
              className="w-full p-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413]"
            />
          </div>

          <div>
            <label htmlFor="prod-desc" className="block font-semibold text-[#57534E] mb-1">
              Description
            </label>
            <textarea
              id="prod-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short product overview"
              className="w-full p-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413]"
            />
          </div>

          <div className={editingProduct ? '' : 'grid grid-cols-2 gap-3'}>
            <div>
              <label htmlFor="prod-price" className="block font-semibold text-[#57534E] mb-1">
                Price (USD)
              </label>
              <input
                id="prod-price"
                type="number"
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full p-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413] tabular-nums"
              />
            </div>

            {!editingProduct && (
              <div>
                <label htmlFor="prod-stock" className="block font-semibold text-[#57534E] mb-1">
                  Initial Stock
                </label>
                <input
                  id="prod-stock"
                  type="number"
                  min={0}
                  required
                  value={initialStock}
                  onChange={(e) => setInitialStock(e.target.value)}
                  className="w-full p-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413] tabular-nums"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="prod-img" className="block font-semibold text-[#57534E] mb-1">
              Image URL
            </label>
            <input
              id="prod-img"
              type="url"
              required
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full p-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413]"
            />
          </div>

          <label className="flex items-center gap-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="rounded text-[#166534] focus:ring-[#166534]"
            />
            <span className="font-semibold text-[#141413]">Active in Storefront</span>
          </label>

          <div className="pt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={closeProductDialog}
              className="px-4 py-2 rounded-full border border-[#E6E2D8] text-[#57534E] hover:bg-[#EFECE6] font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-full bg-[#166534] text-white font-semibold hover:bg-[#14532D] disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : editingProduct ? 'Update Product' : 'Save Product'}
            </button>
          </div>
        </form>
      </dialog>

      {/* Manage Stock Native Dialog */}
      <dialog
        ref={stockDialogRef}
        aria-labelledby="restock-title"
        className="rounded-3xl max-w-sm w-full p-6 bg-white border border-[#E6E2D8] shadow-2xl m-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#E6E2D8] mb-3">
          <h1 id="restock-title" className="font-display font-bold text-[#141413] text-lg">
            Manage Inventory
          </h1>
          <button
            type="button"
            onClick={closeStockDialog}
            aria-label="Close dialog"
            className="p-1.5 text-[#78716C] hover:text-[#141413] rounded-full hover:bg-[#EFECE6] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#57534E] mb-4">
          Updating stock for <strong className="text-[#141413]">{stockModalProduct?.name}</strong>
          {stockModalProduct && (
            <>
              {' '}
              (current:{' '}
              <strong className="text-[#141413]">
                {stockMap[stockModalProduct.id] ?? 'Unset'}
              </strong>
              ).
            </>
          )}
        </p>

        <form onSubmit={handleSaveStock} className="space-y-4">
          {stockModalProduct && stockMap[stockModalProduct.id] !== null && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStockMode('add')}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition ${
                  stockMode === 'add'
                    ? 'bg-[#141413] text-[#F7F5F0] border-[#141413]'
                    : 'bg-[#F7F5F0] text-[#57534E] border-[#E6E2D8]'
                }`}
              >
                Add Units
              </button>
              <button
                type="button"
                onClick={() => setStockMode('set')}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition ${
                  stockMode === 'set'
                    ? 'bg-[#141413] text-[#F7F5F0] border-[#141413]'
                    : 'bg-[#F7F5F0] text-[#57534E] border-[#E6E2D8]'
                }`}
              >
                Set Exact Stock
              </button>
            </div>
          )}

          <div>
            <label htmlFor="restock-qty" className="block text-xs font-semibold text-[#57534E] mb-1">
              {stockMode === 'set' ? 'Exact Available Quantity' : 'Units to Add'}
            </label>
            <input
              id="restock-qty"
              type="number"
              min={stockMode === 'set' ? 0 : 1}
              autoFocus
              value={stockQty}
              onChange={(e) => setStockQty(parseInt(e.target.value, 10) || 0)}
              className="w-full p-2.5 bg-[#F7F5F0] border border-[#E6E2D8] rounded-xl text-sm text-[#141413] tabular-nums"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeStockDialog}
              className="px-4 py-2 rounded-full border border-[#E6E2D8] text-xs font-semibold text-[#57534E] hover:bg-[#EFECE6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#166534] text-white text-xs font-semibold hover:bg-[#14532D]"
            >
              {stockMode === 'set' ? 'Save Stock' : 'Add Units'}
            </button>
          </div>
        </form>
      </dialog>

      {/* Archive / Delete Confirmation Native Dialog */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-title"
        className="rounded-3xl max-w-sm w-full p-6 bg-white border border-[#E6E2D8] shadow-2xl m-auto"
      >
        <h1 id="delete-title" className="font-display font-bold text-[#141413] text-lg">
          Archive Product?
        </h1>
        <p className="text-xs text-[#57534E] mt-2 leading-relaxed">
          Are you sure you want to archive <strong className="text-[#141413]">{deleteTarget?.name}</strong>? It will no longer appear in the storefront catalog.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={closeDeleteDialog}
            className="px-4 py-2 rounded-full border border-[#E6E2D8] text-xs font-semibold text-[#57534E] hover:bg-[#EFECE6]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            className="px-5 py-2 rounded-full bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
          >
            Archive
          </button>
        </div>
      </dialog>
    </div>
  );
};
