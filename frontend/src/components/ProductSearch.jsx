export default function ProductSearch({ searchQuery, setSearchQuery, selectedCategory, setSelectedCategory }) {
  const categories = ['Semua', 'Makanan', 'Minuman', 'Snack'];

  return (
    <div style={{ display: 'flex', gap: '10px' }}>
      <input
        type="text"
        placeholder="Cari produk..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        style={{ flex: 1, padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }}
      />
      <select 
        value={selectedCategory} 
        onChange={(e) => setSelectedCategory(e.target.value)}
        style={{ padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }}
      >
        {categories.map((cat) => (
          <option key={cat} value={cat}>{cat}</option>
        ))}
      </select>
    </div>
  );
}