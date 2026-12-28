import { useState } from 'react';
import { ShoppingBag, Trash2, X } from 'lucide-react';
import { SHOP_PRODUCTS } from '../data/seedData';
import type { CartItem, ShopProduct } from '../types/club';
import { ShopProductVisual } from './ClubVisuals';

interface ShopViewProps {
  cart: CartItem[];
  onAddToCart: (item: Omit<CartItem, 'key'>) => void;
  onRemoveFromCart: (key: string) => void;
  onClearCart: () => void;
}

const CATEGORIES: ('All' | ShopProduct['category'])[] = ['All', 'Jerseys', 'Training', 'Accessories'];
const SIZES = ['S', 'M', 'L', 'XL'];

export function ShopView({ cart, onAddToCart, onRemoveFromCart, onClearCart }: ShopViewProps) {
  const [category, setCategory] = useState<'All' | ShopProduct['category']>('All');
  const [previewKit, setPreviewKit] = useState<'home' | 'away'>('home');
  const [customName, setCustomName] = useState('SHIHAL');
  const [customNumber, setCustomNumber] = useState('10');
  const [selectedSize, setSelectedSize] = useState('L');
  const [cartOpen, setCartOpen] = useState(false);
  const [checkedOut, setCheckedOut] = useState(false);

  const visibleProducts =
    category === 'All' ? SHOP_PRODUCTS : SHOP_PRODUCTS.filter((p) => p.category === category);

  const subtotal = cart.reduce((acc, item) => acc + item.product.priceEur * item.quantity, 0);

  const addCustomKit = () => {
    const product = SHOP_PRODUCTS.find((p) => p.variant === previewKit);
    if (!product) return;
    onAddToCart({
      product,
      size: selectedSize,
      quantity: 1,
      customName: customName.trim().toUpperCase().slice(0, 12) || 'NEXORA',
      customNumber: customNumber.replace(/\D/g, '').slice(0, 2) || '10',
    });
    setCartOpen(true);
    setCheckedOut(false);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 space-y-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
        <div className="space-y-2">
          <p className="text-xs text-[#8a92a0]">
            Adidas-Inspired Concept Store · KVS Partnership · Fictional Merch
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
            NEXORA FC Club Shop
          </h1>
          <p className="text-sm text-[#9aa1ae] max-w-xl">
            Official concept collection showcasing the 2026/27 crimson-and-purple Home Kit and dark-night Away Kit. No real orders or payments are processed.
          </p>
        </div>

        <button
          onClick={() => setCartOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Bag ({cart.reduce((a, b) => a + b.quantity, 0)}) · €{subtotal}</span>
        </button>
      </div>

      {/* Custom Jersey Live Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 bg-[#0d0d14] border border-white/[0.09] rounded-sm overflow-hidden">
        <div className="lg:col-span-6 p-8 sm:p-10 flex items-center justify-center bg-gradient-to-br from-[#140d1b] via-[#0a0a10] to-[#1a0a11] border-b lg:border-b-0 lg:border-r border-white/[0.08]">
          <svg viewBox="0 0 320 340" className="w-full max-w-[300px] h-auto" aria-label="Custom jersey back preview">
            <defs>
              <pattern id="homeStripes" width="36" height="36" patternUnits="userSpaceOnUse">
                <rect width="18" height="36" fill="#a8132a" />
                <rect x="18" width="18" height="36" fill="#4c1d95" />
              </pattern>
            </defs>
            <path
              d="M96 42 L130 28 Q160 48 190 28 L224 42 L286 92 L248 140 L224 118 L224 316 L96 316 L96 118 L72 140 L34 92 Z"
              fill={previewKit === 'home' ? 'url(#homeStripes)' : '#121318'}
              stroke={previewKit === 'home' ? '#c8cdd6' : '#d91e36'}
              strokeOpacity="0.65"
              strokeWidth="2.5"
            />
            {previewKit === 'away' && (
              <>
                <path d="M96 124 L224 88 L224 102 L96 138 Z" fill="#d91e36" fillOpacity="0.72" />
                <path d="M96 290 L224 290 L224 302 L96 302 Z" fill="#d91e36" fillOpacity="0.65" />
              </>
            )}
            {/* Silver shoulder stripes */}
            <line x1="94" y1="45" x2="54" y2="82" stroke="#d5dae3" strokeWidth="4" />
            <line x1="226" y1="45" x2="266" y2="82" stroke="#d5dae3" strokeWidth="4" />

            <text
              x="160"
              y="108"
              textAnchor="middle"
              fill="#f8fafc"
              style={{ fontFamily: 'Oswald, sans-serif', fontSize: '26px', fontWeight: 700, letterSpacing: '0.14em' }}
            >
              {(customName.trim() || 'NEXORA').toUpperCase().slice(0, 12)}
            </text>
            <text
              x="160"
              y="228"
              textAnchor="middle"
              fill="#f8fafc"
              style={{ fontFamily: 'Oswald, sans-serif', fontSize: '126px', fontWeight: 700 }}
            >
              {(customNumber.replace(/\D/g, '') || '10').slice(0, 2)}
            </text>
            <text
              x="160"
              y="272"
              textAnchor="middle"
              fill="#d5dae3"
              fillOpacity="0.82"
              style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '11px', fontWeight: 600, letterSpacing: '0.26em' }}
            >
              BORN IN FIRE
            </text>
          </svg>
        </div>

        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs text-[#8a92a0]">Personalization Studio · Concept</p>
            <h2 className="font-display text-3xl font-bold text-white">Custom Jersey Preview</h2>
            <p className="text-sm text-[#9aa1ae]">
              Toggle between the Home and Away editions and preview your name and squad number live.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPreviewKit('home')}
              className={`px-4 py-2 text-xs font-semibold rounded-sm cursor-pointer transition-colors ${
                previewKit === 'home'
                  ? 'bg-[#d91e36] text-white'
                  : 'bg-white/[0.05] text-[#9aa1ae] hover:text-white'
              }`}
            >
              Home Kit · Red & Purple
            </button>
            <button
              onClick={() => setPreviewKit('away')}
              className={`px-4 py-2 text-xs font-semibold rounded-sm cursor-pointer transition-colors ${
                previewKit === 'away'
                  ? 'bg-[#d91e36] text-white'
                  : 'bg-white/[0.05] text-[#9aa1ae] hover:text-white'
              }`}
            >
              Away Kit · Black & Red
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs text-[#9aa1ae]" htmlFor="jersey-name">Print Name</label>
              <input
                id="jersey-name"
                type="text"
                maxLength={12}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm uppercase bg-[#13131c] border border-white/15 rounded-sm text-white focus:outline-none focus:border-[#d91e36]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[#9aa1ae]" htmlFor="jersey-number">Number</label>
              <input
                id="jersey-number"
                type="text"
                maxLength={2}
                value={customNumber}
                onChange={(e) => setCustomNumber(e.target.value.replace(/\D/g, ''))}
                className="w-full px-3 py-2.5 text-sm font-mono bg-[#13131c] border border-white/15 rounded-sm text-white focus:outline-none focus:border-[#d91e36]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs text-[#9aa1ae]">Size</p>
            <div className="flex items-center gap-2">
              {SIZES.map((sz) => (
                <button
                  key={sz}
                  onClick={() => setSelectedSize(sz)}
                  className={`w-11 h-10 text-xs font-semibold rounded-sm border cursor-pointer transition-colors ${
                    selectedSize === sz
                      ? 'border-[#d91e36] bg-[#d91e36]/20 text-white'
                      : 'border-white/12 text-[#9aa1ae] hover:text-white'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={addCustomKit}
            className="w-full sm:w-fit px-6 py-3 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm transition-colors cursor-pointer"
          >
            Add Custom Jersey — €145 (Concept)
          </button>
        </div>
      </section>

      {/* Catalog Grid */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-3xl font-bold text-white">Collection</h2>
          <div className="flex items-center gap-1 p-1 bg-[#0e0e15] border border-white/[0.08] rounded-sm">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer transition-colors whitespace-nowrap ${
                  category === c ? 'bg-[#d91e36] text-white' : 'text-[#9aa1ae] hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleProducts.map((product) => (
            <div
              key={product.id}
              className="group bg-[#0e0e15] border border-white/[0.08] rounded-sm overflow-hidden flex flex-col justify-between"
            >
              <div className="aspect-[4/4.2] w-full overflow-hidden border-b border-white/[0.07]">
                <ShopProductVisual product={product} />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs text-[#8a92a0]">{product.edition}</p>
                  <h3 className="font-display text-xl font-semibold text-white">{product.name}</h3>
                  <p className="text-xs text-[#9aa1ae] leading-relaxed">{product.description}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/[0.07]">
                  <span className="font-mono text-lg font-bold text-white tabular-nums">
                    €{product.priceEur}
                  </span>
                  <button
                    onClick={() => {
                      onAddToCart({ product, size: 'L', quantity: 1 });
                      setCartOpen(true);
                      setCheckedOut(false);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-white/[0.08] hover:bg-[#d91e36] rounded-sm transition-colors cursor-pointer"
                  >
                    Add to Bag
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Concept Cart Drawer */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75"
          role="dialog"
          aria-modal="true"
          aria-label="Concept shopping bag"
          onClick={() => setCartOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#0c0c12] border-l border-white/12 h-full p-6 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
              <h2 className="font-display text-2xl font-bold text-white">Concept Bag</h2>
              <button
                onClick={() => setCartOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center text-[#9aa1ae] hover:text-white border border-white/12 rounded-sm cursor-pointer"
                aria-label="Close bag"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              {checkedOut ? (
                <div className="py-12 text-center space-y-2">
                  <p className="font-display text-2xl font-bold text-white">Concept Order Simulated</p>
                  <p className="text-xs text-[#9aa1ae]">
                    This store is a fictional showcase — no payment was charged.
                  </p>
                </div>
              ) : cart.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#8a92a0]">Your concept bag is empty.</p>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-start justify-between gap-3 pb-4 border-b border-white/[0.07]"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-white">{item.product.name}</p>
                      <p className="text-xs text-[#8a92a0]">
                        Size {item.size} · Qty {item.quantity}
                        {item.customName ? ` · ${item.customName} #${item.customNumber}` : ''}
                      </p>
                      <p className="font-mono text-xs text-[#c8cdd6] tabular-nums">
                        €{item.product.priceEur * item.quantity}
                      </p>
                    </div>
                    <button
                      onClick={() => onRemoveFromCart(item.key)}
                      className="text-[#8a92a0] hover:text-[#ef2e48] p-1 cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="pt-4 border-t border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#9aa1ae]">Concept Subtotal</span>
                <span className="font-mono font-bold text-white tabular-nums">€{subtotal}</span>
              </div>
              <button
                disabled={cart.length === 0}
                onClick={() => {
                  onClearCart();
                  setCheckedOut(true);
                }}
                className="w-full py-3 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] disabled:opacity-40 rounded-sm transition-colors cursor-pointer"
              >
                Simulate Checkout (No Charge)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
