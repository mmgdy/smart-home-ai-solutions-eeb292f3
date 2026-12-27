import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

type Step = { status: number | null; ok: boolean; response: unknown; contentType: string | null };
type Diagnostic = {
  host: string;
  beta: boolean;
  testMode: boolean;
  credentialsSet: boolean;
  login: Step | null;
  expiresAt: string | null;
  read: Step | null;
  profile: Step | null;
  shipment: { response_status: number | null; response_body: unknown; content_type: string | null;
    order_reference: string; created_at: string; error_message: string | null } | null;
  interpretation: string;
};

export function SideUpCopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [feedback, setFeedback] = useState('');
  return (
    <Button type="button" variant="outline" size="sm" onClick={async () => {
      try {
        await navigator.clipboard.writeText(value);
        setFeedback('Copied');
      } catch {
        setFeedback('Copy unavailable');
      }
    }}>
      {feedback || label}
    </Button>
  );
}

export function SideUpDiagnostic({ adminToken }: { adminToken: string }) {
  const [result, setResult] = useState<Diagnostic>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async () => {
    setBusy(true);
    setError('');
    try {
      const { data, error } = await supabase.functions.invoke('admin-write', {
        headers: { Authorization: `Bearer ${adminToken}` },
        body: { action: 'test-sideup-connection' },
      });
      if (error || !data?.success) throw new Error('SideUp connection test failed');
      setResult(data.diagnostic);
    } catch {
      setError('Could not complete the SideUp connection test.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-2 border-t pt-4">
      <Button type="button" variant="outline" disabled={busy} onClick={run}>
        {busy ? 'Testing SideUp connection…' : 'Test SideUp connection'}
      </Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {result && (
        <div className="space-y-3 text-sm">
          <p>{result.host} · {result.beta ? 'Beta' : 'Production'} · Test Mode {result.testMode ? 'ON' : 'OFF'}</p>
          <p>Credentials {result.credentialsSet ? '✓' : '✗'}</p>
          <p>{result.interpretation}</p>
          {([
            ['Login', result.login],
            ['Read access', result.read],
            ['Merchant profile', result.profile],
          ] as const).map(([label, step]) => (
            <details key={label}>
              <summary className="cursor-pointer">{label} {step ? (step.ok ? '✓' : '✗') : '—'}
                {step?.status ? ` · HTTP ${step.status}` : ''}
              </summary>
              {label === 'Login' && result.expiresAt && <p>Expires {new Date(result.expiresAt).toLocaleString()}</p>}
              <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all rounded bg-muted p-2 text-xs">
                {step ? JSON.stringify(step.response, null, 2) : 'Not run'}
              </pre>
            </details>
          ))}
          <div>
            <p>Shipment creation {result.shipment?.response_status
              ? (result.shipment.response_status < 300 ? '✓' : '✗') : '—'}</p>
            {result.shipment && (
              <>
                <p>{result.shipment.order_reference} · {result.shipment.error_message || `HTTP ${result.shipment.response_status}`}
                  {result.shipment.content_type ? ` · ${result.shipment.content_type}` : ''}</p>
                <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded bg-muted p-2 text-xs">
                  {JSON.stringify(result.shipment.response_body, null, 2)}
                </pre>
                <SideUpCopyButton label="Copy error" value={JSON.stringify(result.shipment, null, 2)} />
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
