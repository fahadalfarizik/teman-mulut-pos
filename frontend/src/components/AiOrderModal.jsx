import { useState } from 'react';

export default function AiOrderModal({ onClose }) {
  const [activeTab, setActiveTab] = useState('extract');
  const [textInput, setTextInput] = useState('');
  const [budgetInput, setBudgetInput] = useState('');
  const [peopleInput, setPeopleInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsLoading(true);
    setAiResult(null);

    setTimeout(() => {
      setIsLoading(false);
      if (activeTab === 'extract') {
        setAiResult({
          type: 'extract',
          data: {
            items: [
              { menu_id: "MOCHI_MIX", name: "Mochi Mix", qty: 2, matched: true },
              { menu_id: "DIMSUM_MENTAI", name: "Dimsum Mentai", qty: 1, matched: true }
            ],
            unmatched: [],
            note: "ambil jam 15.00",
            needs_review: false
          }
        });
      } else if (activeTab === 'recommend') {
        setAiResult({
          type: 'recommend',
          data: {
            bundles: [{
              title: "Paket Manis Hemat",
              items: [{ menu_id: "MOCHI_MIX", qty: 1 }, { menu_id: "TIRAMISU", qty: 2 }],
              total_price: 50000,
              reason: "Cocok untuk 3 orang dan sesuai preferensi manis."
            }]
          }
        });
      } else if (activeTab === 'ask') {
        setAiResult({
          type: 'ask',
          data: {
            answer: "Dimsum Original dan Dimsum Keju tidak pedas.",
            sources: ["DIMSUM_ORIGINAL", "DIMSUM_KEJU"],
            in_scope: true
          }
        });
      }
    }, 1500);
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
      <div style={{ background: 'white', padding: '25px', borderRadius: '10px', width: '600px', maxWidth: '90%', maxHeight: '90vh', overflowY: 'auto' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ margin: 0 }}>✨ Asisten AI Teman Mulut</h2>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', fontSize: '20px', cursor: 'pointer' }}>✖</button>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '1px solid #ddd', paddingBottom: '10px' }}>
          <button onClick={() => { setActiveTab('extract'); setAiResult(null); }} style={{ padding: '8px 12px', background: activeTab === 'extract' ? '#8e44ad' : '#eee', color: activeTab === 'extract' ? 'white' : 'black', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Ekstrak Pesanan</button>
          <button onClick={() => { setActiveTab('recommend'); setAiResult(null); }} style={{ padding: '8px 12px', background: activeTab === 'recommend' ? '#8e44ad' : '#eee', color: activeTab === 'recommend' ? 'white' : 'black', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Rekomendasi Paket</button>
          <button onClick={() => { setActiveTab('ask'); setAiResult(null); }} style={{ padding: '8px 12px', background: activeTab === 'ask' ? '#8e44ad' : '#eee', color: activeTab === 'ask' ? 'white' : 'black', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Tanya Menu</button>
        </div>

        <form onSubmit={handleSubmit}>
          {activeTab === 'extract' && (
            <div>
              <p style={{ fontSize: '14px', color: '#555' }}>Paste pesan WhatsApp pelanggan di sini untuk diekstrak otomatis.</p>
              <textarea value={textInput} onChange={(e) => setTextInput(e.target.value)} rows="3" placeholder="Contoh: Kak pesan mochi mix 2, dimsum mentai 1 ya" style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', marginBottom: '15px' }} required></textarea>
            </div>
          )}

          {activeTab === 'recommend' && (
            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
              <input type="number" placeholder="Budget (Rp)" value={budgetInput} onChange={(e) => setBudgetInput(e.target.value)} style={{ flex: 1, padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }} required />
              <input type="number" placeholder="Jumlah Orang" value={peopleInput} onChange={(e) => setPeopleInput(e.target.value)} style={{ flex: 1, padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }} required />
            </div>
          )}

          {activeTab === 'ask' && (
            <div>
              <p style={{ fontSize: '14px', color: '#555' }}>Tanyakan seputar menu, harga, atau varian rasa.</p>
              <input type="text" placeholder="Contoh: Dimsum mana yang tidak pedas?" value={textInput} onChange={(e) => setTextInput(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', marginBottom: '15px' }} required />
            </div>
          )}

          <button type="submit" disabled={isLoading} style={{ width: '100%', padding: '12px', background: '#8e44ad', color: 'white', border: 'none', borderRadius: '5px', cursor: isLoading ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}>
            {isLoading ? 'Memproses AI...' : 'Kirim ke AI'}
          </button>
        </form>

        {aiResult && (
          <div style={{ marginTop: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <h3 style={{ marginTop: 0, fontSize: '16px', borderBottom: '1px solid #ddd', paddingBottom: '10px' }}>Hasil Analisis AI:</h3>
            
            {aiResult.type === 'extract' && (
              <div>
                <ul style={{ paddingLeft: '20px' }}>
                  {aiResult.data.items.map((item, idx) => ( <li key={idx}>{item.qty}x {item.name}</li> ))}
                </ul>
                <p style={{ fontSize: '14px', margin: '5px 0' }}><strong>Catatan:</strong> {aiResult.data.note}</p>
                <button style={{ marginTop: '10px', padding: '8px 15px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Tambahkan ke Keranjang</button>
              </div>
            )}

            {aiResult.type === 'recommend' && (
              <div>
                <h4 style={{ margin: '0 0 5px 0' }}>{aiResult.data.bundles[0].title}</h4>
                <p style={{ fontSize: '14px', margin: '0 0 10px 0', color: '#555' }}>{aiResult.data.bundles[0].reason}</p>
                <p style={{ fontWeight: 'bold', color: '#27ae60' }}>Total: Rp {aiResult.data.bundles[0].total_price}</p>
              </div>
            )}

            {aiResult.type === 'ask' && (
              <div><p style={{ margin: 0 }}>{aiResult.data.answer}</p></div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}