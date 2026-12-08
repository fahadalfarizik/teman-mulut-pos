import Header from './Header';
import ProductGridSkeleton from './ProductGridSkeleton';
import CartSidebar from './CartSidebar';

export default function PosLayout() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Header />
      <div style={{ display: 'flex', flex: 1 }}>
        <main style={{ flex: 1 }}>
          <ProductGridSkeleton />
        </main>
        <CartSidebar />
      </div>
    </div>
  );
}