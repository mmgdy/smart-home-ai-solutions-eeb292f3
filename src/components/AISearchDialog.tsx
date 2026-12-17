import { useEffect, useRef, useState } from 'react';
import { Search, Sparkles, Loader2, X, ExternalLink, Bot, User } from 'lucide-react';
import MagnifierIcon from '@/components/icons/magnifier-icon';
import ArrowNarrowRightIcon from '@/components/icons/arrow-narrow-right-icon';
import { useAnimatedIconTrigger } from '@/components/icons/AnimatedIconAction';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '@/integrations/supabase/config';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ADVISOR_MODEL_TAG,
  extractProductSlugsFromMarkdown,
  generateSmartClientAdvice,
  isLegacyFallbackResponse,
  normalizeAssistantLinks,
} from '@/lib/smartAdvisorClient';
import { fetchHiddenProductIds, isProductHidden } from '@/lib/productVisibility';

type Msg = { role: 'user' | 'assistant'; content: string };

function SearchProductMiniCard({ slug, onNavigate }: { slug: string; onNavigate: () => void }) {
  const { formatPrice } = useLanguage();
  const { data: product } = useQuery({
    queryKey: ['ai-product-card', slug],
    queryFn: async () => {
      const [{ data }, hiddenIds] = await Promise.all([
        supabase
          .from('products')
          .select('id, name, price, image_url, slug, is_published')
          .eq('slug', slug)
          .maybeSingle(),
        fetchHiddenProductIds(),
      ]);
      if (!data || isProductHidden(data as any, hiddenIds)) return null;
      return data;
    },
    staleTime: 60_000,
  });
  if (!product) return null;
  return (
    <Link
      to={`/products/${product.slug}`}
      onClick={onNavigate}
      className="flex items-center gap-3 p-2 rounded-xl border border-border bg-background hover:border-primary/50 transition-colors"
    >
      <img
        src={product.image_url || '/placeholder.svg'}
        alt={product.name}
        loading="lazy"
        decoding="async"
        className="w-12 h-12 rounded-lg object-contain p-1 flex-shrink-0 bg-muted/30 border border-border/40"
        onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/placeholder.svg'; }}
      />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold truncate">{product.name}</p>
        <p className="text-xs font-bold text-primary">{formatPrice(product.price)}</p>
      </div>
      <ExternalLink className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
    </Link>
  );
}

export function AISearchDialog() {
  const { isRTL } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { iconRef: searchIconRef, triggerProps: searchTrigger } = useAnimatedIconTrigger();
  const { iconRef: askArrowRef, triggerProps: askTrigger } = useAnimatedIconTrigger();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 60);
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const ask = async (q?: string) => {
    const text = (q ?? query).trim();
    if (!text || busy) return;
    setQuery('');
    setBusy(true);
    const nextHistory: Msg[] = [...messages, { role: 'user', content: text }, { role: 'assistant', content: '' }];
    setMessages(nextHistory);

    try {
      const { data: sess } = await supabase.auth.getSession();
      const accessToken = sess.session?.access_token ?? SUPABASE_PUBLISHABLE_KEY;
      let resp = await fetch('/api/smart-home-consultant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_PUBLISHABLE_KEY,
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          query: text,
          language: isRTL ? 'ar' : 'en',
          history: messages,
        }),
      });
      if (!resp.ok || !resp.body || !(resp.headers.get('content-type') || '').includes('text/event-stream')) {
        resp = await fetch(`${SUPABASE_URL}/functions/v1/site-assistant`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': SUPABASE_PUBLISHABLE_KEY,
            'Authorization': `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            query: text,
            language: isRTL ? 'ar' : 'en',
            history: messages,
          }),
        });
      }
      if (!resp.ok || !resp.body) throw new Error(await resp.text());
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      let acc = '';
      let verifiedV2 = resp.headers.get('x-advisor-version') === '2';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;
          try {
            const j = JSON.parse(payload);
            if (typeof j?.model === 'string') {
              if (j.model === ADVISOR_MODEL_TAG) verifiedV2 = true;
              else if (!verifiedV2) {
                try { await reader.cancel(); } catch { /* ignore */ }
                throw new Error('stale-v1-assistant');
              }
            }
            const delta = j?.choices?.[0]?.delta?.content ?? '';
            if (delta) {
              if (!verifiedV2) {
                try { await reader.cancel(); } catch { /* ignore */ }
                throw new Error('stale-v1-assistant');
              }
              acc += delta;
              setMessages((prev) => {
                const arr = [...prev];
                arr[arr.length - 1] = { role: 'assistant', content: normalizeAssistantLinks(acc) };
                return arr;
              });
            }
          } catch (innerErr: any) {
            if (innerErr?.message === 'stale-v1-assistant') throw innerErr;
          }
        }
      }

      // If the remote edge function returned an older generic template, upgrade it with smart grounded advice
      if (!acc.trim() || isLegacyFallbackResponse(acc)) {
        const smartText = await generateSmartClientAdvice(text, isRTL);
        setMessages((prev) => {
          const arr = [...prev];
          arr[arr.length - 1] = { role: 'assistant', content: smartText };
          return arr;
        });
      }
    } catch {
      try {
        const smartText = await generateSmartClientAdvice(text, isRTL);
        setMessages((prev) => {
          const arr = [...prev];
          arr[arr.length - 1] = { role: 'assistant', content: smartText };
          return arr;
        });
      } catch {
        setMessages((prev) => {
          const arr = [...prev];
          arr[arr.length - 1] = {
            role: 'assistant',
            content: isRTL ? 'حدث خطأ. حاول مرة أخرى.' : 'Something went wrong. Please try again.',
          };
          return arr;
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const suggestions = isRTL
    ? ['أفضل باقة لشقة 3 غرف', 'قفل ذكي أقل من 3000 جنيه', 'كاميرا خارجية للمنزل', 'إضاءة ذكية لغرفة المعيشة']
    : ['Best bundle for a 3-bedroom apartment', 'Smart lock under 3000 EGP', 'Outdoor security camera', 'Smart lighting for the living room'];

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="h-11 w-11 xl:h-9 xl:w-9 rounded-full hover:bg-foreground/5 relative shrink-0"
        onClick={() => setOpen(true)}
        aria-label="AI Search"
        {...searchTrigger}
      >
        <MagnifierIcon ref={searchIconRef} size={17} strokeWidth={2} />
        <Sparkles className="absolute top-1.5 right-1.5 xl:-top-0.5 xl:-right-0.5 h-2.5 w-2.5 text-primary" />
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center bg-black/70 backdrop-blur-sm p-4 pt-[8vh]"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-card border border-border shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            onClick={(e) => e.stopPropagation()}
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
              <div className="flex items-center gap-1.5 text-primary">
                <Sparkles className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  {isRTL ? 'بحث ومستشار بالذكاء الاصطناعي' : 'AI Smart Search'}
                </span>
              </div>
              <div className="flex-1" />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => { e.preventDefault(); ask(); }}
              className="px-4 py-3 border-b border-border"
            >
              <div className="flex items-center gap-2 rounded-xl bg-background border border-border focus-within:border-primary transition-colors px-3 py-2.5">
                <Search className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isRTL ? 'اسأل عن أي منتج أو باقة أو ميزانية...' : 'Ask about any product, bundle, or budget...'}
                  className="flex-1 bg-transparent outline-none text-sm placeholder:text-muted-foreground"
                  disabled={busy}
                />
                {busy && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                {!busy && query && (
                  <Button type="submit" size="sm" className="min-h-[44px] sm:min-h-[36px] gap-1" {...askTrigger}>
                    {isRTL ? 'اسأل' : 'Ask'}
                    <ArrowNarrowRightIcon ref={askArrowRef} size={14} strokeWidth={2} className={cn(isRTL && 'rotate-180')} />
                  </Button>
                )}
              </div>
            </form>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">
                    {isRTL ? 'جرّب' : 'Try asking'}
                  </p>
                  <div className="grid gap-2">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        onClick={() => ask(s)}
                        className="text-start text-sm px-3 py-2.5 rounded-lg border border-border bg-background/50 hover:border-primary hover:bg-primary/5 transition-all"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m, i) => (
                  <MessageBubble
                    key={i}
                    msg={m}
                    isStreaming={busy && i === messages.length - 1}
                    onClose={() => setOpen(false)}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function MessageBubble({
  msg,
  isStreaming,
  onClose,
}: {
  msg: Msg;
  isStreaming: boolean;
  onClose: () => void;
}) {
  const isUser = msg.role === 'user';
  const normalizedContent = normalizeAssistantLinks(msg.content);
  const slugs = !isUser && !isStreaming ? extractProductSlugsFromMarkdown(normalizedContent) : [];

  return (
    <div className={cn('flex gap-2.5', isUser ? 'justify-end' : 'justify-start')}>
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
          <Bot className="h-3.5 w-3.5 text-primary" />
        </div>
      )}
      <div
        className={cn(
          'max-w-[88%] rounded-2xl px-4 py-3 text-sm shadow-sm',
          isUser
            ? 'bg-primary text-primary-foreground whitespace-pre-wrap'
            : 'bg-muted/80 border border-border/50 text-foreground',
        )}
      >
        {isUser ? (
          <span>{msg.content}</span>
        ) : (
          <>
            <div className="prose prose-sm dark:prose-invert max-w-none font-body text-[13.5px] leading-relaxed [&_p]:my-1.5 [&_ul]:my-1.5 [&_ul]:ps-5 [&_li]:my-0.5 [&_h3]:font-display [&_h3]:text-sm [&_h3]:font-bold [&_h3]:mt-2.5 [&_h3]:mb-1 [&_strong]:text-primary">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h2: ({ children }) => (
                    <h2 className="block font-display text-sm font-bold text-foreground mt-3.5 mb-1.5 first:mt-0">{children}</h2>
                  ),
                  h3: ({ children }) => (
                    <h3 className="block font-display text-sm font-bold text-foreground mt-3.5 mb-1.5 first:mt-0">{children}</h3>
                  ),
                  a: ({ href, children }) => {
                    const cleanHref = href?.replace(/^https?:\/\/(?:www\.)?azkasmart\.com/i, '') || '';
                    if (/^\/products\/?(?:[?#].*)?$/i.test(cleanHref)) {
                      return <span>{children}</span>;
                    }
                    if (cleanHref.startsWith('/')) {
                      return (
                        <Link
                          to={cleanHref}
                          onClick={onClose}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary font-semibold no-underline transition-colors"
                        >
                          🛒 {children}
                        </Link>
                      );
                    }
                    return (
                      <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                        {children}
                      </a>
                    );
                  },
                }}
              >
                {normalizedContent}
              </ReactMarkdown>
            </div>
            {slugs.length > 0 && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {slugs.slice(0, 4).map((slug) => (
                  <SearchProductMiniCard key={slug} slug={slug} onNavigate={onClose} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
      {isUser && (
        <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-0.5">
          <User className="h-3.5 w-3.5 text-primary-foreground" />
        </div>
      )}
    </div>
  );
}
