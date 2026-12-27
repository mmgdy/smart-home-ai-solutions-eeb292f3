import { useState, useEffect } from 'react';
import {
  Truck,
  Loader2,
  CheckCircle,
  AlertCircle,
  Copy,
  Check,
  RefreshCcw,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { SUPABASE_URL } from '@/integrations/supabase/config';
import { SideUpOperations } from './SideUpOperations';
import { SideUpCopyButton, SideUpDiagnostic } from './SideUpDiagnostic';

interface SideUpSettingsCardProps {
  adminToken: string;
}

interface SideUpSettingsData {
  enabled: boolean;
  testMode: boolean;
  shippingFlatEgp: number;
  shippingFreeThresholdEgp: number;
  hasEmail: boolean;
  hasPassword: boolean;
  baseHost: string;
  isBeta: boolean;
}

interface SideUpLogRow {
  id: string;
  order_id: string | null;
  order_reference: string;
  action: string;
  mode: string;
  attempt: number;
  endpoint: string | null;
  response_status: number | null;
  response_body: unknown;
  request_payload: unknown;
  duration_ms: number | null;
  content_type: string | null;
  error_message: string | null;
  created_at: string;
}

const SIDEUP_WEBHOOK_URL = `${SUPABASE_URL.replace(/\/+$/, '')}/functions/v1/sideup-webhook`;

export function SideUpSettingsCard({ adminToken }: SideUpSettingsCardProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logs, setLogs] = useState<SideUpLogRow[]>([]);

  const [settings, setSettings] = useState<SideUpSettingsData>({
    enabled: false,
    testMode: true,
    shippingFlatEgp: 200,
    shippingFreeThresholdEgp: 2000,
    hasEmail: false,
    hasPassword: false,
    baseHost: 'portal.beta.eg.sideup.co',
    isBeta: true,
  });

  const loadSettings = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-write', {
        headers: { Authorization: `Bearer ${adminToken}` },
        body: { action: 'get-sideup-settings' },
      });
      if (!error && data?.success && data?.settings) {
        setSettings(data.settings);
      }
    } catch (err) {
      console.error('Failed to load SideUp settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadLogs = async () => {
    setLoadingLogs(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-write', {
        headers: { Authorization: `Bearer ${adminToken}` },
        body: { action: 'list-sideup-logs', limit: 30 },
      });
      if (!error && data?.success) {
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error('Failed to load SideUp logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const persistSettings = async (next: Partial<SideUpSettingsData>) => {
    const merged = { ...settings, ...next };
    setSettings(merged);
    setSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-write', {
        headers: { Authorization: `Bearer ${adminToken}` },
        body: {
          action: 'save-sideup-settings',
          enabled: merged.enabled,
          testMode: merged.testMode,
        },
      });
      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || 'Failed to save SideUp settings');
      }
      if (data.settings) {
        setSettings(data.settings);
      }
      toast({
        title: 'SideUp settings saved',
        description: !merged.enabled
          ? 'SideUp integration is OFF. Orders behave normally with no SideUp calls.'
          : merged.testMode
          ? 'SideUp integration is ON in Test Mode (COD = 0 EGP).'
          : 'SideUp integration is ON in LIVE Mode (COD = 0 EGP).',
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Failed to save SideUp settings',
        description: err?.message || 'Please try again.',
      });
      await loadSettings();
    } finally {
      setSaving(false);
    }
  };

  const copyWebhookUrl = () => {
    navigator.clipboard.writeText(SIDEUP_WEBHOOK_URL);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
    toast({ title: 'Webhook URL copied', description: SIDEUP_WEBHOOK_URL });
  };

  return (
    <div className="bg-card border border-border rounded-xl p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <Truck className="w-5 h-5 text-primary" />
              SideUp Logistics Integration (Egypt Open API)
            </h2>
            <span
              className={
                settings.enabled
                  ? 'text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-semibold'
                  : 'text-xs px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground font-medium'
              }
            >
              {settings.enabled ? 'Integration ON' : 'Integration OFF'}
            </span>
            <span
              className={
                settings.testMode
                  ? 'text-xs px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 font-semibold'
                  : 'text-xs px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30 font-semibold'
              }
            >
              {settings.testMode ? 'Test Mode' : 'Live Mode'}
            </span>
          </div>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Automatically creates prepaid SideUp shipments (COD = 0 EGP) when XPay or InstaPay orders are confirmed. Never blocks customer checkout.
          </p>
        </div>

        {loading ? (
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        ) : (
          <div className="flex flex-wrap items-center gap-5 shrink-0">
            <div className="flex items-center gap-2.5">
              {saving && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
              <Label htmlFor="sideup-enabled-switch" className="text-sm font-medium cursor-pointer">
                SideUp integration
              </Label>
              <Switch
                id="sideup-enabled-switch"
                checked={settings.enabled}
                onCheckedChange={(checked) => persistSettings({ enabled: checked })}
                disabled={saving}
              />
            </div>

            <div className="flex items-center gap-2.5">
              <Label htmlFor="sideup-testmode-switch" className="text-sm font-medium cursor-pointer">
                Test mode
              </Label>
              <Switch
                id="sideup-testmode-switch"
                checked={settings.testMode}
                onCheckedChange={(checked) => persistSettings({ testMode: settings.isBeta ? true : checked })}
                disabled={saving || settings.isBeta}
              />
            </div>
          </div>
        )}
      </div>

      {/* Server-side Secret Status & Shipping Rules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border/60">
        <div className="rounded-lg bg-muted/40 border border-border/60 p-4 space-y-2.5 text-sm">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span>Server-Side Secrets (Supabase Edge Secrets)</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <code className="font-mono text-muted-foreground">SIDEUP_EMAIL</code>
            {settings.hasEmail ? (
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                <CheckCircle className="w-3.5 h-3.5" /> Configured
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> Not set
              </span>
            )}
          </div>
          <div className="flex items-center justify-between text-xs">
            <code className="font-mono text-muted-foreground">Merchant password</code>
            {settings.hasPassword ? (
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                <CheckCircle className="w-3.5 h-3.5" /> Configured
              </span>
            ) : (
              <span className="text-amber-600 dark:text-amber-400">Not set</span>
            )}
          </div>
          <div className="flex items-center justify-between gap-3 text-xs">
            <code className="font-mono text-muted-foreground">SIDEUP_API_BASE_URL</code>
            <span className="font-mono text-right">{settings.baseHost} ({settings.isBeta ? 'beta' : 'production'})</span>
          </div>
          {settings.isBeta && (
            <p className="rounded border border-amber-500/40 bg-amber-500/10 p-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
              BETA host — not live shipments. Test mode is locked ON.
            </p>
          )}
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Secrets live exclusively in Supabase Edge Function secrets and are never exposed to the browser.
          </p>
        </div>

        <div className="rounded-lg bg-muted/40 border border-border/60 p-4 space-y-2.5 text-sm">
          <p className="font-semibold text-foreground">Prepaid & Customer Shipping Policy</p>
          <ul className="text-xs text-muted-foreground space-y-1">
            <li>
              • COD sent to SideUp: <strong className="text-foreground">Always 0.00 EGP</strong> (<code className="font-mono">zero_cash_collection: true</code>)
            </li>
            <li>
              • Customer flat shipping: <strong className="text-foreground">{settings.shippingFlatEgp} EGP</strong> (free strictly over{' '}
              <strong className="text-foreground">{settings.shippingFreeThresholdEgp.toLocaleString()} EGP</strong>)
            </li>
            <li>
              • Mode behavior:{' '}
              {settings.testMode ? (
                <span className="text-amber-600 dark:text-amber-400 font-medium">
                  {settings.isBeta ? 'Shipments use the beta Merchant API' : 'Production shipment creation is paused'}
                </span>
              ) : (
                <span className="text-blue-600 dark:text-blue-400 font-medium">
                  Live shipments sent to {settings.baseHost}
                </span>
              )}
            </li>
          </ul>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">SideUp webhook endpoint (inactive)</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 truncate rounded-md border border-border bg-muted/50 px-3 py-2 text-xs font-mono">
              {SIDEUP_WEBHOOK_URL}
            </code>
            <Button type="button" variant="outline" size="sm" className="h-9 shrink-0 gap-1.5" onClick={copyWebhookUrl}>
              {copiedWebhook ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              Copy
            </Button>
          </div>
        </div>
      </div>

      <SideUpOperations adminToken={adminToken} />
      <SideUpDiagnostic adminToken={adminToken} />

      {/* Collapsible SideUp API & Webhook Logs */}
      <div className="pt-2 border-t border-border/60">
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1.5 text-xs px-2"
            onClick={() => {
              const next = !showLogs;
              setShowLogs(next);
              if (next) loadLogs();
            }}
          >
            {showLogs ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            {showLogs ? 'Hide SideUp API Logs' : 'View Recent SideUp API & Error Logs'}
          </Button>
          {showLogs && (
            <Button type="button" variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={loadLogs} disabled={loadingLogs}>
              <RefreshCcw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
              Refresh Logs
            </Button>
          )}
        </div>

        {showLogs && (
          <div className="mt-3 rounded-lg border border-border overflow-hidden">
            {loadingLogs ? (
              <div className="py-6 flex justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
            ) : logs.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No SideUp API logs recorded yet.</p>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-border text-xs">
                {logs.map((log) => (
                  <details key={log.id} className="p-3 bg-card/60">
                    <summary className="cursor-pointer list-none flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-foreground">
                          {log.order_reference || 'SideUp'}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
                            log.mode === 'test'
                              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                              : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                          }`}
                        >
                          {log.mode}
                        </span>
                        <span className="font-medium text-muted-foreground">{log.action}</span>
                        {log.attempt > 1 && (
                          <span className="text-[11px] text-muted-foreground">(attempt #{log.attempt})</span>
                        )}
                        {log.response_status !== null && (
                          <span
                            className={`font-mono px-1.5 py-0.5 rounded text-[11px] ${
                              log.response_status >= 200 && log.response_status < 300
                                ? 'bg-emerald-500/10 text-emerald-600'
                                : 'bg-red-500/10 text-red-600'
                            }`}
                          >
                            HTTP {log.response_status}
                          </span>
                        )}
                      </div>
                      {log.error_message && (
                        <p className="text-destructive truncate" title={log.error_message}>
                          {log.error_message}
                        </p>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground shrink-0">
                      {new Date(log.created_at).toLocaleString('en-EG')}
                    </span>
                    </summary>
                    <div className="space-y-2 pt-2">
                      <p>{log.endpoint || '—'} · {log.response_status == null ? 'No HTTP response' : `HTTP ${log.response_status}`}
                        {log.duration_ms != null ? ` · ${log.duration_ms} ms` : ''}
                        {log.content_type ? ` · ${log.content_type}` : ''}</p>
                      <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded bg-muted p-2">
                        {JSON.stringify({ request: log.request_payload, response: log.response_body }, null, 2)}
                      </pre>
                      <SideUpCopyButton value={JSON.stringify(log, null, 2)} />
                    </div>
                  </details>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
