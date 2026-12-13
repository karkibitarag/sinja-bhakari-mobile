import { useRouter } from 'expo-router';

import { ProductForm } from '@/components/product-form';
import { AppBar } from '@/components/ui/kit';
import { useOperations } from '@/lib/operations';

// A product the store has not sold before. It is saved in the database and customers see it at once.
// For more of a product that is already listed, use Purchases or Adjust stock instead.
export default function NewProductScreen() {
  const router = useRouter();
  const { addProduct } = useOperations();

  return (
    <ProductForm
      header={<AppBar title="New product" />}
      saveLabel="Add to shop"
      onSave={async (details, stock) => {
        await addProduct(details, stock);
        router.back();
      }}
    />
  );
}
