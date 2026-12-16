import { formatRupiah } from '../utils/formatRupiah';

export default function CartSidebar({ cart, onIncrease, onDecrease, onRemove }) {
  const totalBayar = cart.reduce((total, item) => total + (item.price * item.qty), 0);

  return (
    <aside style={{ width: '350px', background: '#f8f9fa', borderLeft: '1px solid #ddd', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '20px', borderBottom: '1px solid #ddd', background: 'white' }}>
        <h2 style={{ margin: 0 }}>Keranjang</h2>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
        {cart.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#7f8c8d' }}>Belum ada item.</p>
        ) : (
          cart.map((item) => (
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', background: 'white', padding: '10px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <div>
                <h4 style={{ margin: '0 0 5px 0', fontSize: '14px' }}>{item.name}</h4>
                <p style={{ margin: 0, fontSize: '12px', color: '#27ae60' }}>{formatRupiah(item.price)}</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button onClick={() => onDecrease(item.id)} style={{ width: '25px', height: '25px', cursor: 'pointer' }}>-</button>
                <span>{item.qty}</span>
                <button onClick={() => onIncrease(item)} style={{ width: '25px', height: '25px', cursor: 'pointer' }}>+</button>
                <button onClick={() => onRemove(item.id)} style={{ background: '#e74c3c', color: 'white', border: 'none', padding: '5px', borderRadius: '3px', cursor: 'pointer', fontSize: '10px' }}>Hapus</button>
              </div>
            </div>
          ))
        )}
      </div>

      <div style={{ padding: '20px', background: 'white', borderTop: '2px solid #ddd' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px', fontSize: '18px', fontWeight: 'bold' }}>
          <span>Total:</span>
          <span style={{ color: '#27ae60' }}>{formatRupiah(totalBayar)}</span>
        </div>
        <button style={{ width: '100%', padding: '15px', background: '#2c3e50', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', cursor: 'pointer', fontWeight: 'bold' }}>
          Bayar Sekarang
        </button>
      </div>
    </aside>
  );
}