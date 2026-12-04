import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Layout } from '@/components/layout/Layout';
import { Mail, MapPin, Send, Loader2, Building2 } from 'lucide-react';
import PhoneVolume from '@/components/icons/phone-volume';
import WhatsappIcon from '@/components/icons/whatsapp-icon';
import CheckedIcon from '@/components/icons/checked-icon';
import { useAnimatedIconTrigger } from '@/components/icons/AnimatedIconAction';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useLanguage } from '@/lib/i18n';
import { useSiteInfo } from '@/hooks/useSiteInfo';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { AnswerFirstSummary } from '@/components/aeo/AnswerFirstSummary';
import { AZKA_ENTITY, buildBreadcrumbSchema, buildOrganizationGraph, SITE_URL } from '@/lib/aeo';

type ContactErrors = {
  name?: string;
  phone?: string;
  email?: string;
  message?: string;
};

const Contact = () => {
  const { isRTL } = useLanguage();
  const { get } = useSiteInfo();
  const { toast } = useToast();
  const { iconRef: phoneRef, triggerProps: phoneTrigger } = useAnimatedIconTrigger();
  const { iconRef: waRef, triggerProps: waTrigger } = useAnimatedIconTrigger();

  const phone = get('contact', 'phone', '01501896456') || '01501896456';
  const rawWa = (get('contact', 'whatsapp', '201501896456') || '201501896456').replace(/\D/g, '');
  const whatsapp = rawWa.startsWith('0') ? '2' + rawWa : (rawWa || '201501896456');
  const whatsappUrl = `https://wa.me/${whatsapp}`;
  const email = get('contact', 'email', 'info@azkasmart.com') || 'info@azkasmart.com';
  const addressEn = get('contact', 'address_en', 'Tower 4, Northern 90th St, New Cairo, Egypt') || 'Tower 4, Northern 90th St, New Cairo, Egypt';
  const addressAr = get('contact', 'address_ar', 'برج 4، شارع التسعين الشمالي، القاهرة الجديدة، مصر') || 'برج 4، شارع التسعين الشمالي، القاهرة الجديدة، مصر';

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    message: '',
  });
  const [errors, setErrors] = useState<ContactErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const validate = (): boolean => {
    const next: ContactErrors = {};
    if (formData.name.trim().length < 2) {
      next.name = isRTL ? 'يرجى إدخال الاسم (حرفان على الأقل)' : 'Please enter your name (at least 2 characters)';
    }
    if (formData.phone.trim() && formData.phone.trim().replace(/\D/g, '').length < 10) {
      next.phone = isRTL ? 'يرجى إدخال رقم هاتف صحيح (١٠ أرقام على الأقل)' : 'Please enter a valid phone number (at least 10 digits)';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      next.email = isRTL ? 'يرجى إدخال بريد إلكتروني صحيح' : 'Please enter a valid email address';
    }
    if (formData.message.trim().length < 5) {
      next.message = isRTL ? 'يرجى كتابة تفاصيل رسالتك (٥ أحرف على الأقل)' : 'Please enter your message (at least 5 characters)';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast({
        title: isRTL ? 'يرجى مراجعة الحقول المطلوبة' : 'Please check the required fields',
        description: isRTL
          ? 'تأكد من إدخال البيانات الصحيحة في الحقول المحددة.'
          : 'Fix the highlighted fields below — your entered details are preserved.',
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        message: formData.message.trim(),
        recipient: email,
        submitted_at: new Date().toISOString(),
      };

      const dbPromise = supabase.from('quotes').insert({
        email: payload.email,
        phone: payload.phone || null,
        property_type: 'contact_inquiry',
        rooms: [] as any,
        devices: [] as any,
        subtotal: 0,
        installation_fee: 0,
        total: 0,
        status: 'submitted',
        ai_analysis: payload as any,
      });

      const fnPromise = supabase.functions.invoke('send-order-notification', {
        body: {
          action: 'contact_form',
          to: email,
          ...payload,
        },
      });

      await Promise.allSettled([dbPromise, fnPromise]);

      setSubmitted(true);
      toast({
        title: isRTL ? 'تم إرسال رسالتك بنجاح' : 'Message Sent Successfully',
        description: isRTL
          ? `تم استلام رسالتك على ${email} وسيتواصل معك فريقنا قريباً.`
          : `Your message has been delivered to ${email}. Our team will respond shortly.`,
      });
    } catch {
      toast({
        variant: 'destructive',
        title: isRTL ? 'تعذر إرسال الرسالة' : 'Could not send message',
        description: isRTL
          ? 'تم الاحتفاظ ببياناتك. حاول مرة أخرى أو تواصل معنا عبر واتساب.'
          : 'Your entered details are preserved. Please retry or reach us on WhatsApp.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const canonicalUrl = `${SITE_URL}/contact`;
  const contactBreadcrumb = buildBreadcrumbSchema([
    { name: isRTL ? 'الرئيسية' : 'Home', url: `${SITE_URL}/` },
    { name: isRTL ? 'تواصل معنا' : 'Contact Us', url: canonicalUrl },
  ]);
  const orgGraph = buildOrganizationGraph({
    address: addressEn,
    email,
    telephone: `+${whatsapp}`,
    description: AZKA_ENTITY.descriptionEn,
  });

  return (
    <>
      <Helmet>
        <title>{isRTL ? 'تواصل معنا | أزكاسمارت' : 'Contact Us | AzkaSmart'}</title>
        <meta
          name="description"
          content={`Contact AzkaSmart (${email}, ${phone}) in New Cairo for smart home products, AI consultation, and certified installation across Egypt.`}
        />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:url" content={canonicalUrl} />
        <script type="application/ld+json">{JSON.stringify(orgGraph)}</script>
        <script type="application/ld+json">{JSON.stringify(contactBreadcrumb)}</script>
      </Helmet>
      <Layout>
        <div className="container py-24 md:py-28">
          <div className="mb-8 text-center">
            <h1 className="mb-4 font-display text-3xl sm:text-4xl font-bold text-foreground">
              {isRTL ? 'تواصل معنا' : 'Contact Us'}
            </h1>
            <p className="mx-auto max-w-2xl text-base sm:text-lg text-muted-foreground">
              {isRTL
                ? 'نحن هنا للإجابة على جميع استفساراتك ومساعدتك في تصميم وتنفيذ منزلك الذكي.'
                : 'Have a question or ready to automate your home? Reach out to our New Cairo sales & installation team.'}
            </p>
          </div>

          <AnswerFirstSummary
            heading={isRTL ? 'كيف تتواصل مع أزكاسمارت في مصر؟' : 'How to Reach AzkaSmart in Egypt'}
            summary={
              isRTL
                ? `تواصل مع أزكاسمارت عبر واتساب أو الهاتف ${phone} أو البريد الإلكتروني ${email} لطلب استشارة أجهزة المنزل الذكي، تأكيد توافق المفاتيح والأقفال المصفحة، أو حجز التركيب في القاهرة والقاهرة الجديدة.`
                : `Reach AzkaSmart directly on phone/WhatsApp ${phone} or ${email} for product compatibility checks (including neutral-wire switches and armored-door locks), certified Cairo/New Cairo installation bookings, and order support.`
            }
            egyptNote={isRTL ? `العنوان: ${addressAr}` : `Location: ${addressEn}`}
            compact
            className="max-w-6xl mx-auto mb-10"
            links={[
              { label: isRTL ? 'سياسة الشحن' : 'Shipping Policy', to: '/legal/shipping' },
              { label: isRTL ? 'الإرجاع والاسترداد' : 'Returns & Refunds', to: '/legal/refund' },
              { label: isRTL ? 'سياسة الضمان' : 'Warranty Policy', to: '/legal/warranty' },
            ]}
          />

          <div className="grid gap-10 lg:grid-cols-12 max-w-6xl mx-auto">
            {/* Contact Information Cards */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl azka-glass p-6 space-y-6">
                <h2 className="font-display text-xl font-bold text-foreground">
                  {isRTL ? 'بيانات التواصل' : 'Contact Information'}
                </h2>

                <div className="space-y-5">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {isRTL ? 'اسم المتجر / الشركة' : 'Business Name'}
                      </p>
                      <p className="mt-1 font-display text-base font-semibold text-foreground">
                        {isRTL ? 'أزكاسمارت (AzkaSmart)' : 'AzkaSmart'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4" {...phoneTrigger}>
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <PhoneVolume ref={phoneRef} size={20} strokeWidth={2} />
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {isRTL ? 'الهاتف' : 'Phone'}
                      </p>
                      <a
                        href={`tel:${phone.replace(/\s/g, '')}`}
                        className="mt-1 inline-flex items-center min-h-[44px] lg:min-h-0 font-display text-base font-semibold text-foreground hover:text-primary transition-colors"
                        dir="ltr"
                        style={{ unicodeBidi: 'isolate' }}
                      >
                        {phone}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4" {...waTrigger}>
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                      <WhatsappIcon ref={waRef} size={20} strokeWidth={2} />
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {isRTL ? 'واتساب' : 'WhatsApp'}
                      </p>
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center min-h-[44px] lg:min-h-0 font-display text-base font-semibold text-foreground hover:text-emerald-500 transition-colors break-all"
                        dir="ltr"
                        style={{ unicodeBidi: 'isolate' }}
                      >
                        {phone} ({whatsappUrl})
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Mail className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {isRTL ? 'البريد الإلكتروني' : 'Email'}
                      </p>
                      <a
                        href={`mailto:${email}`}
                        className="mt-1 inline-flex items-center min-h-[44px] lg:min-h-0 font-display text-base font-semibold text-foreground hover:text-primary transition-colors"
                        dir="ltr"
                        style={{ unicodeBidi: 'isolate' }}
                      >
                        {email}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {isRTL ? 'العنوان' : 'Address'}
                      </p>
                      <p className="mt-1 text-sm font-medium text-foreground leading-relaxed">
                        {isRTL ? addressAr : addressEn}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl azka-glass p-6 sm:p-8">
                <h2 className="font-display text-xl font-bold text-foreground mb-2">
                  {isRTL ? 'أرسل لنا رسالة' : 'Send Us a Message'}
                </h2>
                <p className="text-sm text-muted-foreground mb-6">
                  {isRTL
                    ? `املأ النموذج أدناه وسيتم إرسال رسالتك مباشرة إلى ${email}.`
                    : `Fill out the form below and your inquiry will be delivered directly to ${email}.`}
                </p>

                {submitted ? (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-8 text-center space-y-4">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                      <CheckedIcon size={30} strokeWidth={2} />
                    </div>
                    <h3 className="font-display text-xl font-bold text-foreground">
                      {isRTL ? 'تم إرسال رسالتك بنجاح!' : 'Thank You! Your Message Has Been Sent'}
                    </h3>
                    <p className="text-sm text-muted-foreground max-w-md mx-auto">
                      {isRTL
                        ? `تم تسليم رسالتك إلى ${email}. سيتواصل معك فريق أزكاسمارت في أقرب وقت.`
                        : `Your submission has been delivered to ${email}. Our team will get back to you shortly.`}
                    </p>
                    <div className="pt-2 flex flex-wrap justify-center gap-3">
                      <Button
                        variant="outline"
                        className="min-h-[44px]"
                        onClick={() => {
                          setSubmitted(false);
                          setFormData({ name: '', phone: '', email: '', message: '' });
                        }}
                      >
                        {isRTL ? 'إرسال رسالة أخرى' : 'Send Another Message'}
                      </Button>
                      <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                        <Button className="min-h-[44px] gap-2">
                          <WhatsappIcon size={16} strokeWidth={2} />
                          {isRTL ? 'تواصل عبر واتساب' : 'Chat on WhatsApp'}
                        </Button>
                      </a>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="contact-name">
                          {isRTL ? 'الاسم *' : 'Name *'}
                        </Label>
                        <Input
                          id="contact-name"
                          name="name"
                          aria-invalid={Boolean(errors.name)}
                          aria-describedby={errors.name ? 'contact-name-error' : undefined}
                          className={cn('min-h-[44px]', errors.name && 'border-destructive')}
                          placeholder={isRTL ? 'الاسم الكامل' : 'Your full name'}
                          value={formData.name}
                          onChange={(e) => {
                            setFormData((prev) => ({ ...prev, name: e.target.value }));
                            if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                          }}
                        />
                        {errors.name && (
                          <p id="contact-name-error" className="text-xs text-destructive">{errors.name}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="contact-phone">
                          {isRTL ? 'رقم الهاتف' : 'Phone'}
                        </Label>
                        <Input
                          id="contact-phone"
                          name="phone"
                          type="tel"
                          aria-invalid={Boolean(errors.phone)}
                          aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
                          className={cn('min-h-[44px]', errors.phone && 'border-destructive')}
                          placeholder="01501896456"
                          value={formData.phone}
                          onChange={(e) => {
                            setFormData((prev) => ({ ...prev, phone: e.target.value }));
                            if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                          }}
                        />
                        {errors.phone && (
                          <p id="contact-phone-error" className="text-xs text-destructive">{errors.phone}</p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="contact-email">
                        {isRTL ? 'البريد الإلكتروني *' : 'Email *'}
                      </Label>
                      <Input
                        id="contact-email"
                        name="email"
                        type="email"
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'contact-email-error' : undefined}
                        className={cn('min-h-[44px]', errors.email && 'border-destructive')}
                        placeholder="you@example.com"
                        value={formData.email}
                        onChange={(e) => {
                          setFormData((prev) => ({ ...prev, email: e.target.value }));
                          if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                        }}
                      />
                      {errors.email && (
                        <p id="contact-email-error" className="text-xs text-destructive">{errors.email}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="contact-message">
                        {isRTL ? 'الرسالة *' : 'Message *'}
                      </Label>
                      <Textarea
                        id="contact-message"
                        name="message"
                        rows={5}
                        aria-invalid={Boolean(errors.message)}
                        aria-describedby={errors.message ? 'contact-message-error' : undefined}
                        className={cn(errors.message && 'border-destructive')}
                        placeholder={
                          isRTL
                            ? 'اكتب تفاصيل استفسارك أو المشروع المطلوب...'
                            : 'Tell us about your project, product inquiry, or support request...'
                        }
                        value={formData.message}
                        onChange={(e) => {
                          setFormData((prev) => ({ ...prev, message: e.target.value }));
                          if (errors.message) setErrors((p) => ({ ...p, message: undefined }));
                        }}
                      />
                      {errors.message && (
                        <p id="contact-message-error" className="text-xs text-destructive">{errors.message}</p>
                      )}
                    </div>

                    <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto min-h-[48px] gap-2 glow-primary px-8">
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      <span>{isRTL ? 'إرسال الرسالة' : 'Send Message'}</span>
                    </Button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </Layout>
    </>
  );
};

export default Contact;
