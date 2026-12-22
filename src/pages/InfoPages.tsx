import { useState } from 'react';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { useStore } from '../lib/store';
import { apiRequest } from '../lib/api';

const FAQS = [
  {
    q: 'How does WhatsApp checkout work?',
    a: 'Add your items or custom 3D garment to the bag and submit your delivery address. We save your order with a unique Order ID first, then open our official WhatsApp (+94704104377) with your full itemized order ready to confirm. Orders are never marked paid until our team confirms.',
  },
  {
    q: 'What fabric weight do you use for FELLOW T-shirts?',
    a: 'Our core streetwear silhouettes use 280–295 GSM pre-shrunk combed organic cotton jersey with thick 2.5cm ribbed collars and double-needle hems.',
  },
  {
    q: 'How long does custom 3D printing take?',
    a: 'Custom garments are inspected from your exported high-resolution print files and typically print within 2–4 business days before dispatch.',
  },
  {
    q: 'Do you ship internationally?',
    a: 'Yes. We offer islandwide courier delivery across Sri Lanka (free over LKR 12,000) and international express dispatch arranged via WhatsApp.',
  },
  {
    q: 'What is your return and exchange policy?',
    a: 'Unworn standard collection garments with original tags may be exchanged within 7 days of delivery. Custom-printed 3D pieces are non-refundable unless damaged or misprinted.',
  },
];

export function AboutPage() {
  const { settings, navigate } = useStore();
  return (
    <div className="min-h-screen bg-[#03040A] px-6 lg:px-10 py-16">
      <div className="max-w-5xl mx-auto space-y-14">
        <div>
          <p className="text-xs tracking-[0.16em] uppercase text-[#8EC5FF] mb-3">Our Identity</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white tracking-tight">
            Built for Global Street Culture.
          </h1>
          <p className="text-base sm:text-lg text-[#AAB4C3] leading-relaxed mt-6 max-w-3xl">
            {settings.brandStory}
          </p>
        </div>

        <div className="aspect-[16/9] overflow-hidden border border-white/10 bg-[#080D1C]">
          <img
            src="/src/assets/images/collection_srilankan_colombo_1797778300965.jpg"
            alt="FELLOW Colombo editorial lookbook"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-6 border-t border-white/[0.08]">
          <div>
            <p className="font-display text-xl text-white mb-2">Heavyweight Craft</p>
            <p className="text-sm text-[#AAB4C3] leading-relaxed">Dense combed jersey, structured dropped shoulders, and colorfast ink engineered for daily wear.</p>
          </div>
          <div>
            <p className="font-display text-xl text-white mb-2">Original Artwork</p>
            <p className="text-sm text-[#AAB4C3] leading-relaxed">Every Japanese, Korean, Chinese, Anime, and Sri Lankan graphic is drafted originally for FELLOW.</p>
          </div>
          <div>
            <p className="font-display text-xl text-white mb-2">Interactive Studio</p>
            <p className="text-sm text-[#AAB4C3] leading-relaxed">Customize silhouettes live in Three.js 3D before production begins.</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/collections')}
          className="bg-white text-[#03040A] text-xs font-bold tracking-[0.16em] uppercase px-8 py-4"
        >
          Explore Collections
        </button>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { settings, notify } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      notify('Message received. Our team will respond shortly.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not send message.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#03040A] px-6 lg:px-10 py-16">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-xs tracking-[0.16em] uppercase text-[#8EC5FF]">Get In Touch</p>
          <h1 className="font-display text-4xl font-semibold text-white">Contact Studio</h1>
          <p className="text-sm text-[#AAB4C3] leading-relaxed">
            Questions about sizing, bulk orders, custom 3D artwork preparation, or international delivery? Reach our Colombo studio directly.
          </p>
          <div className="space-y-3 text-sm pt-4 border-t border-white/10">
            <p><strong className="text-white">WhatsApp:</strong> <span className="font-mono text-[#8EC5FF]">{settings.whatsappNumber}</span></p>
            <p><strong className="text-white">Email:</strong> {settings.contactEmail}</p>
            <p><strong className="text-white">Studio:</strong> {settings.contactLocation}</p>
          </div>
          <a
            href={settings.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 bg-[#1677FF] hover:bg-[#246BFF] text-white text-xs font-bold tracking-[0.14em] uppercase px-6 py-3.5"
          >
            <MessageCircle className="w-4 h-4" />
            Message on WhatsApp
          </a>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 bg-[#080D1C] border border-white/10 p-6 sm:p-8 space-y-4">
          {sent && (
            <div className="p-3 bg-[#123B8C]/30 border border-[#1677FF]/50 text-sm text-[#E8EDF7]">
              Thank you — your message has been saved to our studio inbox.
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input required placeholder="Your Name *" value={name} onChange={(e) => setName(e.target.value)} className="bg-[#03040A] border border-white/15 px-3.5 py-3 text-sm text-white" />
            <input required type="email" placeholder="Email Address *" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-[#03040A] border border-white/15 px-3.5 py-3 text-sm text-white" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input placeholder="Phone / WhatsApp" value={phone} onChange={(e) => setPhone(e.target.value)} className="bg-[#03040A] border border-white/15 px-3.5 py-3 text-sm text-white" />
            <input required placeholder="Subject *" value={subject} onChange={(e) => setSubject(e.target.value)} className="bg-[#03040A] border border-white/15 px-3.5 py-3 text-sm text-white" />
          </div>
          <textarea required rows={5} placeholder="How can we help? *" value={message} onChange={(e) => setMessage(e.target.value)} className="w-full bg-[#03040A] border border-white/15 px-3.5 py-3 text-sm text-white" />
          <button type="submit" className="w-full py-3.5 bg-white text-[#03040A] text-xs font-bold uppercase tracking-[0.14em]">
            Send Message
          </button>
        </form>
      </div>
    </div>
  );
}

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="min-h-screen bg-[#03040A] px-6 py-16">
      <div className="max-w-3xl mx-auto">
        <p className="text-xs tracking-[0.16em] uppercase text-[#8EC5FF] mb-2">Support</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white mb-10">
          Frequently Asked Questions
        </h1>
        <div className="divide-y divide-white/10 border-y border-white/10">
          {FAQS.map((item, idx) => (
            <div key={item.q}>
              <button
                type="button"
                aria-expanded={openIdx === idx}
                onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                className="w-full py-5 flex items-center justify-between gap-4 text-left text-base font-medium text-white hover:text-[#8EC5FF]"
              >
                <span>{item.q}</span>
                <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${openIdx === idx ? 'rotate-180' : ''}`} />
              </button>
              {openIdx === idx && (
                <p className="pb-5 text-sm text-[#AAB4C3] leading-relaxed">{item.a}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const POLICY_COPY: Record<string, { title: string; sections: Array<{ heading: string; body: string }> }> = {
  privacy: {
    title: 'Privacy Policy',
    sections: [
      { heading: 'Information We Collect', body: 'We collect contact and delivery details solely to process orders, save account addresses, and communicate regarding fulfillment.' },
      { heading: 'Custom Artwork Protection', body: 'Customer artwork uploaded to the 3D customizer is stored in private, access-controlled server storage and is never published or reused.' },
      { heading: 'Security', body: 'Account passwords are salted and hashed with scrypt. Admin routes enforce strict server-side role verification.' },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    sections: [
      { heading: 'Order Confirmation', body: 'Submitting checkout creates a Pending Confirmation (Unpaid) order. Acceptance occurs once FELLOW verifies stock and payment via WhatsApp.' },
      { heading: 'Pricing & Currency', body: 'Default store currency is LKR unless adjusted by the store administrator. Promotional codes are validated server-side.' },
      { heading: 'Original Designs', body: 'Customers confirm they own rights to any artwork uploaded into the 3D garment customizer.' },
    ],
  },
  shipping: {
    title: 'Shipping Policy',
    sections: [
      { heading: 'Islandwide Sri Lanka', body: 'Colombo and suburbs deliver in 1–2 business days; outstation orders arrive within 2–4 business days. Complimentary shipping applies over LKR 12,000.' },
      { heading: 'International Dispatch', body: 'Worldwide courier quotes are provided directly through our official WhatsApp (+94704104377).' },
    ],
  },
  returns: {
    title: 'Returns Policy',
    sections: [
      { heading: 'Standard Collection', body: 'Unworn, unwashed garments with original tags may be exchanged within 7 days of delivery.' },
      { heading: 'Custom 3D Orders', body: 'Custom-printed pieces are made to order and are ineligible for change-of-mind returns, though printing defects are replaced at no charge.' },
    ],
  },
  'custom-printing': {
    title: 'Custom Printing Policy',
    sections: [
      { heading: 'File Preparation', body: 'High-resolution PNG files with transparent backgrounds at 300 DPI yield the crispest print results across chest, back, and sleeves.' },
      { heading: 'Content Guidelines', body: 'We reserve the right to decline copyrighted trademarks, hate speech, or unauthorized third-party artwork.' },
    ],
  },
};

export function PolicyPage({ type }: { type: string }) {
  const policy = POLICY_COPY[type] || POLICY_COPY.privacy;
  return (
    <div className="min-h-screen bg-[#03040A] px-6 py-16">
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <p className="text-xs tracking-[0.16em] uppercase text-[#8EC5FF] mb-2">FELLOW Policies</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">{policy.title}</h1>
        </div>
        <div className="space-y-8 pt-6 border-t border-white/10">
          {policy.sections.map((s) => (
            <section key={s.heading} className="space-y-2">
              <h2 className="font-display text-lg font-medium text-white">{s.heading}</h2>
              <p className="text-sm text-[#AAB4C3] leading-relaxed">{s.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
