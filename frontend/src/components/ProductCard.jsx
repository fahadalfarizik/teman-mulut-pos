import { formatRupiah } from '../utils/formatRupiah';

export default function ProductCard({ product, onAdd }) {
  return (
    <div 
      onClick={() => onAdd(product)}
      style={{ padding: '15px', border: '1px solid #ddd', borderRadius: '8px', cursor: 'pointer', background: 'white', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}
    >
      <h3 style={{ margin: '0 0 10px 0', fontSize: '16px' }}>{product.name}</h3>
      <p style={{ margin: 0, color: '#27ae60', fontWeight: 'bold' }}>{formatRupiah(product.price)}</p>
      <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#7f8c8d' }}>{product.category}</p>
    </div>
  );
}