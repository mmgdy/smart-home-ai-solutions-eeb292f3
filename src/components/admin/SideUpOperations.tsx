import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

type Location = { governorate: string; city: string };
type City = { id: number; name_en: string; name_ar: string | null; refreshed_at: string };
type Area = City & { city_id: number };
type Mapping = { local_governorate_normalized: string; local_city_normalized: string; sideup_city_id: number; sideup_area_id: number };
type Poll = { finishedAt: string; checked: number; updated: number; error?: string; skipped?: boolean };
type Catalog = { locations: Location[]; cities: City[]; areas: Area[]; mappings: Mapping[]; poll?: Poll };
const normalize = (value: string) => value.trim().toLowerCase();
const keyOf = (governorate: string, city: string) => JSON.stringify([normalize(governorate), normalize(city)]);
const exact = (row: City, name: string) => [row.name_en, row.name_ar].some(value => value && normalize(value) === normalize(name));

function MappingRow({ location, catalog, mapping, busy, save }: {
  location: Location; catalog: Catalog; mapping?: Mapping; busy: boolean;
  save: (location: Location, cityId: number, areaId: number) => void;
}) {
  const matches = catalog.areas.filter(area => exact(area, location.city) &&
    catalog.cities.some(city => city.id === area.city_id && exact(city, location.governorate)));
  const suggestion = matches.length === 1 ? matches[0] : undefined;
  const suggestedCity = catalog.cities.filter(city => exact(city, location.governorate));
  const [selection, setSelection] = useState<{ city: number; area: number }>();
  const city = selection?.city ?? mapping?.sideup_city_id ?? suggestion?.city_id ?? (suggestedCity.length === 1 ? suggestedCity[0].id : 0);
  const area = selection?.area ?? mapping?.sideup_area_id ?? suggestion?.id ?? 0;
  const available = catalog.areas.filter(item => item.city_id === city);
  const label = `${location.governorate} / ${location.city}`;
  return (
    <div className="grid gap-2 border-b py-3 md:grid-cols-[1fr_1fr_1fr_auto] md:items-center">
      <div>{label}<span className="block text-xs text-muted-foreground">{mapping ? 'Mapped' : suggestion ? 'Suggested · confirm to save' : 'Unmapped'}</span></div>
      <select className="rounded border bg-background p-2" aria-label={`SideUp city for ${label}`} value={city}
        onChange={event => setSelection({ city: Number(event.target.value), area: 0 })}>
        <option value={0}>Select city</option>
        {catalog.cities.map(item => <option key={item.id} value={item.id}>{item.name_en} {item.name_ar}</option>)}
      </select>
      <select className="rounded border bg-background p-2" aria-label={`SideUp area for ${label}`} value={area}
        onChange={event => setSelection({ city, area: Number(event.target.value) })} disabled={!city}>
        <option value={0}>Select area</option>
        {available.map(item => <option key={item.id} value={item.id}>{item.name_en} {item.name_ar}</option>)}
      </select>
      <Button size="sm" disabled={busy || !available.some(item => item.id === area)} onClick={() => save(location, city, area)}>Save mapping</Button>
    </div>
  );
}

export function SideUpOperations({ adminToken }: { adminToken: string }) {
  const [catalog, setCatalog] = useState<Catalog>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function invoke(action: string, fields = {}) {
    const { data, error } = await supabase.functions.invoke('admin-write', {
      headers: { Authorization: `Bearer ${adminToken}` }, body: { action, ...fields },
    });
    if (error || !data?.success) throw new Error(data?.error || 'SideUp request failed');
    return data;
  }

  async function run(action = 'sideup-operations', fields = {}) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await invoke(action, fields);
      setCatalog(action === 'sideup-operations' ? result : await invoke('sideup-operations'));
      if (result.refresh) setMessage(`Refreshed ${result.refresh.cities} cities and ${result.refresh.areas} areas.`);
      if (result.poll?.error) setError(result.poll.error);
      if (result.poll?.skipped) setMessage('Poll skipped because integration is off or a poll is running.');
      if (action === 'save-sideup-mapping') setMessage('Mapping saved.');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'SideUp request failed');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void run();
    if (window.location.hash === '#sideup-mapping') document.getElementById('sideup-mapping')?.scrollIntoView();
  }, [adminToken]);

  const mappings = new Map(catalog?.mappings
    .filter(mapping => catalog.areas.some(area => area.id === mapping.sideup_area_id && area.city_id === mapping.sideup_city_id))
    .map(mapping => [keyOf(mapping.local_governorate_normalized, mapping.local_city_normalized), mapping]));
  const unmapped = catalog?.locations.filter(location => !mappings.has(keyOf(location.governorate, location.city))).length;
  const refreshed = catalog?.cities[0]?.refreshed_at;
  const poll = catalog?.poll;
  return (
    <section id="sideup-mapping" className="scroll-mt-24 space-y-3 border-t pt-4" aria-labelledby="sideup-mapping-title">
      <h3 id="sideup-mapping-title" className="font-semibold">SideUp area mapping</h3>
      <p className="font-semibold">{unmapped === undefined ? 'Checkout locations' : `${unmapped} unmapped of ${catalog?.locations.length} checkout locations`}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={busy} onClick={() => run('refresh-sideup-locations')}>Refresh SideUp cities/areas</Button>
        <Button variant="outline" disabled={busy} onClick={() => run('poll-sideup-now')}>Poll now</Button>
      </div>
      <p className="text-sm text-muted-foreground">Last catalog refresh {refreshed ? new Date(refreshed).toLocaleString() : '—'}</p>
      <p className="text-sm text-muted-foreground">{poll?.finishedAt
        ? `Last poll ${new Date(poll.finishedAt).toLocaleString()} · ${poll.checked} checked · ${poll.updated} updated`
        : 'No SideUp polls recorded yet.'}</p>
      {message && <p role="status" className="text-sm">{message}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {catalog?.locations.map(location => {
        const key = keyOf(location.governorate, location.city);
        const mapping = mappings.get(key);
        return <MappingRow key={key} location={location} catalog={catalog} mapping={mapping} busy={busy}
          save={(location, cityId, areaId) => run('save-sideup-mapping', { ...location, cityId, areaId })} />;
      })}
      {catalog?.locations.length === 0 && <p className="text-sm text-muted-foreground">City and governorate pairs appear here when orders use them.</p>}
    </section>
  );
}
