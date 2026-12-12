import { useState } from 'react';
import Header from './Header';
import CartSidebar from './CartSidebar';
import ProductSearch from './ProductSearch';
import ProductCard from './ProductCard';
import AiOrderModal from './AiOrderModal';

export default function PosLayout() {
  const dummyProducts = [
    { id: 1, name: 'Kopi Susu Gula Aren', price: 18000, category: 'Minuman' },
    { id: 2, name: 'Matcha Latte', price: 22000, category: 'Minuman' },
    { id: 3, name: 'Nasi Goreng Spesial', price: 25000, category: 'Makanan' },
    { id: 4, name: 'Mie Ayam Bakso', price: 20000, category: 'Makanan' },
    { id: 5, name: 'Croissant Butter', price: 15000, category: 'Snack' },
  ];

  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  const addToCart = (product) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === product.id);
      if (existingItem) {
        return prevCart.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prevCart, { ...product, qty: 1 }];
    });
  };

  const decreaseQty = (id) => {
    setCart((prevCart) => {
      return prevCart.map((item) =>
        item.id === id ? { ...item, qty: item.qty - 1 } : item
      ).filter((item) => item.qty > 0);
    });
  };

  const removeFromCart = (id) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== id));
  };

  const filteredProducts = dummyProducts.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCategory = selectedCategory === 'Semua' || p.category === selectedCategory;
    return matchSearch && matchCategory;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', fontFamily: 'sans-serif' }}>
      <Header />
      
      <div style={{ padding: '10px 20px', background: '#ecf0f1' }}>
        <button onClick={() => setIsAiModalOpen(true)} style={{ padding: '10px 20px', background: '#8e44ad', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
          ✨ Pesan dengan AI
        </button>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '20px' }}>
          <ProductSearch searchQuery={searchQuery} setSearchQuery={setSearchQuery} selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory} />
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '15px', marginTop: '20px', overflowY: 'auto' }}>
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} onAdd={addToCart} />
            ))}
          </div>
        </main>

        <CartSidebar cart={cart} onIncrease={addToCart} onDecrease={decreaseQty} onRemove={removeFromCart} />
      </div>

      {isAiModalOpen && ( <AiOrderModal onClose={() => setIsAiModalOpen(false)} /> )}
    </div>
  );
}