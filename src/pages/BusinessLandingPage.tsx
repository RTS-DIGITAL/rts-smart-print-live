import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  Zap,
  CheckCircle2,
  Mail,
  Lock,
  Languages,
  Tag,
  Clock,
  Cpu,
  Printer,
  CreditCard,
  ArrowRight,
  HardDrive,
  Trash2,
  Sliders,
  Check,
  QrCode,
  Sparkles,
  ServerOff,
  PlayCircle,
  MessageCircle,
  X,
  Bell,
  ThumbsUp,
  ThumbsDown,
  Star,
  MessageSquare,
  ExternalLink,
  HelpCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface PlatformPlan {
  id: string;
  plan_slug: string;
  name: string;
  original_price: number;
  offer_price: number;
  billing_period: string;
  trial_days: number;
  badge_text: string;
  features: string[];
  is_active: boolean;
  form_monthly_price?: string;
  form_yearly_price?: string;
  form_trial_days?: string;
  landing_message?: string | null;
}

type TrustModalType = 'privacy' | 'terms' | 'refund' | 'about' | 'contact' | null;

interface BusinessLandingPageProps {
  initialModal?: TrustModalType;
}

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user' | 'admin';
  text: string;
  time?: string;
}

interface ReviewRow {
  id: string;
  author_name: string;
  rating: number;
  comment_text: string;
  created_at: string;
}

interface ProvisionedShopResult {
  name: string;
  slug: string;
  adminUsername: string;
  adminPin: string;
  pairingCode: string;
  kioskUrl: string;
  adminUrl: string;
  planLabel: string;
  days: number;
}

const SITE_BASE_URL = 'https://www.rtsprint.online';
const GOOGLE_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbytAx6dxUypNjcrwCHWh537MguDjcvVYqdduYfe4k9_d3-x_HW8xPwc3vxt2NxTpNs/exec';
const RAZORPAY_JS_URL = 'https://checkout.razorpay.com/v1/checkout.js';
const CASHFREE_JS_URL = 'https://sdk.cashfree.com/js/v3/cashfree.js';
const MICROSOFT_STORE_REFERENCE_URL = 'https://apps.microsoft.com/detail/9P2C1QTM2853';
const IS_STORE_CERTIFIED = true;
const DEFAULT_VIDEO_EMBED_INPUT = `<iframe width="337" height="599" src="https://www.youtube.com/embed/kr7fXGDH_wk" title="RTS Smart Print Demo" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;

const SEO_PAGE_TITLE = 'Online Print Order in Payyanur & Kannur | RTS Smart Print';
const SEO_META_DESCRIPTION =
  'Upload documents online, pay by UPI with 0% commission, and pick up prints at your local shop in Payyanur, Kannur.';

const MicrosoftStoreEmblem: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={`${className} shrink-0`} viewBox="0 0 21 21" fill="none" aria-hidden="true">
    <rect x="1" y="1" width="9" height="9" fill="#F25022" />
    <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
    <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
    <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
  </svg>
);

const FAQ_ITEMS = [
  {
    qEn: 'What is RTS Smart Print?',
    aEn: 'RTS Smart Print is a QR and cloud print-queue kiosk system from RTS Digital Seva (RTS Reliable Technology Services) for print shops and digital service centers. Customers scan a counter QR code, upload documents, select print options, and send jobs to the shop counter queue.',
    qMl: 'എന്താണ് RTS Smart Print?',
    aMl: 'പ്രിന്റ് ഷോപ്പുകൾക്കും ഡിജിറ്റൽ സേവാ കേന്ദ്രങ്ങൾക്കുമായി RTS Digital Seva (RTS Reliable Technology Services) വികസിപ്പിച്ച ക്ലൗഡ് പ്രിന്റ് ക്യൂ കിയോസ്ക് സംവിധാനമാണ് RTS Smart Print.',
  },
  {
    qEn: 'How do I get documents printed online in Payyanur?',
    aEn: 'Scan the shop counter QR code on your phone camera, upload your PDF or image, choose copies and print settings, and complete payment according to the shop counter option.',
    qMl: 'ഫോൺ ക്യാമറ ഉപയോഗിച്ച് കടയിലെ QR കോഡ് സ്കാൻ ചെയ്ത് PDF അല്ലെങ്കിൽ ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യുക. കോപ്പികളും പ്രിന്റ് സെറ്റിംഗുകളും തിരഞ്ഞെടുത്ത് പണമടച്ചാൽ വേഗത്തിൽ പ്രിന്റ് ലഭിക്കും.',
  },
  {
    qEn: 'Is UPI payment safe for print orders?',
    aEn: 'Yes, customer payments are handled through the shop configured payment option or counter collection with 0% platform commission from RTS Smart Print.',
    qMl: 'അതെ, RTS Smart Print-ന് 0% പ്ലാറ്റ്‌ഫോം കമ്മീഷനാണ്. കടയുടെ ക്രമീകരണമനുസരിച്ച് കൗണ്ടറിലോ ഗേറ്റ്‌വേ വഴിയോ പേയ്‌മെന്റ് പൂർത്തിയാക്കാം.',
  },
  {
    qEn: 'How long are my files stored?',
    aEn: 'Uploaded files are managed on the shop retention schedule (1, 4, 12, or 24 hours). RTS Print Agent for Windows also handles counter print jobs without keeping permanent files on the kiosk.',
    qMl: 'കടയുടമ തിരഞ്ഞെടുക്കുന്ന സമയക്രമം അനുസരിച്ച് (1, 4, 12, അല്ലെങ്കിൽ 24 മണിക്കൂർ) ഫയലുകൾ ഡാഷ്‌ബോർഡിൽ നിന്നും നീക്കം ചെയ്യപ്പെടും.',
  },
  {
    qEn: 'Which printers are supported?',
    aEn: 'RTS Print Agent for Windows works with standard local USB and Wi-Fi printers installed on the shop PC, such as HP, Canon, Epson, and Brother models.',
    qMl: 'വിൻഡോസ് PC-യിൽ ഇൻസ്റ്റാൾ ചെയ്തിട്ടുള്ള HP, Canon, Epson, Brother തുടങ്ങിയ സാധാരണ USB/Wi-Fi പ്രിന്ററുകളിൽ RTS Print Agent പ്രവർത്തിക്കുന്നു.',
  },
];

const AIO_AND_FAQ_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://www.rtsprint.online/#org',
      name: 'RTS Digital Seva',
      alternateName: 'RTS Reliable Technology Services',
      url: 'https://www.rtsprint.online/',
      sameAs: ['https://rtsdigitalseva.online/', MICROSOFT_STORE_REFERENCE_URL],
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Payyanur',
        addressRegion: 'Kerala',
        addressCountry: 'IN',
      },
    },
    {
      '@type': 'SoftwareApplication',
      name: 'RTS Print Agent',
      operatingSystem: 'Windows',
      applicationCategory: 'UtilitiesApplication',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      publisher: { '@id': 'https://www.rtsprint.online/#org' },
      url: MICROSOFT_STORE_REFERENCE_URL,
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQ_ITEMS.map((item) => ({
        '@type': 'Question',
        name: item.qEn,
        acceptedAnswer: { '@type': 'Answer', text: item.aEn },
      })),
    },
  ],
};

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  sender: 'bot',
  text: 'Namaskaram! Tap a quick topic below or connect with our Admin for live chat:',
};

function generateStandeeToken(): string {
  return `qr_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

function parseEmbedConfig(rawInput: string | null | undefined) {
  const fallback = {
    src: 'https://www.youtube.com/embed/kr7fXGDH_wk',
    title: 'RTS Smart Print Demo',
    width: 337,
    height: 599,
  };
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return fallback;

  const srcMatch = trimmed.match(/src=["']([^"']+)["']/i);
  const candidateSrc = srcMatch ? srcMatch[1].trim() : trimmed;
  let normalizedSrc = '';
  try {
    const urlObj = new URL(candidateSrc);
    if (urlObj.protocol === 'https:' || urlObj.protocol === 'http:') {
      if (urlObj.hostname.includes('youtu.be')) {
        const vid = urlObj.pathname.replace('/', '').trim();
        if (vid) normalizedSrc = `https://www.youtube.com/embed/${vid}`;
      } else if (urlObj.hostname.includes('youtube.com') && urlObj.pathname.includes('/watch')) {
        const vid = urlObj.searchParams.get('v');
        if (vid) normalizedSrc = `https://www.youtube.com/embed/${vid}`;
      } else {
        normalizedSrc = urlObj.toString();
      }
    }
  } catch {
    normalizedSrc = '';
  }
  if (!normalizedSrc) return fallback;

  const titleMatch = trimmed.match(/title=["']([^"']+)["']/i);
  const widthMatch = trimmed.match(/width=["']?(\d+)["']?/i);
  const heightMatch = trimmed.match(/height=["']?(\d+)["']?/i);

  return {
    src: normalizedSrc,
    title: titleMatch ? titleMatch[1] : fallback.title,
    width: widthMatch ? Number(widthMatch[1]) : fallback.width,
    height: heightMatch ? Number(heightMatch[1]) : fallback.height,
  };
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) return resolve(true);
    const existing = document.querySelector(`script[src="${RAZORPAY_JS_URL}"]`) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean((window as any).Razorpay)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = RAZORPAY_JS_URL;
    script.onload = () => resolve(Boolean((window as any).Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function loadCashfreeScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).Cashfree) return resolve(true);
    const existing = document.querySelector(`script[src="${CASHFREE_JS_URL}"]`) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean((window as any).Cashfree)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = CASHFREE_JS_URL;
    script.onload = () => resolve(Boolean((window as any).Cashfree));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const TEXTS = {
  en: {
    heroEyebrow: 'Microsoft Store published · Kerala',
    heroTitle: 'Turn your print counter into a fast, smart station',
    heroDesc:
      'Customers scan your counter QR code, upload documents, and pay via UPI with 0% platform commission—while RTS Print Agent v1.0.9.0 spools directly to your Windows printers.',
    applyNowBtn: 'Activate free trial',
    buyBtn: 'Buy subscription',
    viewPlansBtn: 'View plans',
    privacyTitle: 'Customer privacy first',
    privacyDesc: 'Queue retention schedules (1h, 4h, 12h, or 24h) configured per shop.',
    privacyLinkText: 'Privacy Policy',
    upiTitle: '0% platform commission',
    upiDesc: 'Collect cash at counter, scan QR, or connect your payment gateway.',
    safeTitle: 'Microsoft Store published agent',
    safeDesc: 'RTS Print Agent v1.0.9.0 works with HP, Canon, Epson, and Brother printers.',
    agentTitle: 'RTS Print Agent for Windows PCs',
    agentDesc: 'Published by RTS Digital Seva for local USB and Wi-Fi printers (HP, Canon, Epson, Brother).',
    agentBadge: 'Verified v1.0.9.0',
    agentStep1Title: 'Activate your shop',
    agentStep1Desc: 'Register to receive Shop Admin credentials and pairing code.',
    agentStep2Title: 'Pair counter agent',
    agentStep2Desc: 'Enter your 6-digit pairing code inside RTS Print Agent.',
    agentStep3Title: 'Print automatically',
    agentStep3Desc: 'Use Auto-Pilot or Manual approval with duplex support.',
    storageHeadline: 'Scheduled queue cleanup & counter control',
    storageSub: 'Built for photocopy shops, DTP centers, and digital seva counters across Kerala.',
    storageP1Title: 'Cloud print queue',
    storageP1Desc: 'Customer PDFs and images arrive in your counter queue in order.',
    storageP2Title: 'Configurable timers',
    storageP2Desc: 'Choose 1h, 4h, 12h, or 24h retention inside Shop Admin.',
    storageP3Title: 'Clearer operations',
    storageP3Desc: 'Switch between Auto-Pilot and Manual approval without clutter.',
    videoBadge: 'Live demo',
    videoTitle: 'See how RTS Smart Print works at the counter',
    videoSub: 'QR scan, upload, UPI payment, and automated spooling in one flow.',
    plansTitle: 'Transparent subscription plans',
    plansSubtitle: 'Simple pricing for single counters with free trial support',
    trialBadge: 'Free trial available',
    pricingFootnote: 'Prices are shown in Indian Rupees (INR). Applicable taxes may apply.',
    formTitle: 'Get RTS Smart Print for your shop',
    formSubtitle: 'Complete this short form to activate your counter station.',
    businessNameLabel: 'Shop / Business Name *',
    ownerNameLabel: 'Owner Name *',
    phoneLabel: 'Contact Number *',
    emailLabel: 'Email Address *',
    cityLabel: 'City / Taluk (Kerala) *',
    planLabel: 'Selected Subscription Plan',
    printerLabel: 'Counter Printer Model',
    btnSubmit: 'Activate counter station',
    btnSubmitting: 'Registering shop...',
    formPrivacyNote: 'Your details are used only to provision and support your RTS Smart Print account.',
    successTitle: 'Registration received',
    successDesc:
      'Thank you. Our team at RTS Digital Seva (RTS Reliable Technology Services) will follow up with your setup details.',
    supportSectionTitle: 'RTS Smart Print Support',
    contactSupportBtn: 'Contact RTS Support',
  },
  ml: {
    heroEyebrow: 'Microsoft Store-ൽ ലഭ്യം · കേരളം',
    heroTitle: 'നിങ്ങളുടെ പ്രിന്റ് കൗണ്ടർ ഇനി സ്മാർട്ട് സ്റ്റേഷനാക്കാം',
    heroDesc:
      'കസ്റ്റമർ QR കോഡ് സ്കാൻ ചെയ്ത് ഫയലുകൾ അപ്‌ലോഡ് ചെയ്യുന്നു; 0% കമ്മീഷനിൽ നേരിട്ട് പ്രിന്റ് ക്യൂവിലേക്ക് എത്തുന്നു.',
    applyNowBtn: 'സൗജന്യ ട്രയൽ ആരംഭിക്കുക',
    buyBtn: 'പ്ലാൻ എടുക്കുക',
    viewPlansBtn: 'പ്ലാനുകൾ കാണുക',
    privacyTitle: 'കസ്റ്റമർ സ്വകാര്യത',
    privacyDesc: 'കടയുടമ തിരഞ്ഞെടുക്കുന്ന സമയക്രമം (1h, 4h, 12h, 24h) അനുസരിച്ച് ക്യൂ നിയന്ത്രിക്കാം.',
    privacyLinkText: 'പ്രൈവസി പോളിസി',
    upiTitle: '0% പ്ലാറ്റ്‌ഫോം കമ്മീഷൻ',
    upiDesc: 'കൗണ്ടറിലോ ഗേറ്റ്‌വേ വഴിയോ പേയ്‌മെന്റ് സ്വീകരിക്കാം.',
    safeTitle: 'Microsoft Store Agent',
    safeDesc: 'HP, Canon, Epson, Brother പ്രിന്ററുകളിൽ പ്രവർത്തിക്കുന്നു.',
    agentTitle: 'Windows PC-കൾക്കായുള്ള RTS Print Agent',
    agentDesc: 'HP, Canon, Epson, Brother പ്രിന്ററുകളിൽ പ്രവർത്തിക്കുന്ന RTS Digital Seva-യുടെ ഔദ്യോഗിക Agent.',
    agentBadge: 'Verified v1.0.9.0',
    agentStep1Title: 'ഷോപ്പ് ആക്ടിവേറ്റ് ചെയ്യുക',
    agentStep1Desc: 'രജിസ്റ്റർ ചെയ്ത് Shop Admin വിവരങ്ങളും Pairing Code-ഉം നേടുക.',
    agentStep2Title: 'Agent പെയർ ചെയ്യുക',
    agentStep2Desc: 'RTS Print Agent-ൽ 6-അക്ക Pairing Code നൽകുക.',
    agentStep3Title: 'ഓട്ടോമാറ്റിക് പ്രിന്റിംഗ്',
    agentStep3Desc: 'Duplex പിന്തുണയോടെ Auto-Pilot അല്ലെങ്കിൽ Manual മോഡിൽ പ്രവർത്തിപ്പിക്കുക.',
    storageHeadline: 'കൗണ്ടർ നിയന്ത്രണവും സമയക്രമീകരണവും',
    storageSub: 'കേരളത്തിലെ പ്രിന്റ് ഷോപ്പുകൾക്കും ഡിജിറ്റൽ സേവാ കേന്ദ്രങ്ങൾക്കും.',
    storageP1Title: 'ക്ലൗഡ് പ്രിന്റ് ക്യൂ',
    storageP1Desc: 'ഫയലുകൾ കൃത്യമായി കടയുടെ ക്യൂവിലേക്ക് എത്തുന്നു.',
    storageP2Title: 'സമയ നിയന്ത്രണം',
    storageP2Desc: '1h, 4h, 12h, 24h ഓപ്ഷനുകൾ Shop Admin-ൽ തിരഞ്ഞെടുക്കാം.',
    storageP3Title: 'ലളിതമായ പ്രവർത്തനം',
    storageP3Desc: 'Auto-Pilot അല്ലെങ്കിൽ Manual മോഡിൽ പ്രവർത്തിപ്പിക്കാം.',
    videoBadge: 'വീഡിയോ ഡെമോ',
    videoTitle: 'RTS Smart Print പ്രവർത്തിക്കുന്ന രീതി',
    videoSub: 'QR സ്കാൻ മുതൽ പ്രിന്റിംഗ് വരെ.',
    plansTitle: 'ലളിതമായ സബ്‌സ്‌ക്രിപ്ഷൻ പ്ലാനുകൾ',
    plansSubtitle: 'പ്രതിമാസ, വാർഷിക പ്ലാനുകൾ',
    trialBadge: 'സൗജന്യ ട്രയൽ ലഭ്യമാണ്',
    pricingFootnote: 'നിരക്കുകൾ ഇന്ത്യൻ രൂപയിലാണ് (₹).',
    formTitle: 'നിങ്ങളുടെ കടയിൽ RTS Smart Print തുടങ്ങാം',
    formSubtitle: 'വിവരങ്ങൾ പൂരിപ്പിച്ച് രജിസ്റ്റർ ചെയ്യുക.',
    businessNameLabel: 'സ്ഥാപനത്തിന്റെ പേര് *',
    ownerNameLabel: 'ഉടമയുടെ പേര് *',
    phoneLabel: 'ഫോൺ നമ്പർ *',
    emailLabel: 'ഇമെയിൽ വിലാസം *',
    cityLabel: 'സ്ഥലം / താലൂക്ക് *',
    planLabel: 'പ്ലാൻ തിരഞ്ഞെടുക്കുക',
    printerLabel: 'പ്രിന്റർ മോഡൽ',
    btnSubmit: 'ഷോപ്പ് രജിസ്റ്റർ ചെയ്യുക',
    btnSubmitting: 'സമർപ്പിക്കുന്നു...',
    formPrivacyNote: 'നിങ്ങളുടെ വിവരങ്ങൾ RTS Smart Print ആവശ്യങ്ങൾക്ക് മാത്രമാണ്.',
    successTitle: 'രജിസ്ട്രേഷൻ ലഭിച്ചു',
    successDesc: 'നന്ദി! RTS Digital Seva ടീം ഉടൻ ബന്ധപ്പെടുന്നതാണ്.',
    supportSectionTitle: 'RTS Smart Print സപ്പോർട്ട്',
    contactSupportBtn: 'Contact RTS Support',
  },
};

export const BusinessLandingPage: React.FC<BusinessLandingPageProps> = ({ initialModal = null }) => {
  const [lang, setLang] = useState<'en' | 'ml'>('en');
  const t = TEXTS[lang];

  const [dbPlans, setDbPlans] = useState<PlatformPlan[]>([]);
  const [allPlansForForm, setAllPlansForForm] = useState<PlatformPlan[]>([]);
  const [superAdminAnnouncement, setSuperAdminAnnouncement] = useState<string>('');
  const [showAnnouncement, setShowAnnouncement] = useState<boolean>(true);
  const [tickerEnabled, setTickerEnabled] = useState<boolean>(true);
  const [tickerScroll, setTickerScroll] = useState<boolean>(true);
  const [videoEmbedRaw, setVideoEmbedRaw] = useState<string>(DEFAULT_VIDEO_EMBED_INPUT);
  const [freeTrialEnabled, setFreeTrialEnabled] = useState<boolean>(true);
  const [provisionedShop, setProvisionedShop] = useState<ProvisionedShopResult | null>(null);

  const [showReviewsSection, setShowReviewsSection] = useState<boolean>(true);
  const [likesData, setLikesData] = useState({ likes: 0, dislikes: 0 });
  const [hasVoted, setHasVoted] = useState(false);

  const [reviewsList, setReviewsList] = useState<ReviewRow[]>([]);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);
  const [reviewForm, setReviewForm] = useState({ name: '', rating: 5, comment: '' });

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<TrustModalType>(initialModal);

  // Live Chat state (unchanged backend flow)
  const [chatOpen, setChatOpen] = useState(false);
  const [chatTimeoutMinutes, setChatTimeoutMinutes] = useState<number>(10);
  const [chatSessionId, setChatSessionId] = useState<string | null>(() =>
    sessionStorage.getItem('rts_live_chat_session_id')
  );
  const [chatStartedAt, setChatStartedAt] = useState<number | null>(() => {
    const saved = sessionStorage.getItem('rts_live_chat_started_at');
    return saved ? Number(saved) : null;
  });
  const [chatUser, setChatUser] = useState({
    name: sessionStorage.getItem('rts_live_chat_name') || '',
    phone: sessionStorage.getItem('rts_live_chat_phone') || '',
    email: sessionStorage.getItem('rts_live_chat_email') || '',
  });
  const [startingChat, setStartingChat] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [sendingChatMsg, setSendingChatMsg] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const lastMsgCountRef = useRef<number>(1);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    businessName: '',
    ownerName: '',
    phone: '',
    email: '',
    city: '',
    selectedPlan: 'starter_monthly',
    printerModel: '',
    message: '',
  });

  const playCustomerReplySound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, ctx.currentTime);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch {
      // Ignore audio block
    }
  };

  const resetCustomerChatToFresh = () => {
    sessionStorage.removeItem('rts_live_chat_session_id');
    sessionStorage.removeItem('rts_live_chat_started_at');
    sessionStorage.removeItem('rts_live_chat_name');
    sessionStorage.removeItem('rts_live_chat_phone');
    sessionStorage.removeItem('rts_live_chat_email');
    setChatSessionId(null);
    setChatStartedAt(null);
    setChatUser({ name: '', phone: '', email: '' });
    setChatInput('');
    setChatError(null);
    setChatMessages([WELCOME_MESSAGE]);
    lastMsgCountRef.current = 1;
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = SEO_PAGE_TITLE;

    let metaDesc = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.name = 'description';
      document.head.appendChild(metaDesc);
    }
    metaDesc.content = SEO_META_DESCRIPTION;

    const ldScript = document.createElement('script');
    ldScript.type = 'application/ld+json';
    ldScript.id = 'rts-aio-faq-jsonld';
    ldScript.text = JSON.stringify(AIO_AND_FAQ_JSON_LD);
    document.head.appendChild(ldScript);

    return () => {
      if (ldScript.parentNode) ldScript.parentNode.removeChild(ldScript);
    };
  }, [lang]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get('lang');
    const queryModal = params.get('modal')?.toLowerCase();
    const hashModal = window.location.hash.replace('#', '').toLowerCase();
    const targetModal = (queryModal || hashModal || initialModal || '') as TrustModalType | '';
    const validModals: TrustModalType[] = ['privacy', 'terms', 'refund', 'about', 'contact'];

    if (urlLang === 'en' || targetModal === 'privacy' || initialModal === 'privacy') {
      setLang('en');
    } else if (urlLang === 'ml') {
      setLang('ml');
    }
    if (targetModal && validModals.includes(targetModal)) {
      setActiveModal(targetModal);
    }
  }, [initialModal]);

  const handleCloseModal = () => {
    setActiveModal(null);
    if (window.location.hash) {
      window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
    }
  };

  const loadPlatformData = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_plans')
        .select('*')
        .order('original_price', { ascending: true });

      if (!error && data && data.length > 0) {
        setAllPlansForForm(data as PlatformPlan[]);
        setDbPlans(data.filter((p: any) => p.is_active !== false) as PlatformPlan[]);
        const msgFromPlan = data.find((p: any) => p.landing_message && p.landing_message.trim() !== '')?.landing_message;
        if (msgFromPlan) setSuperAdminAnnouncement(msgFromPlan);
      }

      const { data: announceData } = await supabase
        .from('site_announcements')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (announceData) {
        if (typeof announceData.message === 'string') setSuperAdminAnnouncement(announceData.message);
        if (announceData.show_announcement_bar !== undefined) {
          setShowAnnouncement(Boolean(announceData.show_announcement_bar));
        }
        if (announceData.show_announcement_ticker !== undefined) {
          setTickerEnabled(Boolean(announceData.show_announcement_ticker));
        }
        if (announceData.announcement_ticker_mode !== undefined) {
          setTickerScroll(announceData.announcement_ticker_mode !== 'static');
        }
        if (typeof announceData.landing_video_embed === 'string' && announceData.landing_video_embed.trim() !== '') {
          setVideoEmbedRaw(announceData.landing_video_embed);
        }
        if (announceData.chat_timeout_minutes) setChatTimeoutMinutes(Number(announceData.chat_timeout_minutes));
        setShowReviewsSection(announceData.show_reviews_section ?? true);
        if (announceData.free_trial_enabled !== undefined) setFreeTrialEnabled(Boolean(announceData.free_trial_enabled));
      }

      const { data: likesRes } = await supabase.from('site_likes').select('*').eq('id', 1).maybeSingle();
      if (likesRes) {
        setLikesData({
          likes: Number(likesRes.likes_count || 0),
          dislikes: Number(likesRes.dislikes_count || 0),
        });
      }

      const { data: reviewsRes } = await supabase
        .from('site_reviews')
        .select('*')
        .eq('is_approved', true)
        .order('created_at', { ascending: false })
        .limit(10);

      if (reviewsRes) setReviewsList(reviewsRes as ReviewRow[]);
    } catch (err) {
      console.error('Failed to load platform data:', err);
    }
  };

  useEffect(() => {
    loadPlatformData();

    const channel = supabase
      .channel('realtime-landing-pricing-reviews')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_plans' }, loadPlatformData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_announcements' }, loadPlatformData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_likes' }, loadPlatformData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_reviews' }, loadPlatformData)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!chatSessionId || !chatStartedAt) return;
    const timeoutMs = (chatTimeoutMinutes || 10) * 60 * 1000;
    const checkExpiry = () => {
      if (Date.now() - chatStartedAt >= timeoutMs) resetCustomerChatToFresh();
    };
    checkExpiry();
    const interval = setInterval(checkExpiry, 5000);
    return () => clearInterval(interval);
  }, [chatSessionId, chatStartedAt, chatTimeoutMinutes]);

  useEffect(() => {
    if (!chatSessionId) return;

    async function fetchExistingChat() {
      const { data, error } = await supabase
        .from('support_chats')
        .select('*')
        .eq('id', chatSessionId)
        .maybeSingle();

      if (error || !data) {
        resetCustomerChatToFresh();
        return;
      }

      if (Array.isArray(data.messages) && data.messages.length > 0) {
        if (data.messages.length > lastMsgCountRef.current) {
          const newest = data.messages[data.messages.length - 1];
          if (newest?.sender === 'admin') playCustomerReplySound();
        }
        lastMsgCountRef.current = data.messages.length;
        setChatMessages(data.messages);
      }
    }

    fetchExistingChat();
    const pollInterval = setInterval(fetchExistingChat, 3000);
    const chatChannel = supabase
      .channel(`live-chat-${chatSessionId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'support_chats', filter: `id=eq.${chatSessionId}` },
        fetchExistingChat
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'support_chats', filter: `id=eq.${chatSessionId}` },
        resetCustomerChatToFresh
      )
      .subscribe();

    return () => {
      clearInterval(pollInterval);
      supabase.removeChannel(chatChannel);
    };
  }, [chatSessionId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatOpen]);

  const planWithCustomForm =
    allPlansForForm.find((p) => p.form_monthly_price || p.form_yearly_price || p.form_trial_days) ||
    allPlansForForm[0] ||
    dbPlans[0];

  const customMonthly = planWithCustomForm?.form_monthly_price || String(dbPlans[0]?.offer_price || '299');
  const customYearly = planWithCustomForm?.form_yearly_price || String(dbPlans[1]?.offer_price || '1499');
  const customTrialDays = planWithCustomForm?.form_trial_days || String(planWithCustomForm?.trial_days || '7');
  const videoEmbed = parseEmbedConfig(videoEmbedRaw);

  const CHAT_FAQ_OPTIONS = [
    {
      id: 'what_is',
      label: 'How RTS Smart Print works',
      answerEn:
        'RTS Smart Print and RTS Print Agent (v1.0.9.0 on Microsoft Store) let customers scan a counter QR code, upload files, and print with 0% platform commission.',
      answerMl:
        'കസ്റ്റമർ QR കോഡ് സ്കാൻ ചെയ്ത് ഫയലുകൾ അപ്‌ലോഡ് ചെയ്യുമ്പോൾ 0% കമ്മീഷനിൽ കടയിലെ ക്യൂവിലേക്ക് പ്രിന്റ് ജോബ് എത്തുന്നു.',
    },
    {
      id: 'pricing',
      label: 'Plan details',
      answerEn: `Plans start from Rs ${dbPlans[0]?.offer_price || customMonthly}/${dbPlans[0]?.billing_period || 'month'} with 0% platform commission.`,
      answerMl: `പ്ലാനുകൾ ₹${dbPlans[0]?.offer_price || customMonthly} മുതൽ ആരംഭിക്കുന്നു. 0% കമ്മീഷനാണ്.`,
    },
    {
      id: 'file_deletion',
      label: 'Retention schedule (1/4/12/24h)',
      answerEn:
        'Shop admins can configure 1h, 4h, 12h, or 24h queue retention inside Counter Configuration.',
      answerMl: '1h, 4h, 12h, അല്ലെങ്കിൽ 24h സമയക്രമം Shop Admin-ൽ തിരഞ്ഞെടുക്കാം.',
    },
    {
      id: 'start_trial',
      label: 'Activate station',
      answerEn: 'Scroll to the registration form to activate your shop counter.',
      answerMl: 'താഴെയുള്ള രജിസ്ട്രേഷൻ ഫോം പൂരിപ്പിച്ച് ഷോപ്പ് തുടങ്ങാം.',
    },
  ];

  const getSelectedPlanAmountAndDays = () => {
    const isYearly = formData.selectedPlan.toLowerCase().includes('year');
    const isTrial = formData.selectedPlan.toLowerCase().includes('trial');
    if (isTrial && freeTrialEnabled) {
      return { amount: 0, days: Number(customTrialDays || 7), planLabel: `${customTrialDays}-Day Free Trial` };
    }
    if (isYearly) {
      const numericYearly = Number(String(customYearly).replace(/[^0-9.]/g, '')) || 1499;
      return { amount: numericYearly, days: 365, planLabel: 'Yearly Plan' };
    }
    const numericMonthly = Number(String(customMonthly).replace(/[^0-9.]/g, '')) || 199;
    return { amount: numericMonthly, days: 30, planLabel: 'Monthly Plan' };
  };

  const finalizePaidShopProvisioning = async (paymentRef: string) => {
    const planInfo = getSelectedPlanAmountAndDays();
    const baseSlug =
      formData.businessName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') ||
      `shop-${Math.floor(1000 + Math.random() * 9000)}`;
    const uniqueSuffix = Math.floor(100 + Math.random() * 900);
    const slug = `${baseSlug}-${uniqueSuffix}`;
    const pairingCode = Math.floor(100000 + Math.random() * 900000).toString();
    const adminPin = Math.floor(100000 + Math.random() * 900000).toString();
    const adminUsername = (baseSlug.split('-')[0] || baseSlug) + uniqueSuffix;
    const qrToken = generateStandeeToken();

    const { data: createdShop, error: shopErr } = await supabase
      .from('shops')
      .insert([
        {
          name: formData.businessName.trim(),
          slug,
          phone: formData.phone.trim(),
          owner_email: formData.email.trim(),
          subscription_status: 'active',
          selected_plan: formData.selectedPlan,
          subscription_days: planInfo.days,
          is_accepting_orders: true,
          require_payment: false,
          target_printer_name: formData.printerModel.trim() || 'Microsoft Print to PDF',
          counter_notice: 'Please collect your prints at the counter',
          auto_delete_hours: 24,
          is_pin_protected: false,
          auto_print_enabled: true,
          pairing_code: pairingCode,
          admin_username: adminUsername,
          admin_pin: adminPin,
          approved_at: new Date().toISOString(),
          download_count: 0,
          max_downloads: 3,
          download_allowed: true,
          download_requested: false,
        },
      ])
      .select()
      .single();

    if (shopErr) throw shopErr;

    try {
      await supabase
        .from('shops')
        .update({
          qr_only_enabled: true,
          scan_session_minutes: 10,
          qr_scan_token: qrToken,
          max_pages_per_session: 50,
          max_copies_per_session: 10,
          plan_id_card_allowed: true,
          plan_passport_allowed: true,
          plan_scan_pdf_allowed: true,
        })
        .eq('id', createdShop.id);
    } catch {
      // Safe fallback
    }

    await supabase.from('shop_connector_keys').insert([{ shop_id: createdShop.id, pairing_code: pairingCode, is_active: true }]);

    await supabase.from('pricing_rules').insert([
      { shop_id: createdShop.id, paper_size: 'A4', is_color: false, is_double_sided: false, price_per_page: 2.0 },
      { shop_id: createdShop.id, paper_size: 'A4', is_color: false, is_double_sided: true, price_per_page: 3.5 },
      { shop_id: createdShop.id, paper_size: 'A4', is_color: true, is_double_sided: false, price_per_page: 10.0 },
      { shop_id: createdShop.id, paper_size: 'A4', is_color: true, is_double_sided: true, price_per_page: 18.0 },
      { shop_id: createdShop.id, paper_size: 'Letter', is_color: false, is_double_sided: false, price_per_page: 2.0 },
      { shop_id: createdShop.id, paper_size: 'Legal', is_color: false, is_double_sided: false, price_per_page: 3.0 },
    ]);

    await supabase.from('shop_inquiries').insert([
      {
        business_name: formData.businessName.trim(),
        owner_name: formData.ownerName.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        city: formData.city.trim(),
        selected_plan: formData.selectedPlan,
        printer_model: formData.printerModel.trim(),
        message: `${formData.message || ''} [PAID: ${paymentRef} - Rs ${planInfo.amount}]`.trim(),
        status: 'approved',
      },
    ]);

    const adminUrl = `${SITE_BASE_URL}/shop/${slug}/admin`;
    const kioskUrl = `${SITE_BASE_URL}/shop/${slug}`;
    const aboutUs =
      'RTS Smart Print & RTS Print Agent (published by RTS Digital Seva / RTS Reliable Technology Services) provide a QR and self-service document printing platform for print shops and digital seva centers.';
    const howToUse = [
      `1. Open your Shop Admin Link (${adminUrl}) using User ID "${adminUsername}" and 6-Digit PIN "${adminPin}".`,
      '2. Install RTS Print Agent from the Microsoft Store, then enter your 6-digit Pairing Code.',
      `3. Share your Customer Kiosk Link (${kioskUrl}) with customers.`,
    ].join('\n');

    await fetch(GOOGLE_SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'approve',
        email: formData.email.trim(),
        shopName: formData.businessName.trim(),
        ownerName: formData.ownerName.trim(),
        phone: formData.phone.trim(),
        city: formData.city.trim(),
        selectedPlan: `${planInfo.planLabel} (PAID: ${paymentRef})`,
        slug,
        pairingCode,
        adminUsername,
        adminPin,
        adminUrl,
        kioskUrl,
        aboutUs,
        howToUse,
      }),
    });

    setProvisionedShop({
      name: formData.businessName.trim(),
      slug,
      adminUsername,
      adminPin,
      pairingCode,
      kioskUrl,
      adminUrl,
      planLabel: planInfo.planLabel,
      days: planInfo.days,
    });
    setSubmitted(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFormError(null);
    setProvisionedShop(null);

    try {
      if (freeTrialEnabled) {
        await supabase.from('shop_inquiries').insert([
          {
            business_name: formData.businessName,
            owner_name: formData.ownerName,
            phone: formData.phone,
            email: formData.email,
            city: formData.city,
            selected_plan: formData.selectedPlan,
            printer_model: formData.printerModel,
            message: formData.message,
          },
        ]);

        await fetch(GOOGLE_SCRIPT_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            businessName: formData.businessName,
            ownerName: formData.ownerName,
            phone: formData.phone,
            email: formData.email,
            city: formData.city,
            selectedPlan: formData.selectedPlan,
            printerModel: formData.printerModel,
          }),
        });

        setSubmitted(true);
        return;
      }

      const planInfo = getSelectedPlanAmountAndDays();
      const { data: orderData, error: orderErr } = await supabase.functions.invoke('shop-gateway-checkout', {
        body: {
          action: 'create_subscription_order',
          amount: planInfo.amount,
          planSlug: formData.selectedPlan,
          businessName: formData.businessName.trim(),
          customerName: formData.ownerName.trim(),
          customerPhone: formData.phone.trim(),
          customerEmail: formData.email.trim(),
        },
      });

      if (orderErr || !orderData?.provider) {
        throw new Error(orderData?.error || orderErr?.message || 'Subscription payment gateway is not configured.');
      }

      if (orderData.provider === 'cashfree' && orderData.paymentSessionId) {
        const cfLoaded = await loadCashfreeScript();
        if (!cfLoaded || !(window as any).Cashfree) throw new Error('Failed to load Cashfree SDK.');
        const cf = (window as any).Cashfree({ mode: orderData.mode === 'production' ? 'production' : 'sandbox' });
        const cfResult = await cf.checkout({ paymentSessionId: orderData.paymentSessionId, redirectTarget: '_modal' });
        if (cfResult?.error) throw new Error(cfResult.error.message || 'Payment was cancelled.');

        let isPaid = false;
        let lastStatus = 'PENDING';
        for (let attempt = 0; attempt < 12; attempt++) {
          const { data: verifyRes } = await supabase.functions.invoke('shop-gateway-checkout', {
            body: { action: 'verify_subscription_order', provider: 'cashfree', orderId: orderData.orderId },
          });
          if (verifyRes?.paid) {
            isPaid = true;
            lastStatus = 'PAID';
            break;
          }
          lastStatus = verifyRes?.orderStatus || 'PENDING';
          if (['FAILED', 'CANCELLED', 'EXPIRED'].includes(lastStatus)) break;
          await new Promise((r) => setTimeout(r, 2000));
        }

        if (!isPaid) throw new Error(`Payment status is ${lastStatus}. Shop was not activated.`);
        await finalizePaidShopProvisioning(`CF_${orderData.orderId}`);
        return;
      }

      if (orderData.provider === 'razorpay' && orderData.razorpayOrderId) {
        const rzpLoaded = await loadRazorpayScript();
        if (!rzpLoaded || !(window as any).Razorpay) throw new Error('Failed to load Razorpay SDK.');

        await new Promise<void>((resolve, reject) => {
          const rzp = new (window as any).Razorpay({
            key: orderData.keyId,
            amount: orderData.amountPaise,
            currency: 'INR',
            order_id: orderData.razorpayOrderId,
            name: 'RTS Smart Print',
            description: `${formData.businessName} - ${planInfo.planLabel}`,
            prefill: { name: formData.ownerName, email: formData.email, contact: formData.phone },
            theme: { color: '#0F6CBD' },
            handler: async (response: any) => {
              try {
                const { data: verifyRes } = await supabase.functions.invoke('shop-gateway-checkout', {
                  body: {
                    action: 'verify_subscription_order',
                    provider: 'razorpay',
                    razorpayOrderId: response.razorpay_order_id,
                    razorpayPaymentId: response.razorpay_payment_id,
                    razorpaySignature: response.razorpay_signature,
                  },
                });
                if (!verifyRes?.paid) return reject(new Error('Razorpay payment verification failed.'));
                await finalizePaidShopProvisioning(`RZP_${response.razorpay_payment_id}`);
                resolve();
              } catch (e: any) {
                reject(e);
              }
            },
            modal: { ondismiss: () => reject(new Error('Payment was cancelled before completion.')) },
          });
          rzp.open();
        });
        return;
      }

      throw new Error('Unsupported subscription payment gateway response.');
    } catch (err: any) {
      setFormError(err?.message || 'Error processing registration. Please contact info@rtsdigitalseva.online.');
    } finally {
      setLoading(false);
    }
  };

  const scrollToForm = () => document.getElementById('inquiry-form-section')?.scrollIntoView({ behavior: 'smooth' });
  const scrollToPricing = () => document.getElementById('pricing-section')?.scrollIntoView({ behavior: 'smooth' });
  const scrollToSupport = () => document.getElementById('rts-support-section')?.scrollIntoView({ behavior: 'smooth' });

  const handleSelectChatTopic = async (option: (typeof CHAT_FAQ_OPTIONS)[0]) => {
    const uMsg: ChatMessage = { id: `u-${Date.now()}`, sender: 'user', text: option.label };
    const bMsg: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      sender: 'bot',
      text: lang === 'en' ? option.answerEn : option.answerMl,
    };
    const updated = [...chatMessages, uMsg, bMsg];
    setChatMessages(updated);
    lastMsgCountRef.current = updated.length;
    if (chatSessionId) {
      await supabase.from('support_chats').update({ messages: updated, updated_at: new Date().toISOString() }).eq('id', chatSessionId);
    }
  };

  const handleStartLiveChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatUser.name.trim() || !chatUser.phone.trim() || !chatUser.email.trim()) return;
    setStartingChat(true);
    setChatError(null);
    try {
      const startTimestamp = Date.now();
      const initialMsgs: ChatMessage[] = [
        ...chatMessages,
        {
          id: `sys-${startTimestamp}`,
          sender: 'bot',
          text:
            lang === 'en'
              ? `Connected as ${chatUser.name}. Type your message below.`
              : `കണക്റ്റ് ചെയ്തു (${chatUser.name}). താഴെ സന്ദേശം അയക്കാം.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ];

      const { data: newChat, error } = await supabase
        .from('support_chats')
        .insert([
          {
            customer_name: chatUser.name.trim(),
            customer_phone: chatUser.phone.trim(),
            customer_email: chatUser.email.trim(),
            messages: initialMsgs,
            status: 'active',
            unread_admin: true,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      sessionStorage.setItem('rts_live_chat_session_id', newChat.id);
      sessionStorage.setItem('rts_live_chat_started_at', String(startTimestamp));
      sessionStorage.setItem('rts_live_chat_name', chatUser.name.trim());
      sessionStorage.setItem('rts_live_chat_phone', chatUser.phone.trim());
      sessionStorage.setItem('rts_live_chat_email', chatUser.email.trim());

      setChatSessionId(newChat.id);
      setChatStartedAt(startTimestamp);
      setChatMessages(initialMsgs);
      lastMsgCountRef.current = initialMsgs.length;

      fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'live_chat_alert',
          customerName: chatUser.name.trim(),
          customerPhone: chatUser.phone.trim(),
          customerEmail: chatUser.email.trim(),
          message: 'New customer connected to Live Support Chat.',
        }),
      });
    } catch (err: any) {
      setChatError(err?.message || 'Failed to connect live chat.');
    } finally {
      setStartingChat(false);
    }
  };

  const handleSendCustomChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || !chatSessionId) return;
    if (chatStartedAt && Date.now() - chatStartedAt >= (chatTimeoutMinutes || 10) * 60 * 1000) {
      resetCustomerChatToFresh();
      return;
    }

    setSendingChatMsg(true);
    setChatInput('');
    try {
      const { data: currentRow } = await supabase.from('support_chats').select('messages').eq('id', chatSessionId).maybeSingle();
      const baseMessages = Array.isArray(currentRow?.messages) ? currentRow.messages : chatMessages;
      const updatedMessages = [
        ...baseMessages,
        {
          id: `u-${Date.now()}`,
          sender: 'user' as const,
          text: trimmed,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ];
      setChatMessages(updatedMessages);
      lastMsgCountRef.current = updatedMessages.length;

      await supabase
        .from('support_chats')
        .update({ messages: updatedMessages, unread_admin: true, updated_at: new Date().toISOString() })
        .eq('id', chatSessionId);
    } finally {
      setSendingChatMsg(false);
    }
  };

  const handleVote = async (type: 'like' | 'dislike') => {
    if (hasVoted) return;
    setHasVoted(true);
    const next = {
      likes: type === 'like' ? likesData.likes + 1 : likesData.likes,
      dislikes: type === 'dislike' ? likesData.dislikes + 1 : likesData.dislikes,
    };
    setLikesData(next);
    try {
      await supabase.from('site_likes').update({ likes_count: next.likes, dislikes_count: next.dislikes }).eq('id', 1);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewForm.name.trim() || !reviewForm.comment.trim()) return;
    setSubmittingReview(true);
    setReviewNotice(null);
    try {
      await supabase.from('site_reviews').insert([
        {
          author_name: reviewForm.name,
          rating: reviewForm.rating,
          comment_text: reviewForm.comment,
          is_approved: false,
        },
      ]);
      setReviewNotice(
        lang === 'en'
          ? 'Submitted for moderation. Approved reviews appear publicly.'
          : 'അഡ്മിൻ പരിശോധിച്ച ശേഷം പ്രസിദ്ധീകരിക്കും.'
      );
      setReviewForm({ name: '', rating: 5, comment: '' });
    } catch {
      setReviewNotice('Could not submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const selectedPlanPricingPreview = getSelectedPlanAmountAndDays();

  const stepTopColors = [
    'border-t-[#0F6CBD]',
    'border-t-[#0D9488]',
    'border-t-[#D97706]',
    'border-t-[#4F46E5]',
    'border-t-[#107C10]',
  ];

  return (
    <div
      className={`min-h-screen bg-[#F3F5F8] text-[#1B1F24] overflow-x-hidden pb-24 ${
        lang === 'ml' ? 'font-malayalam' : 'font-sans'
      }`}
      style={{ fontFamily: '"Segoe UI Variable", "Segoe UI", system-ui, "Noto Sans Malayalam", sans-serif' }}
    >
     <style>{`
        @keyframes rtsTickerScroll {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .rts-ticker-viewport {
          flex: 1 1 0%;
          min-width: 0;
          overflow: hidden;
          mask-image: linear-gradient(to right, transparent, #000 3%, #000 97%, transparent);
          -webkit-mask-image: linear-gradient(to right, transparent, #000 3%, #000 97%, transparent);
        }
        .rts-ticker-track {
          display: flex;
          width: max-content;
          will-change: transform;
          animation: rtsTickerScroll 22s linear infinite;
        }
        .rts-ticker-track:hover {
          animation-play-state: paused;
        }
        .rts-ticker-segment {
          display: flex;
          align-items: center;
          flex-shrink: 0;
          white-space: nowrap;
          padding-right: 4rem;
        }
        .rts-hover-card {
          transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms ease, border-color 220ms ease;
        }
        .rts-hover-card:hover {
          transform: translateY(-4px) rotate(-0.5deg);
          box-shadow: 0 12px 24px -10px rgba(15, 108, 189, 0.22);
        }
        @media (prefers-reduced-motion: reduce) {
          .rts-ticker-track,
          .rts-ticker-track:hover,
          .rts-hover-card,
          .rts-hover-card:hover {
            animation: none;
            transition: none;
            transform: none;
          }
        }
      `}</style>

      {/* Super-Admin-Controlled Announcement Ticker */}
      {superAdminAnnouncement && showAnnouncement && tickerEnabled && (
        <div className="bg-[#E6F0FA] border-b border-[#C5DDF5] text-[#0C4A85] px-3 sm:px-4 py-2 text-xs">
          <div className="max-w-6xl mx-auto flex items-center gap-3">
            <Bell className="w-3.5 h-3.5 text-[#0F6CBD] shrink-0" />
            <div className="rts-ticker-viewport">
              {tickerScroll ? (
                <div className="rts-ticker-track font-medium">
                  <div className="rts-ticker-segment">
                    <span>{superAdminAnnouncement}</span>
                    <span className="mx-8 opacity-40">•</span>
                    <span>{superAdminAnnouncement}</span>
                  </div>
                  <div className="rts-ticker-segment" aria-hidden="true">
                    <span>{superAdminAnnouncement}</span>
                    <span className="mx-8 opacity-40">•</span>
                    <span>{superAdminAnnouncement}</span>
                  </div>
                </div>
              ) : (
                <p className="truncate font-medium">{superAdminAnnouncement}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowAnnouncement(false)}
              aria-label="Dismiss announcement"
              className="p-1 rounded hover:bg-[#D5E7F8] text-[#0C4A85] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Fluent Sticky Header */}
      <header className="bg-white border-b border-[#E1E5EA] py-3 px-3 sm:px-6 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 sm:gap-3">
          <a href="#top" className="flex items-center gap-2 min-w-0">
            <img
              src="/rts-logo.png"
              alt="RTS Smart Print logo"
              className="w-8 h-8 rounded-lg object-contain border border-[#E1E5EA] bg-white shrink-0"
            />
            <div className="min-w-0">
              <span className="font-semibold text-sm sm:text-base text-[#1B1F24] block truncate">
                RTS Smart Print
              </span>
              <span className="text-[11px] text-[#5B6470] hidden sm:block truncate">
                RTS Digital Seva · Microsoft Store v1.0.9.0
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[#5B6470]">
            <a href="#how-it-works" className="hover:text-[#0F6CBD]">How it works</a>
            <a href="#windows-agent-section" className="hover:text-[#0F6CBD]">Windows Agent</a>
            <a href="#pricing-section" className="hover:text-[#0F6CBD]">Pricing</a>
            <a href="#faq-section" className="hover:text-[#0F6CBD]">FAQ</a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ml' : 'en')}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg border border-[#E1E5EA] bg-white hover:bg-[#F3F5F8] text-xs font-medium text-[#1B1F24]"
            >
              <Languages className="w-3.5 h-3.5 text-[#0F6CBD]" />
              <span>{lang === 'en' ? 'മലയാളം' : 'English'}</span>
            </button>
            <button
              type="button"
              onClick={scrollToForm}
              className="whitespace-nowrap inline-flex items-center gap-1 px-3 sm:px-3.5 py-2 rounded-lg bg-[#0F6CBD] hover:bg-[#0C5A9E] text-white text-xs font-semibold"
            >
              <span className="sm:hidden">{freeTrialEnabled ? 'Free trial' : 'Buy plan'}</span>
              <span className="hidden sm:inline">{freeTrialEnabled ? t.applyNowBtn : t.buyBtn}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Rich Fluent Blue Hero Band */}
      <section id="top" className="bg-gradient-to-br from-[#0F6CBD] via-[#0B5AA1] to-[#083E73] text-white">
        <div className="max-w-6xl mx-auto px-4 py-10 sm:py-14 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-white bg-white/15 border border-white/25 px-3 py-1 rounded-full">
              <MicrosoftStoreEmblem className="w-3.5 h-3.5" />
              <span>{t.heroEyebrow}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold text-white tracking-tight leading-tight">
              {t.heroTitle}
            </h1>

            <p className="text-sm sm:text-base text-blue-50/90 leading-relaxed max-w-xl">
              {t.heroDesc}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={scrollToForm}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white hover:bg-blue-50 text-[#0C4A85] text-sm font-semibold shadow-md transition"
              >
                <span>{freeTrialEnabled ? t.applyNowBtn : t.buyBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={scrollToPricing}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/40 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition"
              >
                {t.viewPlansBtn}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/20 text-xs tabular-nums">
              <div>
                <p className="text-lg sm:text-xl font-semibold text-white">0%</p>
                <p className="text-blue-100/80">Platform commission</p>
              </div>
              <div>
                <p className="text-lg sm:text-xl font-semibold text-[#86EFAC]">v1.0.9.0</p>
                <p className="text-blue-100/80">Store agent live</p>
              </div>
              <div>
                <p className="text-lg sm:text-xl font-semibold text-white">1h–24h</p>
                <p className="text-blue-100/80">Queue retention</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-xl overflow-hidden bg-white shadow-2xl ring-1 ring-black/15">
              <div className="flex items-center gap-1.5 px-3 py-2 bg-[#F3F5F8] border-b border-[#E1E5EA]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
                <span className="ml-2 text-[11px] font-medium text-[#5B6470]">
                  RTS Print Agent v1.0.9.0 — Live Counter Monitor
                </span>
              </div>
              <img
                src="/agent-v109-monitor.png"
                alt="RTS Smart Print Agent v1.0.9.0 Live Counter Monitor"
                className="w-full h-auto object-cover block"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Highlights Band (Top Stripes + Hover Lift) */}
      <section className="bg-white border-b border-[#E1E5EA]">
        <div className="max-w-6xl mx-auto px-4 py-8 grid md:grid-cols-3 gap-4">
          <div className="rts-hover-card bg-[#F3F5F8] border border-[#E1E5EA] border-t-4 border-t-[#0F6CBD] rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#E6F0FA] text-[#0F6CBD] flex items-center justify-center">
                <Lock className="w-4 h-4" />
              </div>
              <h2 className="font-semibold text-base text-[#1B1F24]">{t.privacyTitle}</h2>
              <p className="text-sm text-[#5B6470]">{t.privacyDesc}</p>
            </div>
            <a
              href="/?lang=en&modal=privacy#privacy"
              onClick={(e) => {
                e.preventDefault();
                setLang('en');
                setActiveModal('privacy');
              }}
              className="text-xs font-semibold text-[#0F6CBD] hover:underline inline-block"
            >
              {t.privacyLinkText}
            </a>
          </div>

          <div className="rts-hover-card bg-[#F3F5F8] border border-[#E1E5EA] border-t-4 border-t-[#0D9488] rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#E6F4EA] text-[#107C10] flex items-center justify-center">
                <Zap className="w-4 h-4" />
              </div>
              <h2 className="font-semibold text-base text-[#1B1F24]">{t.upiTitle}</h2>
              <p className="text-sm text-[#5B6470]">{t.upiDesc}</p>
            </div>
          </div>

          <div className="rts-hover-card bg-[#F3F5F8] border border-[#E1E5EA] border-t-4 border-t-[#4F46E5] rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center">
                <MicrosoftStoreEmblem className="w-4 h-4" />
              </div>
              <h2 className="font-semibold text-base text-[#1B1F24]">{t.safeTitle}</h2>
              <p className="text-sm text-[#5B6470]">{t.safeDesc}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Windows Agent Section */}
      <section id="windows-agent-section" className="max-w-6xl mx-auto px-4 pt-8 pb-4">
        <div className="bg-white border border-[#E1E5EA] rounded-xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E1E5EA] pb-5">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6CBD]">
                <MicrosoftStoreEmblem className="w-3.5 h-3.5" />
                <span>Microsoft Store Published · 9P2C1QTM2853</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold text-[#1B1F24]">
                {t.agentTitle}
              </h2>
              <p className="text-sm text-[#5B6470]">
                {t.agentDesc}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E1E5EA] bg-[#F3F5F8] text-xs font-semibold text-[#107C10] shrink-0">
              <CheckCircle2 className="w-4 h-4" />
              <span>{IS_STORE_CERTIFIED ? t.agentBadge : 'Windows Agent'}</span>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4 text-sm">
            <div className="rts-hover-card border border-[#E1E5EA] border-t-4 border-t-[#0F6CBD] rounded-xl p-4 bg-[#F3F5F8]">
              <span className="text-xs font-semibold text-[#0F6CBD] block mb-1">Step 1</span>
              <p className="text-[#1B1F24] font-medium">{t.agentStep1Title}</p>
              <p className="text-xs text-[#5B6470] mt-1">{t.agentStep1Desc}</p>
            </div>
            <div className="rts-hover-card border border-[#E1E5EA] border-t-4 border-t-[#0D9488] rounded-xl p-4 bg-[#F3F5F8]">
              <span className="text-xs font-semibold text-[#0D9488] block mb-1">Step 2</span>
              <p className="text-[#1B1F24] font-medium">{t.agentStep2Title}</p>
              <p className="text-xs text-[#5B6470] mt-1">{t.agentStep2Desc}</p>
            </div>
            <div className="rts-hover-card border border-[#E1E5EA] border-t-4 border-t-[#D97706] rounded-xl p-4 bg-[#F3F5F8]">
              <span className="text-xs font-semibold text-[#D97706] block mb-1">Step 3</span>
              <p className="text-[#1B1F24] font-medium">{t.agentStep3Title}</p>
              <p className="text-xs text-[#5B6470] mt-1">{t.agentStep3Desc}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Queue Controls */}
      <section className="max-w-6xl mx-auto px-4 py-4">
        <div className="bg-white border border-[#E1E5EA] rounded-xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between gap-4 border-b border-[#E1E5EA] pb-4">
            <div>
              <h2 className="text-xl font-semibold text-[#1B1F24]">{t.storageHeadline}</h2>
              <p className="text-sm text-[#5B6470] mt-1">{t.storageSub}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#E6F0FA] text-[#0F6CBD] flex items-center justify-center shrink-0">
              <ServerOff className="w-5 h-5" />
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="rts-hover-card border border-[#E1E5EA] border-t-4 border-t-[#0F6CBD] rounded-xl p-4 bg-white space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-sm text-[#1B1F24]">
                <HardDrive className="w-4 h-4 text-[#0F6CBD]" />
                <span>{t.storageP1Title}</span>
              </div>
              <p className="text-xs text-[#5B6470]">{t.storageP1Desc}</p>
            </div>
            <div className="rts-hover-card border border-[#E1E5EA] border-t-4 border-t-[#107C10] rounded-xl p-4 bg-white space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-sm text-[#1B1F24]">
                <Sliders className="w-4 h-4 text-[#107C10]" />
                <span>{t.storageP2Title}</span>
              </div>
              <p className="text-xs text-[#5B6470]">{t.storageP2Desc}</p>
            </div>
            <div className="rts-hover-card border border-[#E1E5EA] border-t-4 border-t-[#4F46E5] rounded-xl p-4 bg-white space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-sm text-[#1B1F24]">
                <Trash2 className="w-4 h-4 text-[#4F46E5]" />
                <span>{t.storageP3Title}</span>
              </div>
              <p className="text-xs text-[#5B6470]">{t.storageP3Desc}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Demo Video + How It Works */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 py-4 space-y-6">
        <div className="bg-white border border-[#E1E5EA] rounded-xl p-6 sm:p-8 shadow-sm grid md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6CBD] bg-[#E6F0FA] px-3 py-1 rounded-full">
              <PlayCircle className="w-3.5 h-3.5" />
              <span>{t.videoBadge}</span>
            </span>
            <h2 className="text-2xl font-semibold text-[#1B1F24]">{t.videoTitle}</h2>
            <p className="text-sm text-[#5B6470]">{t.videoSub}</p>
            <div className="flex flex-wrap gap-2 pt-2 text-xs text-[#5B6470]">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F3F5F8] border border-[#E1E5EA]">
                <QrCode className="w-3.5 h-3.5 text-[#0F6CBD]" /> QR Standee
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F3F5F8] border border-[#E1E5EA]">
                <CreditCard className="w-3.5 h-3.5 text-[#107C10]" /> UPI / Counter
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F3F5F8] border border-[#E1E5EA]">
                <Printer className="w-3.5 h-3.5 text-[#4F46E5]" /> Auto-Pilot
              </span>
            </div>
          </div>

          <div className="md:col-span-5 flex justify-center">
            <div className="w-full max-w-[337px] aspect-[337/599] rounded-xl overflow-hidden border border-[#E1E5EA] bg-[#1B1F24] shadow-md">
              <iframe
                width={videoEmbed.width}
                height={videoEmbed.height}
                className="w-full h-full"
                src={videoEmbed.src}
                title={videoEmbed.title}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E1E5EA] rounded-xl p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-center gap-2 border-b border-[#E1E5EA] pb-3">
            <Cpu className="w-5 h-5 text-[#0F6CBD]" />
            <h2 className="text-xl font-semibold text-[#1B1F24]">How RTS Smart Print works</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { img: '/step1_scan_qr_code.png', step: '1', title: 'Scan counter QR', desc: 'Open the upload page on your phone camera.' },
              { img: '/step2_upload_file.png', step: '2', title: 'Upload & configure', desc: 'Select PDF/image, copies, color, and duplex.' },
              { img: '/step3_pay_amount.png', step: '3', title: 'Pay with 0% commission', desc: 'Dynamic page rate with UPI or counter payment.' },
              { img: '/step4_order_received.png', step: '4', title: 'Live print queue', desc: 'Order appears immediately in Shop Admin.' },
              { img: '/step5_auto_print.png', step: '5', title: 'Spool to printer', desc: 'Auto-Pilot or Manual approval on Windows.' },
            ].map((s, idx) => (
              <div
                key={s.step}
                className={`rts-hover-card border border-[#E1E5EA] border-t-4 ${stepTopColors[idx % stepTopColors.length]} rounded-xl p-4 bg-[#F3F5F8] space-y-2.5`}
              >
                <div className="h-28 bg-white rounded-lg border border-[#E1E5EA] flex items-center justify-center p-2">
                  <img src={s.img} alt={s.title} className="max-h-full max-w-full object-contain" />
                </div>
                <div className="text-xs font-semibold text-[#0F6CBD]">Step {s.step}</div>
                <h3 className="font-semibold text-sm text-[#1B1F24]">{s.title}</h3>
                <p className="text-xs text-[#5B6470]">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing-section" className="max-w-5xl mx-auto px-4 py-6">
        <div className="text-center mb-6 space-y-1">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6CBD] bg-[#E6F0FA] px-3 py-1 rounded-full">
            <Tag className="w-3.5 h-3.5" />
            <span>{freeTrialEnabled ? t.trialBadge : 'Subscription plans'}</span>
          </span>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#1B1F24]">{t.plansTitle}</h2>
          <p className="text-sm text-[#5B6470]">{t.plansSubtitle}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {(dbPlans.length > 0
            ? dbPlans
            : [
                {
                  id: 'fallback-monthly',
                  plan_slug: 'starter_monthly',
                  name: 'Starter Station',
                  original_price: Number(customMonthly) || 299,
                  offer_price: Number(customMonthly) || 299,
                  billing_period: 'month',
                  trial_days: Number(customTrialDays) || 7,
                  badge_text: 'Recommended',
                  features: [
                    'Counter Configuration & QR Standee',
                    'Live Print Queue & Dynamic Page Rate',
                    'Auto-Pilot & Manual Approval',
                    '0% platform commission',
                  ],
                  is_active: true,
                },
              ]
          ).map((plan, index) => {
            const isRecommended = index === 0;
            const isComingSoon = plan.badge_text?.toLowerCase().includes('coming soon');
            return (
              <div
                key={plan.id}
                className={`rts-hover-card bg-white rounded-xl p-6 shadow-sm flex flex-col justify-between ${
                  isRecommended
                    ? 'border-2 border-[#0F6CBD] border-t-4 border-t-[#0F6CBD]'
                    : 'border border-[#E1E5EA] border-t-4 border-t-[#0D9488]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-lg text-[#1B1F24]">{plan.name}</h3>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#E6F0FA] text-[#0F6CBD]">
                      {plan.badge_text || (isRecommended ? 'Recommended' : 'Standard')}
                    </span>
                  </div>

                  <div className="mt-3 mb-4 tabular-nums">
                    <span className="text-3xl font-semibold text-[#1B1F24]">₹{plan.offer_price}</span>
                    {plan.original_price > plan.offer_price && (
                      <span className="text-sm text-[#5B6470] line-through ml-2">₹{plan.original_price}</span>
                    )}
                    <span className="text-xs text-[#5B6470] ml-1">/{plan.billing_period}</span>
                    {freeTrialEnabled && plan.trial_days > 0 && (
                      <p className="text-xs font-medium text-[#107C10] mt-1 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{plan.trial_days}-day free trial included</span>
                      </p>
                    )}
                  </div>

                  <ul className="space-y-2 text-sm text-[#5B6470]">
                    {(plan.features?.length ? plan.features : ['Counter QR Standee', 'Live Print Queue', '0% commission']).map(
                      (feat, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <Check className="w-4 h-4 text-[#107C10] shrink-0" />
                          <span>{feat}</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isComingSoon}
                  onClick={() => {
                    const targetSlug = plan.billing_period?.toLowerCase().includes('year')
                      ? 'starter_yearly'
                      : 'starter_monthly';
                    setFormData((prev) => ({ ...prev, selectedPlan: targetSlug }));
                    scrollToForm();
                  }}
                  className={`mt-6 w-full py-2.5 rounded-lg text-sm font-semibold ${
                    isComingSoon
                      ? 'bg-[#F3F5F8] text-[#5B6470] cursor-not-allowed'
                      : 'bg-[#0F6CBD] hover:bg-[#0C5A9E] text-white'
                  }`}
                >
                  {isComingSoon ? 'Coming soon' : `Select ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>

        <p className="text-center text-xs text-[#5B6470] mt-4">{t.pricingFootnote}</p>
      </section>

      {/* FAQ Section */}
      <section id="faq-section" className="max-w-5xl mx-auto px-4 py-6">
        <div className="bg-white border border-[#E1E5EA] rounded-xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-[#E1E5EA] pb-3">
            <HelpCircle className="w-5 h-5 text-[#0F6CBD]" />
            <h2 className="text-xl font-semibold text-[#1B1F24]">
              {lang === 'en' ? 'Frequently asked questions' : 'പൊതുവായ ചോദ്യങ്ങൾ'}
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => (
              <div
                key={idx}
                className={`rts-hover-card border border-[#E1E5EA] border-l-4 ${
                  idx % 2 === 0 ? 'border-l-[#0F6CBD]' : 'border-l-[#0D9488]'
                } rounded-xl p-4 bg-[#F3F5F8] space-y-1`}
              >
                <h3 className="font-semibold text-sm text-[#1B1F24]">{lang === 'en' ? item.qEn : item.qMl}</h3>
                <p className="text-sm text-[#5B6470]">{lang === 'en' ? item.aEn : item.aMl}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Registration Form */}
      <section id="inquiry-form-section" className="max-w-2xl mx-auto px-4 py-6">
        <div className="bg-white border border-[#E1E5EA] border-t-4 border-t-[#0F6CBD] rounded-xl p-6 sm:p-8 shadow-sm">
          {submitted ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#E8F5E9] text-[#107C10] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-semibold text-[#1B1F24]">
                {provisionedShop ? 'Payment verified and shop activated' : t.successTitle}
              </h2>
              <p className="text-sm text-[#5B6470]">
                {provisionedShop
                  ? `${provisionedShop.name} (${provisionedShop.planLabel}) is active. Details were sent to ${formData.email}.`
                  : t.successDesc}
              </p>

              {provisionedShop && (
                <div className="bg-[#F3F5F8] border border-[#E1E5EA] rounded-xl p-4 text-left space-y-2 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#5B6470]">User ID</span>
                    <span className="font-semibold text-[#1B1F24]">{provisionedShop.adminUsername}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6470]">6-Digit Admin PIN</span>
                    <span className="font-semibold text-[#1B1F24]">{provisionedShop.adminPin}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6470]">6-Digit Pairing Code</span>
                    <span className="font-semibold text-[#1B1F24]">{provisionedShop.pairingCode}</span>
                  </div>
                  <div className="pt-2 flex flex-wrap gap-2">
                    <a
                      href={provisionedShop.adminUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-[#0F6CBD] text-white font-semibold inline-flex items-center gap-1"
                    >
                      <span>Open Shop Admin</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={provisionedShop.kioskUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg border border-[#E1E5EA] bg-white text-[#1B1F24] font-semibold inline-flex items-center gap-1"
                    >
                      <span>Open Kiosk</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setProvisionedShop(null);
                  setFormError(null);
                }}
                className="px-4 py-2 rounded-lg border border-[#E1E5EA] text-xs font-semibold text-[#1B1F24]"
              >
                Register another shop
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold text-[#1B1F24]">{t.formTitle}</h2>
                <p className="text-sm text-[#5B6470] mt-0.5">{t.formSubtitle}</p>
              </div>

              <div className="p-3 rounded-lg bg-[#F3F5F8] border border-[#E1E5EA] text-xs text-[#1B1F24] flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  {freeTrialEnabled ? (
                    <Sparkles className="w-4 h-4 text-[#107C10] shrink-0" />
                  ) : (
                    <CreditCard className="w-4 h-4 text-[#0F6CBD] shrink-0" />
                  )}
                  <span>
                    {freeTrialEnabled
                      ? `${customTrialDays}-day free trial enabled for initial onboarding.`
                      : 'Direct checkout enabled; shops activate after payment verification.'}
                  </span>
                </span>
                {!freeTrialEnabled && <span className="font-semibold tabular-nums">₹{selectedPlanPricingPreview.amount}</span>}
              </div>

              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="businessName" className="block text-xs font-semibold text-[#1B1F24] mb-1">
                  {t.businessNameLabel}
                </label>
                <input
                  id="businessName"
                  type="text"
                  required
                  value={formData.businessName}
                  onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E1E5EA] bg-white text-sm outline-none focus:border-[#0F6CBD]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ownerName" className="block text-xs font-semibold text-[#1B1F24] mb-1">
                    {t.ownerNameLabel}
                  </label>
                  <input
                    id="ownerName"
                    type="text"
                    required
                    value={formData.ownerName}
                    onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E1E5EA] bg-white text-sm outline-none focus:border-[#0F6CBD]"
                  />
                </div>
                <div>
                  <label htmlFor="phone" className="block text-xs font-semibold text-[#1B1F24] mb-1">
                    {t.phoneLabel}
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E1E5EA] bg-white text-sm tabular-nums outline-none focus:border-[#0F6CBD]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="email" className="block text-xs font-semibold text-[#1B1F24] mb-1">
                    {t.emailLabel}
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E1E5EA] bg-white text-sm outline-none focus:border-[#0F6CBD]"
                  />
                </div>
                <div>
                  <label htmlFor="city" className="block text-xs font-semibold text-[#1B1F24] mb-1">
                    {t.cityLabel}
                  </label>
                  <input
                    id="city"
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E1E5EA] bg-white text-sm outline-none focus:border-[#0F6CBD]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="selectedPlan" className="block text-xs font-semibold text-[#1B1F24] mb-1">
                    {t.planLabel}
                  </label>
                  <select
                    id="selectedPlan"
                    value={formData.selectedPlan}
                    onChange={(e) => setFormData({ ...formData, selectedPlan: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#E1E5EA] bg-white text-sm outline-none focus:border-[#0F6CBD]"
                  >
                    <option value="starter_monthly">Monthly Plan (₹{customMonthly}/mo)</option>
                    <option value="starter_yearly">Yearly Plan (₹{customYearly}/yr)</option>
                    {freeTrialEnabled && <option value="trial_7">{customTrialDays}-Day Free Trial (₹0)</option>}
                  </select>
                </div>
                <div>
                  <label htmlFor="printerModel" className="block text-xs font-semibold text-[#1B1F24] mb-1">
                    {t.printerLabel}
                  </label>
                  <input
                    id="printerModel"
                    type="text"
                    placeholder="HP, Canon, Epson, Brother"
                    value={formData.printerModel}
                    onChange={(e) => setFormData({ ...formData, printerModel: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E1E5EA] bg-white text-sm outline-none focus:border-[#0F6CBD]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-lg bg-[#0F6CBD] hover:bg-[#0C5A9E] text-white font-semibold text-sm transition"
              >
                {loading
                  ? t.btnSubmitting
                  : freeTrialEnabled
                  ? t.btnSubmit
                  : `Pay ₹${selectedPlanPricingPreview.amount} & activate shop`}
              </button>

              <p className="text-xs text-[#5B6470] text-center">{t.formPrivacyNote}</p>
            </form>
          )}
        </div>
      </section>

      {/* Reviews Section (no seeded fake counts) */}
      {showReviewsSection && (
        <section id="reviews-section" className="max-w-5xl mx-auto px-4 py-6">
          <div className="bg-white border border-[#E1E5EA] rounded-xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E1E5EA] pb-4">
              <div>
                <h2 className="text-lg font-semibold text-[#1B1F24] flex items-center gap-2">
                  <Star className="w-4 h-4 text-[#0F6CBD]" />
                  <span>Partner feedback</span>
                </h2>
                <p className="text-xs text-[#5B6470]">Moderated reviews from participating counters.</p>
              </div>
              <div className="flex items-center gap-3 bg-[#F3F5F8] px-3.5 py-2 rounded-lg border border-[#E1E5EA] tabular-nums text-xs">
                <button type="button" onClick={() => handleVote('like')} disabled={hasVoted} className="inline-flex items-center gap-1 text-[#107C10] disabled:opacity-50">
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>{likesData.likes}</span>
                </button>
                <span className="text-[#CBD5E1]">|</span>
                <button type="button" onClick={() => handleVote('dislike')} disabled={hasVoted} className="inline-flex items-center gap-1 text-[#5B6470] disabled:opacity-50">
                  <ThumbsDown className="w-3.5 h-3.5" />
                  <span>{likesData.dislikes}</span>
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <form onSubmit={handleSubmitReview} className="border border-[#E1E5EA] rounded-xl p-4 bg-[#F3F5F8] space-y-3 text-xs">
                <div className="font-semibold text-sm text-[#1B1F24] flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-[#0F6CBD]" />
                  <span>Submit feedback</span>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Shop or business name"
                  value={reviewForm.name}
                  onChange={(e) => setReviewForm({ ...reviewForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E1E5EA] bg-white outline-none focus:border-[#0F6CBD]"
                />
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E1E5EA] bg-white outline-none focus:border-[#0F6CBD]"
                >
                  <option value={5}>5 / 5</option>
                  <option value={4}>4 / 5</option>
                  <option value={3}>3 / 5</option>
                  <option value={2}>2 / 5</option>
                  <option value={1}>1 / 5</option>
                </select>
                <textarea
                  required
                  rows={3}
                  placeholder="Share your experience"
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E1E5EA] bg-white outline-none focus:border-[#0F6CBD]"
                />
                {reviewNotice && <p className="text-[#0F6CBD] font-medium">{reviewNotice}</p>}
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full py-2 rounded-lg bg-[#0F6CBD] hover:bg-[#0C5A9E] text-white font-semibold"
                >
                  {submittingReview ? 'Submitting...' : 'Submit review'}
                </button>
              </form>

              <div className="space-y-3 max-h-[300px] overflow-y-auto">
                {reviewsList.length === 0 ? (
                  <div className="h-full min-h-[180px] border border-dashed border-[#CBD5E1] rounded-xl flex items-center justify-center text-xs text-[#5B6470]">
                    No published reviews yet.
                  </div>
                ) : (
                  reviewsList.map((rev) => (
                    <div key={rev.id} className="rts-hover-card border border-[#E1E5EA] rounded-xl p-4 bg-[#F3F5F8] space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-[#1B1F24]">
                        <span>{rev.author_name}</span>
                        <span>{rev.rating}/5</span>
                      </div>
                      <p className="text-xs text-[#5B6470]">{rev.comment_text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Support & Footer (no phone numbers, no WhatsApp, verifiable badges only) */}
      <section id="rts-support-section" className="max-w-5xl mx-auto px-4 py-6">
        <div className="bg-white border border-[#E1E5EA] rounded-xl p-6 text-center space-y-3 shadow-sm">
          <h2 className="text-lg font-semibold text-[#1B1F24]">{t.supportSectionTitle}</h2>
          <p className="text-sm text-[#5B6470]">
            RTS Digital Seva (RTS Reliable Technology Services) · Kerala, India
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <a
              href="mailto:info@rtsdigitalseva.online?subject=RTS%20Smart%20Print%20Support"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F6CBD] hover:bg-[#0C5A9E] text-white text-xs font-semibold"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{t.contactSupportBtn}</span>
            </a>
            <button
              type="button"
              onClick={() => setActiveModal('about')}
              className="px-4 py-2 rounded-lg border border-[#E1E5EA] bg-white text-xs font-semibold text-[#1B1F24]"
            >
              About Us
            </button>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E1E5EA] bg-white py-8 px-4 text-center text-xs text-[#5B6470] space-y-3">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3F5F8] border border-[#E1E5EA] font-medium text-[#1B1F24]">
            <MicrosoftStoreEmblem className="w-3.5 h-3.5" />
            <span>Microsoft Store published</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3F5F8] border border-[#E1E5EA] font-medium text-[#1B1F24]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0F6CBD]" />
            <span>RTS Digital Seva</span>
          </span>
        </div>

        <p className="font-medium text-[#1B1F24]">
          © 2026 RTS Smart Print · RTS Digital Seva (RTS Reliable Technology Services), Kerala, India.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={() => setActiveModal('privacy')} className="hover:text-[#0F6CBD]">Privacy Policy</button>
          <span>·</span>
          <button type="button" onClick={() => setActiveModal('terms')} className="hover:text-[#0F6CBD]">Terms</button>
          <span>·</span>
          <button type="button" onClick={() => setActiveModal('refund')} className="hover:text-[#0F6CBD]">Refund Policy</button>
          <span>·</span>
          <button type="button" onClick={() => setActiveModal('about')} className="hover:text-[#0F6CBD]">About</button>
          <span>·</span>
          <button type="button" onClick={() => setActiveModal('contact')} className="hover:text-[#0F6CBD]">Contact</button>
          <span>·</span>
          <button type="button" onClick={scrollToSupport} className="hover:text-[#0F6CBD]">Support</button>
        </div>
      </footer>

      {/* Legal Modals */}
      {activeModal && (
        <div id={activeModal} className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E1E5EA] rounded-xl max-w-lg w-full p-6 max-h-[85vh] overflow-y-auto space-y-4 shadow-xl text-sm text-[#5B6470]">
            <div className="flex items-center justify-between border-b border-[#E1E5EA] pb-3">
              <h3 className="font-semibold text-[#1B1F24] capitalize">{activeModal}</h3>
              <button type="button" onClick={handleCloseModal} className="p-1 rounded-lg hover:bg-[#F3F5F8]">
                <X className="w-4 h-4 text-[#1B1F24]" />
              </button>
            </div>
            {activeModal === 'about' && (
              <p>
                RTS Smart Print and RTS Print Agent (9P2C1QTM2853) are operated by RTS Digital Seva (RTS Reliable Technology Services), Kerala, India. Not affiliated with any UK business using rtsprint.co.uk.
              </p>
            )}
            {activeModal === 'privacy' && (
              <p>
                Uploaded print files are processed to fulfill counter orders according to the shop retention schedule (1h, 4h, 12h, or 24h). Contact info@rtsdigitalseva.online for inquiries.
              </p>
            )}
            {activeModal === 'terms' && (
              <p>
                Subscriptions are billed in INR with 0% platform commission on customer counter transactions.
              </p>
            )}
            {activeModal === 'refund' && (
              <p>
                Free trial availability is controlled per onboarding cycle. Contact info@rtsdigitalseva.online for billing support.
              </p>
            )}
            {activeModal === 'contact' && (
              <p>
                Support email: <a href="mailto:info@rtsdigitalseva.online" className="text-[#0F6CBD] underline">info@rtsdigitalseva.online</a>
              </p>
            )}
          </div>
        </div>
      )}

      {/* Floating Live Support Chat */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
        {chatOpen && (
          <div className="w-[340px] sm:w-[370px] max-w-[calc(100vw-24px)] bg-white text-[#1B1F24] rounded-xl shadow-xl border border-[#E1E5EA] overflow-hidden mb-2.5 flex flex-col">
            <div className="bg-[#0F6CBD] text-white px-4 py-3 flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-sm">RTS Smart Print Support</h4>
                <p className="text-[11px] text-blue-100">
                  {chatSessionId && chatUser.name ? `Connected as ${chatUser.name}` : 'Live admin chat'}
                </p>
              </div>
              <button type="button" onClick={() => setChatOpen(false)} className="p-1 hover:bg-white/10 rounded">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 max-h-60 overflow-y-auto space-y-2 bg-[#F3F5F8] text-xs">
              {chatMessages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`rounded-xl px-3 py-2 max-w-[85%] ${
                      msg.sender === 'user'
                        ? 'bg-[#0F6CBD] text-white'
                        : msg.sender === 'admin'
                        ? 'bg-[#E8F5E9] border border-[#A5D6A7] text-[#1B1F24]'
                        : 'bg-white border border-[#E1E5EA] text-[#1B1F24]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {CHAT_FAQ_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectChatTopic(opt)}
                    className="px-2.5 py-1 rounded-full bg-white border border-[#E1E5EA] hover:border-[#0F6CBD] text-[11px] text-[#1B1F24]"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div ref={chatEndRef} />
            </div>

            {chatError && <p className="px-3 pt-2 text-[11px] text-red-600">{chatError}</p>}

            {!chatSessionId ? (
              <form onSubmit={handleStartLiveChat} className="p-3 bg-white border-t border-[#E1E5EA] space-y-2 text-xs">
                <input
                  type="text"
                  required
                  placeholder="Your name *"
                  value={chatUser.name}
                  onChange={(e) => setChatUser({ ...chatUser, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E1E5EA] outline-none focus:border-[#0F6CBD]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="tel"
                    required
                    placeholder="Phone *"
                    value={chatUser.phone}
                    onChange={(e) => setChatUser({ ...chatUser, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E1E5EA] outline-none focus:border-[#0F6CBD]"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email *"
                    value={chatUser.email}
                    onChange={(e) => setChatUser({ ...chatUser, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E1E5EA] outline-none focus:border-[#0F6CBD]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={startingChat}
                  className="w-full py-2 rounded-lg bg-[#0F6CBD] hover:bg-[#0C5A9E] text-white font-semibold"
                >
                  {startingChat ? 'Connecting...' : 'Start live chat'}
                </button>
              </form>
            ) : (
              <div className="bg-white border-t border-[#E1E5EA]">
                <form onSubmit={handleSendCustomChat} className="p-2 flex gap-2">
                  <input
                    type="text"
                    placeholder="Type a message..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-full border border-[#E1E5EA] text-xs outline-none focus:border-[#0F6CBD]"
                  />
                  <button type="submit" disabled={sendingChatMsg} className="px-3.5 py-1.5 rounded-full bg-[#0F6CBD] text-white text-xs font-semibold">
                    Send
                  </button>
                </form>
                <div className="px-3 pb-2 flex justify-between text-[10px] text-[#5B6470]">
                  <span>Auto-refreshes after {chatTimeoutMinutes} min</span>
                  <button type="button" onClick={resetCustomerChatToFresh} className="text-[#0F6CBD] hover:underline">
                    New chat
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setChatOpen(!chatOpen)}
          className="px-4 py-2.5 rounded-full bg-[#0F6CBD] hover:bg-[#0C5A9E] text-white font-semibold text-xs shadow-lg flex items-center gap-2"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Help &amp; Offers Chat</span>
        </button>
      </div>
    </div>
  );
};

export default BusinessLandingPage;
