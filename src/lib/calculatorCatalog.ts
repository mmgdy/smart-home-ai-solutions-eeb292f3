import { supabase } from '@/integrations/supabase/client';
import { filterPublicProducts, parseHiddenIds } from '@/lib/productVisibility';
import type { Product } from '@/types/store';
import { MASTER_SOLUTIONS, ZIGBEE_COORDINATOR, type CatalogSolution, type DeviceRecommendation, type Room } from '@/types/calculator';

// Read the same public catalogue as the storefront, across every database page.
export async function fetchCalculatorCatalog(): Promise<Product[]> {
  const { data: hiddenRow, error: hiddenError } = await supabase.from('site_info').select('value').eq('section', 'products').eq('key', 'hidden_ids').maybeSingle();
  if (hiddenError) throw hiddenError;
  const all: Product[] = [];
  const pageSize = 250;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase.from('products').select('*')
      .is('parent_id', null).neq('is_published', false)
      .order('id', { ascending: true }).range(from, from + pageSize - 1);
    if (error) throw error;
    const rows = (data ?? []) as unknown as Product[];
    all.push(...rows);
    if (rows.length < pageSize) break;
  }
  return filterPublicProducts(all, parseHiddenIds(hiddenRow?.value))
    .filter(p => Number.isFinite(Number(p.price)) && Number(p.price) > 0 && p.stock > 0);
}

export const COORDINATOR_ID = ZIGBEE_COORDINATOR.id;
const presets = [...MASTER_SOLUTIONS.filter(s => s.id !== COORDINATOR_ID), ZIGBEE_COORDINATOR];
function protocolOf(p: Product): CatalogSolution['protocol'] {
  const value = (p.protocol ?? '').toLowerCase();
  if (value.includes('zigbee')) return 'zigbee';
  if (value.includes('matter')) return 'matter';
  if (value.includes('wi-fi') || value.includes('wifi')) return 'wifi';
  if (value.includes('rf')) return 'rf';
  return 'other';
}
function productFor(products: Product[], preset: CatalogSolution) {
  return products.find(p => p.id === preset.productId) ?? products.find(p => p.slug === preset.productSlug);
}
export function resolveCalculatorSolution(products: Product[], id: string): CatalogSolution | undefined {
  const preset = presets.find(s => s.id === id);
  const p = preset ? productFor(products, preset) : id.startsWith('catalog:') ? products.find(p => p.id === id.slice(8)) : undefined;
  if (!p) return undefined;
  return {
    id, productId: p.id, productSlug: p.slug, nameEn: p.name, nameAr: p.name,
    category: preset?.category ?? 'energy', protocol: preset?.protocol ?? protocolOf(p),
    neutralRequired: preset?.neutralRequired ?? false, price: Number(p.price),
    imageUrl: p.image_url || p.images?.[0] || '', badge: preset?.badge,
    descriptionEn: p.description || preset?.descriptionEn || '', descriptionAr: p.description_ar || preset?.descriptionAr || '',
  };
}
export function calculatorSolutionId(products: Product[], p: Product): string {
  return presets.find(s => productFor(products, s)?.id === p.id)?.id ?? `catalog:${p.id}`;
}
export function getUnavailableCalculatorSelections(products: Product[], rooms: Room[]): string[] {
  const missing = new Set<string>();
  let zigbee = false;
  for (const room of rooms) for (const [id, quantity] of Object.entries(room.solutions)) {
    if (quantity <= 0) continue;
    const s = resolveCalculatorSolution(products, id);
    if (!s) missing.add(id);
    else if (s.protocol === 'zigbee' && s.id !== COORDINATOR_ID) zigbee = true;
  }
  if (zigbee && !resolveCalculatorSolution(products, COORDINATOR_ID)) missing.add(COORDINATOR_ID);
  return [...missing];
}
export function buildLiveCalculatorDevices(products: Product[], rooms: Room[]): DeviceRecommendation[] {
  const devices: DeviceRecommendation[] = [];
  for (const room of rooms) for (const [id, quantity] of Object.entries(room.solutions)) {
    if (quantity <= 0) continue;
    const s = resolveCalculatorSolution(products, id);
    if (!s) continue;
    const p = products.find(p => p.id === s.productId)!;
    devices.push({productId: p.id, productName: p.name, productSlug: p.slug, brand: p.brand ?? '',
      price: s.price, quantity, roomId: room.id, roomName: room.name, solutionId: id,
      category: s.category, protocol: s.protocol, imageUrl: s.imageUrl, isCoordinator: id === COORDINATOR_ID});
  }
  if (devices.some(d => d.protocol === 'zigbee' && !d.isCoordinator) && !devices.some(d => d.isCoordinator)) {
    const s = resolveCalculatorSolution(products, COORDINATOR_ID);
    if (s) {
      const p = products.find(p => p.id === s.productId)!;
      devices.push({productId:p.id, productName:p.name, productSlug:p.slug, brand:p.brand ?? '',
        price:s.price, quantity:1, roomId:'central_coordinator', roomName:'Central Gateway / البوابة المركزية',
        solutionId:s.id, category:'coordinator', protocol:s.protocol, imageUrl:s.imageUrl, isCoordinator:true});
    }
  }
  return devices;
}
