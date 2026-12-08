export default function ProductGridSkeleton() {
  const items = Array.from({ length: 6 });
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '1rem', padding: '1rem' }}>
      {items.map((_, i) => (
        <div key={i} style={{ height: '120px', background: '#e0e0e0', borderRadius: '8px' }} />
      ))}
    </div>
  );
}