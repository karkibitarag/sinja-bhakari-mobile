// The form an admin or staff member fills in for a product: photo, name, unit, category, price and more.
// Used for a new product (with its first stock) and for changing one that is already in the shop.
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { departmentIcon } from '@/components/department-icons';
import { BottomBar, Button, Chip, Field, ProductImage, Row, Screen, Txt } from '@/components/ui/kit';
import { categoriesOf, departmentNames, departmentOf } from '@/data/mock';
import { useLanguage } from '@/lib/language';
import type { Product, ProductDetails } from '@/lib/operations';
import { pickPhoto } from '@/lib/photo';
import { toStoreError } from '@/lib/store/errors';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const digits = (text: string) => text.replace(/[^0-9]/g, '');

export function ProductForm({
  header,
  footer,
  product,
  price: startPrice,
  expiry: startExpiry = '',
  saveLabel,
  onSave,
}: {
  header: React.ReactNode; // the AppBar
  footer?: React.ReactNode; // extra cards under the form
  product?: Product; // leave out for a new product
  price?: number;
  expiry?: string;
  saveLabel: string;
  onSave: (details: ProductDetails, stock: number) => Promise<void>;
}) {
  const { t } = useLanguage();
  const [photo, setPhoto] = useState<ProductDetails['photo']>();
  const [name, setName] = useState(product?.name ?? '');
  const [unit, setUnit] = useState(product?.unit ?? '');
  const [category, setCategory] = useState(product?.category ?? '');
  const [department, setDepartment] = useState(departmentOf(product?.category ?? '') ?? departmentNames[0]);
  const [price, setPrice] = useState(startPrice ? String(startPrice) : '');
  const [stock, setStock] = useState('');
  const [expiry, setExpiry] = useState(startExpiry);
  const [description, setDescription] = useState(product?.description ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const expiryOk = expiry === '' || (DATE.test(expiry) && !Number.isNaN(Date.parse(expiry)));
  // What still has to be filled in. Shown above the save button, so a grey button always says why.
  const missing = [
    name.trim() === '' && 'Product name',
    !(Number(price) > 0) && 'Price (Rs.)',
    unit.trim() === '' && 'Sold by',
    category === '' && 'Category',
    product === undefined && stock === '' && 'How many arrived',
    !expiryOk && 'Expiry date',
  ].filter((field): field is string => typeof field === 'string');
  const valid = missing.length === 0;

  // ------------------------------------------------ photo, from the camera or the phone's photos
  const pick = async (from: 'camera' | 'library') => {
    setError('');
    try {
      setPhoto((await pickPhoto(from, true)) ?? photo);
    } catch (problem) {
      setError(toStoreError(problem).text);
    }
  };

  // ------------------------------------------------ save
  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await onSave(
        {
          name: name.trim(),
          unit: unit.trim(),
          category,
          description: description.trim(),
          price: Number(price),
          expiry,
          photo,
        },
        Number(stock),
      );
    } catch (problem) {
      const why = toStoreError(problem);
      setError(t(why.text, why.vars));
      setSaving(false);
    }
  };

  return (
    <View style={styles.fill}>
      <Screen scroll>
        {header}

        <Row style={styles.photo}>
          <View style={styles.preview}>
            <ProductImage source={photo ? { uri: photo.uri } : product?.image} icon={departmentIcon(department)} height={112} />
          </View>
          <View style={styles.grow}>
            <Button label="Take photo" icon="photo" variant="secondary" onPress={() => void pick('camera')} />
            <Button label="Choose photo" variant="ghost" onPress={() => void pick('library')} />
          </View>
        </Row>

        <Field label="Product name" placeholder="Dragon fruit" maxLength={120} value={name} onChangeText={setName} />

        <Row style={styles.top}>
          <View style={styles.grow}>
            <Field label="Price (Rs.)" keyboardType="number-pad" maxLength={7} value={price} onChangeText={(v) => setPrice(digits(v))} />
          </View>
          <View style={styles.grow}>
            <Field label="Sold by" placeholder="1 kg" maxLength={40} value={unit} onChangeText={setUnit} />
          </View>
        </Row>

        {/* Department first, then one of its categories. This decides where customers find the product. */}
        <Txt variant="label">Department</Txt>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {departmentNames.map((d) => (
            <Chip
              key={d}
              label={d}
              selected={department === d}
              onPress={() => {
                setDepartment(d);
                // A department with one category needs no second tap.
                const choices = categoriesOf(d);
                setCategory(choices.length === 1 ? choices[0] : '');
              }}
            />
          ))}
        </ScrollView>
        <Txt variant="label">Category</Txt>
        {category === '' ? (
          <Txt variant="caption" tone="muted">
            Choose one.
          </Txt>
        ) : null}
        <View style={[styles.chips, styles.wrap]}>
          {categoriesOf(department).map((c) => (
            <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
          ))}
        </View>

        {product ? null : (
          <Field
            label="How many arrived"
            keyboardType="number-pad"
            maxLength={5}
            value={stock}
            onChangeText={(v) => setStock(digits(v))}
          />
        )}

        <Field label="Description (optional)" multiline maxLength={1000} value={description} onChangeText={setDescription} />
        <Field
          label="Expiry date (YYYY-MM-DD, optional)"
          placeholder="2027-12-31"
          maxLength={10}
          value={expiry}
          onChangeText={setExpiry}
          error={expiryOk || expiry.length < 10 ? undefined : 'Use the form 2027-12-31'}
        />
        {footer}
      </Screen>

      <BottomBar>
        {error ? (
          <Txt variant="small" tone="danger" accessibilityRole="alert">
            {error}
          </Txt>
        ) : null}
        {valid ? null : (
          <Txt variant="small" tone="muted">
            {t('Still needed: {list}', { list: missing.map((field) => t(field)).join(', ') })}
          </Txt>
        )}
        <Button label={saveLabel} disabled={!valid} loading={saving} onPress={() => void save()} />
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flex: 1 },
  top: { alignItems: 'flex-start', gap: 12 },
  photo: { gap: 12 },
  preview: { width: 148 },
  chips: { gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
