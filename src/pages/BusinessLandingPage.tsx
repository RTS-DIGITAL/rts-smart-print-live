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
  Store, 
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
  Award,
  HelpCircle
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

const SITE_BASE_URL = "https://www.rtsprint.online";
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbytAx6dxUypNjcrwCHWh537MguDjcvVYqdduYfe4k9_d3-x_HW8xPwc3vxt2NxTpNs/exec";
const RAZORPAY_JS_URL = "https://checkout.razorpay.com/v1/checkout.js";
const CASHFREE_JS_URL = "https://sdk.cashfree.com/js/v3/cashfree.js";
const MICROSOFT_STORE_URL = "https://apps.microsoft.com/detail/9P2C1QTM2853";
const IS_STORE_CERTIFIED = true;
const DEFAULT_VIDEO_EMBED_INPUT = `<iframe width="337" height="599" src="https://www.youtube.com/embed/kr7fXGDH_wk" title="നിങ്ങളുടെ പ്രിന്റിംഗ് കട ഇനി SMART ആക്കാം! 🚀 | RTS Smart Print" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;

const SEO_PAGE_TITLE = "Online Print Order in Payyanur & Kannur | RTS Smart Print";
const SEO_META_DESCRIPTION =
  "Upload documents online, pay by UPI with 0% commission, and pick up prints at your local shop in Payyanur, Kannur.";

const FAQ_ITEMS = [
  {
    qEn: "What is RTS Smart Print?",
    aEn: "RTS Smart Print is a QR and cloud print-queue kiosk system from RTS Digital Seva (RTS Reliable Technology Services) for print shops and digital service centers. Customers scan a counter QR code, upload documents, select print options, and send jobs to the shop's counter queue.",
    qMl: "എന്താണ് RTS Smart Print?",
    aMl: "പ്രിന്റ് ഷോപ്പുകൾക്കും ഡിജിറ്റൽ സേവാ കേന്ദ്രങ്ങൾക്കുമായി RTS Digital Seva (RTS Reliable Technology Services) വികസിപ്പിച്ച ക്ലൗഡ് പ്രിന്റ് ക്യൂ കിയോസ്ക് സംവിധാനമാണ് RTS Smart Print. കസ്റ്റമർ കൗണ്ടറിലെ QR കോഡ് സ്കാൻ ചെയ്ത് ഫയലുകൾ അപ്‌ലോഡ് ചെയ്യുമ്പോൾ പ്രിന്റ് ജോബ് കടയുടെ ക്യൂവിലേക്ക് എത്തുന്നു."
  },
  {
    qEn: "How do I get documents printed online in Payyanur?",
    aEn: "Scan the shop's counter QR code on your phone camera, upload your PDF or image, choose copies and print settings, and complete payment according to the shop's counter option. Your job is sent to the counter queue so you can collect your prints without pen-drive or WhatsApp delays.",
    aEn: "ഫോൺ ക്യാമറ ഉപയോഗിച്ച് കടയിലെ QR കോഡ് സ്കാൻ ചെയ്ത് PDF അല്ലെങ്കിൽ ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യുക. കോപ്പികളും പ്രിന്റ് സെറ്റിംഗുകളും തിരഞ്ഞെടുത്ത് കടയുടെ പേയ്‌മെന്റ് രീതി വഴി പണമടച്ചാൽ പെൻഡ്രൈവ്, വാട്സാപ്പ് കാലതാമസമില്ലാതെ പ്രിന്റ് ലഭിക്കും."
  },
  {
    qEn: "Is UPI payment safe for print orders?",
    aEn: "Yes, customer payments are handled through the shop's configured payment option or counter collection with 0% platform commission from RTS Smart Print. Shopkeepers can also use Auto-Pilot or Manual approval modes to verify orders before printing.",
    aEn: "അതെ, RTS Smart Print-ന് 0% പ്ലാറ്റ്‌ഫോം കമ്മീഷനാണ്, കടയുടെ ക്രമീകരണമനുസരിച്ച് കൗണ്ടറിലോ ഗേറ്റ്‌വേ വഴിയോ പേയ്‌മെന്റ് പൂർത്തിയാക്കാം. Auto-Pilot അല്ലെങ്കിൽ Manual Approval മോഡുകൾ വഴി കടയുടമയ്ക്ക് ഓർഡറുകൾ സുരക്ഷിതമായി കൈകാര്യം ചെയ്യാം."
  },
  {
    qEn: "How long are my files stored?",
    aEn: "Uploaded files are deleted automatically on the shop's chosen schedule of 1, 4, 12, or 24 hours after upload. The RTS Print Agent Windows app also handles counter print jobs without keeping permanent customer files on the kiosk.",
    aEn: "കടയുടമ തിരഞ്ഞെടുക്കുന്ന സമയക്രമം അനുസരിച്ച് (1, 4, 12, അല്ലെങ്കിൽ 24 മണിക്കൂർ) ഫയലുകൾ ഡാഷ്‌ബോർഡിൽ നിന്നും ഡാറ്റാബേസിൽ നിന്നും തനിയെ നീക്കം ചെയ്യപ്പെടും. വിൻഡോസിലെ RTS Print Agent വഴിയും ഫയലുകൾ സ്ഥിരമായി സൂക്ഷിക്കപ്പെടുന്നില്ല."
  },
  {
    qEn: "Which printers are supported?",
    aEn: "RTS Print Agent for Windows works with standard local USB and Wi-Fi printers installed on the shop PC, such as HP, Canon, Epson, and Brother models. Shopkeepers select their target printer inside the Shop Admin dashboard.",
    aEn: "വിൻഡോസ് PC-യിൽ ഇൻസ്റ്റാൾ ചെയ്തിട്ടുള്ള HP, Canon, Epson, Brother തുടങ്ങിയ സാധാരണ USB/Wi-Fi പ്രിന്ററുകളിൽ RTS Print Agent പ്രവർത്തിക്കുന്നു. Shop Admin ഡാഷ്‌ബോർഡിൽ കടയുടമയ്ക്ക് പ്രിന്റർ തിരഞ്ഞെടുക്കാം."
  }
];

const AIO_AND_FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://www.rtsprint.online/#org",
      "name": "RTS Digital Seva",
      "alternateName": "RTS Reliable Technology Services",
      "url": "https://www.rtsprint.online/",
      "sameAs": [
        "https://rtsdigitalseva.online/",
        MICROSOFT_STORE_URL
      ],
      "address": {
        "@type": "PostalAddress",
        "addressLocality": "Payyanur",
        "addressRegion": "Kerala",
        "addressCountry": "IN"
      }
    },
    {
      "@type": "SoftwareApplication",
      "name": "RTS Print Agent",
      "operatingSystem": "Windows",
      "applicationCategory": "UtilitiesApplication",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "INR"
      },
      "publisher": {
        "@id": "https://www.rtsprint.online/#org"
      },
      "url": MICROSOFT_STORE_URL
    },
    {
      "@type": "FAQPage",
      "mainEntity": FAQ_ITEMS.map((item) => ({
        "@type": "Question",
        "name": item.qEn,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": item.aEn
        }
      }))
    }
  ]
};

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  sender: 'bot',
  text: '👋 Namaskaram! Tap a quick topic below or connect with our Admin for live chat:'
};

function generateStandeeToken(): string {
  return `qr_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

function createStandeeToken(): string {
  return generateStandeeToken();
}

function parseEmbedConfig(rawInput: string | null | undefined): {
  src: string;
  title: string;
  width?: number;
  height?: number;
} {
  const fallback = {
    src: 'https://www.youtube.com/embed/kr7fXGDH_wk',
    title: 'നിങ്ങളുടെ പ്രിന്റിംഗ് കട ഇനി SMART ആക്കാം! 🚀 | RTS Smart Print',
    width: 337,
    height: 599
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
    height: heightMatch ? Number(heightMatch[1]) : fallback.height
  };
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }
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
    if ((window as any).Cashfree) {
      resolve(true);
      return;
    }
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

// Beautiful Malayalam Typography Fix: Note the extra line-breaks and non-breaking spaces for proper rendering
const TEXTS = {
  en: {
    heroBadge: "✨ Trusted Counter Print Kiosk • Microsoft Store Published Agent",
    heroTrustLine: "🛡️ Customer files are deleted automatically from the dashboard and database on your chosen schedule (1h, 4h, 12h, or 24h).",
    heroTitle: "Turn Your Print Counter Into a Fast, Trusted Smart Station! 🚀",
    heroDesc: "Made by RTS Digital Seva (RTS Reliable Technology Services) for everyday shops—with RTS Print Agent published on the Microsoft Store. No more WhatsApp file hunting, pen-drive virus worries, or long counter lines. Customers scan your counter QR code, pick their print options, pay at your counter/UPI with 0% platform commission, and print via Auto-Pilot or Manual Approval.",
    geoSummary: "RTS Smart Print is an online printing kiosk system from RTS Reliable Technology Services, Kerala. Customers upload documents by QR code, pay by UPI, and the shop prints them automatically.",
    applyNowBtn: "🚀 Activate Free Trial",
    viewPlansBtn: "💎 View Subscription Plans",
    privacyTitle: "🔒 Customer Privacy First",
    privacyDesc: "Encrypted file queue with automatic deletion after 1h, 4h, 12h, or 24h—so customer documents never stay around unnecessarily.",
    privacyLinkText: "Read Privacy Policy →",
    upiTitle: "💸 0% Commission & Easy Counter Collection",
    upiDesc: "Zero cut from RTS Smart Print. Shops can collect cash at counter, scan QR, or connect their own payment gateway.",
    safeTitle: "🪟 Microsoft Store Published Windows Agent",
    safeDesc: "RTS Print Agent is published on the Microsoft Store by RTS Digital Seva and works smoothly with HP, Canon, Epson, and Brother printers.",
    storageHeadline: "🛡️ Customer Privacy First. Scheduled Automatic File Deletion.",
    storageSub: "Built for busy photocopy shops, DTP centers, and citizen service counters across Kerala.",
    storageP1Title: "☁️ Clean Cloud Print Queue",
    storageP1Desc: "Customer PDFs and photos arrive neatly in your counter queue and are removed on your chosen timer.",
    storageP2Title: "⏰ You Control the Timer",
    storageP2Desc: "Pick the exact auto-delete timer inside Shop Admin: 1 hour, 4 hours, 12 hours, or 24 hours.",
    storageP3Title: "🧹 Automatic Purge Engine",
    storageP3Desc: "Once your timer finishes, files are cleared automatically from the dashboard and database.",
    videoBadge: "🎬 Live Video Demo",
    videoTitle: "Watch How RTS Smart Print Works in Action",
    videoSub: "See how easily customers scan the counter QR code, upload files, and print at your shop.",
    plansTitle: "💰 Transparent & Fair Pricing",
    plansSubtitle: "Simple subscription plans with free trial access",
    trialBadge: "🎁 Free Trial Included",
    pricingFootnote: "Prices are shown in Indian Rupees (₹). Standard taxes apply as applicable.",
    formTitle: "🏪 Get RTS Smart Print for Your Shop",
    formSubtitle: "Fill out this short form and our team will contact you to set up your counter station.",
    businessNameLabel: "🏢 Shop / Business Name *",
    ownerNameLabel: "👤 Owner Name *",
    whatsappLabel: "📱 WhatsApp Number *",
    emailLabel: "📧 Email Address *",
    cityLabel: "📍 City / Taluk (Kerala) *",
    planLabel: "📦 Selected Subscription Plan",
    printerLabel: "🖨️ Counter Printer Model",
    btnSubmit: "⚡ Activate My Counter Station Now",
    btnSubmitting: "⏳ Registering Your Shop...",
    formPrivacyNote: "Your details are used only to contact you about RTS Smart Print.",
    successTitle: "🎉 Registration Received Successfully!",
    successDesc: "Thank you! Our support team at RTS Digital Seva (RTS Reliable Technology Services) will connect with you shortly with your pairing code and setup package.",
    supportSectionTitle: "🎧 RTS Smart Print Support",
    contactSupportBtn: "📩 Contact RTS Support"
  },
  ml: {
    heroBadge: "✨ വിശ്വസനീയ കൗണ്ടർ പ്രിന്റ് കിയോസ്ക് • Microsoft Store-ൽ ലഭ്യമായ Agent",
    heroTrustLine: "🛡️ ഉപഭോക്താക്കളുടെ ഫയലുകൾ കടയുടമ തിരഞ്ഞെടുക്കുന്ന സമയത്ത് (1h, 4h, 12h, 24h) dashboard-ൽ നിന്നും database-ൽ നിന്നും തനിയെ നീക്കം ചെയ്യപ്പെടും.",
    heroTitle: "നിങ്ങളുടെ പ്രിന്റിംഗ് കട ഇനി ഒരു വിശ്വസനീയ സ്മാർട്ട് സ്റ്റേഷനാക്കാം! 🚀",
    heroDesc: "സാധാരണ കടകൾക്കും ഡിജിറ്റൽ സേവാ കേന്ദ്രങ്ങൾക്കും എളുപ്പത്തിൽ ഉപയോഗിക്കാനായി RTS Digital Seva (RTS Reliable Technology Services) വികസിപ്പിച്ച സംവിധാനം—RTS Print Agent ഇപ്പോൾ Microsoft Store-ലും ലഭ്യമാണ്. വാട്സാപ്പിൽ ഫയലുകൾ തേടലും പെൻഡ്രൈവ് പ്രശ്നങ്ങളും ക്യൂവും ഒഴിവാക്കാം. കസ്റ്റമർ കൗണ്ടറിലെ QR കോഡ് സ്കാൻ ചെയ്ത് ഫയലുകൾ അപ്‌ലോഡ് ചെയ്യുമ്പോൾ 0% കമ്മീഷനിൽ Auto-Pilot Mode അല്ലെങ്കിൽ Manual Approval വഴി പ്രിന്റ് ചെയ്യാം.",
    geoSummary: "RTS Reliable Technology Services, Kerala വികസിപ്പിച്ചെടുത്ത ഓൺലൈൻ പ്രിന്റിംഗ് കിയോസ്ക് സംവിധാനമാണ് RTS Smart Print. ഉപഭോക്താക്കൾക്ക് QR കോഡ് വഴി ഫയലുകൾ അപ്‌ലോഡ് ചെയ്ത് പേയ്‌മെന്റ് പൂർത്തിയാക്കി കടയിൽ നിന്ന് എളുപ്പത്തിൽ പ്രിന്റ് എടുക്കാം.",
    applyNowBtn: "🚀 സൗജന്യ ട്രയൽ ആരംഭിക്കൂ",
    viewPlansBtn: "💎 പ്ലാനുകൾ കാണുക",
    privacyTitle: "🔒 Customer Privacy First",
    privacyDesc: "1h, 4h, 12h, അല്ലെങ്കിൽ 24h സമയത്തിനുള്ളിൽ ഫയലുകൾ dashboard-ൽ നിന്നും database-ൽ നിന്നും തനിയെ നീക്കം ചെയ്യപ്പെടുന്നു.",
    privacyLinkText: "പ്രൈവസി പോളിസി കാണുക →",
    upiTitle: "💸 0% കമ്മീഷൻ & എളുപ്പമുള്ള കളക്ഷൻ",
    upiDesc: "RTS Smart Print-ന് യാതൊരു കമ്മീഷനും ഇല്ല. കൗണ്ടറിൽ ക്യാഷ് ആയോ, QR സ്കാൻ വഴിയോ, സ്വന്തം പേയ്‌മെന്റ് ഗേറ്റ്‌വേ വഴിയോ പണം സ്വീകരിക്കാം.",
    safeTitle: "🪟 Microsoft Store-ൽ പ്രസിദ്ധീകരിച്ച Agent",
    safeDesc: "RTS Digital Seva പ്രസിദ്ധീകരിച്ച RTS Print Agent വിൻഡോസ് PC-കളിലും HP, Canon, Epson, Brother പ്രിന്ററുകളിലും സുരക്ഷിതമായി പ്രവർത്തിക്കുന്നു.",
    storageHeadline: "🛡️ Customer Privacy First. നിശ്ചിത സമയത്ത് സ്വയം ഡിലീറ്റ് ആകുന്ന ഫയലുകൾ.",
    storageSub: "ഫോട്ടോകോപ്പി, DTP, ഡിജിറ്റൽ സേവാ കേന്ദ്രങ്ങൾക്കായുള്ള സുരക്ഷിത ക്ലൗഡ് പ്രിന്റ് ക്യൂ സംവിധാനം.",
    storageP1Title: "☁️ ക്ലൗഡ് പ്രിന്റ് ക്യൂ",
    storageP1Desc: "അപ്‌ലോഡ് ചെയ്യുന്ന ഓരോ ഡോക്യുമെന്റും പ്രിന്റിംഗിനായി ക്ലൗഡിൽ പ്രോസസ്സ് ചെയ്യുകയും നിശ്ചിത സമയത്ത് നീക്കം ചെയ്യപ്പെടുകയും ചെയ്യുന്നു.",
    storageP2Title: "⏰ സമയം നിങ്ങളുടെ നിയന്ത്രണത്തിൽ",
    storageP2Desc: "ഉപഭോക്താവിന്റെ ഫയലുകൾ എത്ര നേരം സൂക്ഷിക്കണമെന്ന് കടയുടമയ്ക്ക് തിരഞ്ഞെടുക്കാം: 1 മണിക്കൂർ, 4 മണിക്കൂർ, 12 മണിക്കൂർ, അല്ലെങ്കിൽ 24 മണിക്കൂർ.",
    storageP3Title: "🧹 സ്വയം നീക്കം ചെയ്യപ്പെടുന്ന ഫയലുകൾ",
    storageP3Desc: "നിശ്ചയിച്ച സമയം കഴിഞ്ഞാൽ dashboard-ൽ നിന്നും database-ൽ നിന്നും ഫയലുകൾ നീക്കം ചെയ്യപ്പെടും.",
    videoBadge: "🎬 തത്സമയ വീഡിയോ ഡെമോ",
    videoTitle: "നിങ്ങളുടെ പ്രിന്റിംഗ് കട ഇനി SMART ആക്കാം! 🚀",
    videoSub: "QR കോഡ് സ്കാൻ ചെയ്ത് എളുപ്പത്തിൽ ഫയലുകൾ അപ്‌ലോഡ് ചെയ്ത് പ്രിന്റ് എടുക്കുന്ന രീതി.",
    plansTitle: "💰 ലളിതമായ സബ്‌സ്‌ക്രിപ്ഷൻ പ്ലാനുകൾ",
    plansSubtitle: "പ്രതിമാസ, വാർഷിക പ്ലാനുകളും സൗജന്യ ട്രയലും ഉൾപ്പെടുന്നു",
    trialBadge: "🎁 സൗജന്യ ട്രയൽ ലഭ്യമാണ്",
    pricingFootnote: "നിരക്കുകൾ ഇന്ത്യൻ രൂപയിലാണ് (₹) നൽകിയിരിക്കുന്നത്.",
    formTitle: "🏪 നിങ്ങളുടെ കടയിൽ RTS Smart Print തുടങ്ങാം",
    formSubtitle: "താഴെയുള്ള ഫോം പൂരിപ്പിക്കുക, ഞങ്ങളുടെ സപ്പോർട്ട് ടീം നിങ്ങളെ ബന്ധപ്പെടുന്നതാണ്.",
    businessNameLabel: "🏢 സ്ഥാപനത്തിന്റെ പേര് *",
    ownerNameLabel: "👤 ഉടമയുടെ പേര് *",
    whatsappLabel: "📱 വാട്സാപ്പ് നമ്പർ *",
    emailLabel: "📧 ഇമെയിൽ വിലാസം *",
    cityLabel: "📍 സ്ഥലം / താലൂക്ക് *",
    planLabel: "📦 പ്ലാൻ തിരഞ്ഞെടുക്കുക",
    printerLabel: "🖨️ പ്രിന്റർ മോഡൽ",
    btnSubmit: "⚡ ഷോപ്പ് രജിസ്റ്റർ ചെയ്യുക",
    btnSubmitting: "⏳ വിവരങ്ങൾ സമർപ്പിക്കുന്നു...",
    formPrivacyNote: "നിങ്ങളുടെ വിവരങ്ങൾ RTS Smart Print സംബന്ധിച്ച ആവശ്യങ്ങൾക്ക് ബന്ധപ്പെടാൻ മാത്രമാണ് ഉപയോഗിക്കുന്നത്.",
    successTitle: "🎉 രജിസ്ട്രേഷൻ വിജയകരമായി ലഭിച്ചു!",
    successDesc: "നന്ദി! RTS Digital Seva (RTS Reliable Technology Services) സപ്പോർട്ട് വിഭാഗം ഉടൻ തന്നെ നിങ്ങളെ ബന്ധപ്പെട്ട് ഇൻസ്റ്റാളേഷൻ വിവരങ്ങൾ നൽകുന്നതാണ്.",
    supportSectionTitle: "🎧 RTS Smart Print സപ്പോർട്ട്",
    contactSupportBtn: "📩 Contact RTS Support"
  }
};

export const BusinessLandingPage: React.FC<BusinessLandingPageProps> = ({ initialModal = null }) => {
  const [lang, setLang] = useState<'en' | 'ml'>('en');
  const t = TEXTS[lang];

  const [dbPlans, setDbPlans] = useState<PlatformPlan[]>([]);
  const [allPlansForForm, setAllPlansForForm] = useState<PlatformPlan[]>([]);
  const [superAdminAnnouncement, setSuperAdminAnnouncement] = useState<string>('');
  const [videoEmbedRaw, setVideoEmbedRaw] = useState<string>(DEFAULT_VIDEO_EMBED_INPUT);
  const [freeTrialEnabled, setFreeTrialEnabled] = useState<boolean>(true);
  const [provisionedShop, setProvisionedShop] = useState<ProvisionedShopResult | null>(null);
  
  // Super Admin controlled states for Reviews/Likes section
  const [showReviewsSection, setShowReviewsSection] = useState<boolean>(true);
  const [likesData, setLikesData] = useState({ likes: 150, dislikes: 2 });
  const [hasVoted, setHasVoted] = useState(false);
  
  const [reviewsList, setReviewsList] = useState<ReviewRow[]>([]);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewForm, setReviewForm] = useState({ name: '', rating: 5, comment: '' });

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeModal, setActiveModal] = useState<TrustModalType>(initialModal);

  // Live Chat & Per-Tab Independent Session Storage (So 2 tabs never overwrite each other)
  const [chatOpen, setChatOpen] = useState(false);
  const [chatTimeoutMinutes, setChatTimeoutMinutes] = useState<number>(10);
  const [chatSessionId, setChatSessionId] = useState<string | null>(
    () => sessionStorage.getItem('rts_live_chat_session_id')
  );
  const [chatStartedAt, setChatStartedAt] = useState<number | null>(() => {
    const saved = sessionStorage.getItem('rts_live_chat_started_at');
    return saved ? Number(saved) : null;
  });
  const [chatUser, setChatUser] = useState({
    name: sessionStorage.getItem('rts_live_chat_name') || '',
    phone: sessionStorage.getItem('rts_live_chat_phone') || '',
    email: sessionStorage.getItem('rts_live_chat_email') || ''
  });
  const [startingChat, setStartingChat] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [sendingChatMsg, setSendingChatMsg] = useState(false);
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
    message: ''
  });

  const playCustomerReplySound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, ctx.currentTime); // B5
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
    
    // Inject Custom Malayalam Web Font dynamically to ensure gorgeous Malayalam text alignment
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Manjari:wght@400;700&family=Noto+Sans+Malayalam:wght@400;700;900&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    const ldScript = document.createElement('script');
    ldScript.type = 'application/ld+json';
    ldScript.id = 'rts-aio-faq-jsonld';
    ldScript.text = JSON.stringify(AIO_AND_FAQ_JSON_LD);
    document.head.appendChild(ldScript);
    
    return () => {
      if (link.parentNode) link.parentNode.removeChild(link);
      if (ldScript.parentNode) ldScript.parentNode.removeChild(ldScript);
    };
  }, [lang]);

  // Direct English URL support for Microsoft Store reviewers (?lang=en&modal=privacy or ?lang=en#privacy)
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

  // Load Plans, Super Admin Announcement, Video Embed, Free Trial Flag, Likes & Approved Reviews
  const loadPlatformData = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_plans')
        .select('*')
        .order('original_price', { ascending: true });

      if (!error && data && data.length > 0) {
        setAllPlansForForm(data as PlatformPlan[]);
        const activeOnly = data.filter((p: any) => p.is_active !== false);
        setDbPlans(activeOnly as PlatformPlan[]);

        const msgFromPlan = data.find((p: any) => p.landing_message && p.landing_message.trim() !== '')?.landing_message;
        if (msgFromPlan) {
          setSuperAdminAnnouncement(msgFromPlan);
        } else {
          setSuperAdminAnnouncement('');
        }
      }

      const { data: announceData } = await supabase
        .from('site_announcements')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (announceData) {
        if (typeof announceData.message === 'string') {
          setSuperAdminAnnouncement(announceData.message);
        }
        if (typeof announceData.landing_video_embed === 'string' && announceData.landing_video_embed.trim() !== '') {
          setVideoEmbedRaw(announceData.landing_video_embed);
        }
        if (announceData.chat_timeout_minutes) {
          setChatTimeoutMinutes(Number(announceData.chat_timeout_minutes));
        }
        setShowReviewsSection(announceData.show_reviews_section ?? true);
        if (announceData.free_trial_enabled !== undefined) {
          setFreeTrialEnabled(Boolean(announceData.free_trial_enabled));
        }
      }

      // Load Like / Dislike Counts
      const { data: likesRes } = await supabase.from('site_likes').select('*').eq('id', 1).maybeSingle();
      if (likesRes) {
        setLikesData({ likes: likesRes.likes_count || 150, dislikes: likesRes.dislikes_count || 2 });
      }

      // Load Approved Reviews only
      const { data: reviewsRes } = await supabase
        .from('site_reviews')
        .select('*')
        .eq('is_approved', true)
        .order('created_at', { ascending: false })
        .limit(10);
        
      if (reviewsRes) {
        setReviewsList(reviewsRes as ReviewRow[]);
      }

    } catch (err) {
      console.error('Failed to load platform data:', err);
    }
  };

  useEffect(() => {
    loadPlatformData();

    const channel = supabase
      .channel('realtime-landing-pricing-reviews')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_plans' }, () => {
        loadPlatformData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_announcements' }, () => {
        loadPlatformData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_likes' }, () => {
        loadPlatformData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_reviews' }, () => {
        loadPlatformData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Automatic Session Expiration Watcher (Resets to fresh chat box after 5, 10, 15, or 20 minutes)
  useEffect(() => {
    if (!chatSessionId || !chatStartedAt) return;

    const timeoutMs = (chatTimeoutMinutes || 10) * 60 * 1000;

    const checkExpiry = () => {
      const elapsed = Date.now() - chatStartedAt;
      if (elapsed >= timeoutMs) {
        resetCustomerChatToFresh();
      }
    };

    checkExpiry();
    const interval = setInterval(checkExpiry, 5000);
    return () => clearInterval(interval);
  }, [chatSessionId, chatStartedAt, chatTimeoutMinutes]);

  // Sync Live Chat Session with Super Admin Replies (Realtime + 3s Auto-Poll Fallback so no reply is ever missed)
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
          if (newest?.sender === 'admin') {
            playCustomerReplySound();
          }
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
        () => {
          fetchExistingChat();
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'support_chats', filter: `id=eq.${chatSessionId}` },
        () => {
          resetCustomerChatToFresh();
        }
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

  const planWithCustomForm = allPlansForForm.find(
    (p) => p.form_monthly_price || p.form_yearly_price || p.form_trial_days
  ) || allPlansForForm[0] || dbPlans[0];

  const customMonthly = planWithCustomForm?.form_monthly_price || String(dbPlans[0]?.offer_price || '299');
  const customYearly = planWithCustomForm?.form_yearly_price || String(dbPlans[1]?.offer_price || '1499');
  const customTrialDays = planWithCustomForm?.form_trial_days || String(planWithCustomForm?.trial_days || '7');
  const videoEmbed = parseEmbedConfig(videoEmbedRaw);

  const CHAT_FAQ_OPTIONS = [
    {
      id: 'what_is',
      label: '🖨️ What RTS Smart Print does',
      answerEn: 'RTS Smart Print & RTS Print Agent, published by RTS Digital Seva (RTS Reliable Technology Services, Kerala, India) and available on the Microsoft Store, provide a trusted zero-touch automated printing kiosk system for shops. Customers scan your shop QR code, upload documents, and pay via UPI with 0% commission.',
      answerMl: 'RTS Digital Seva (RTS Reliable Technology Services, Kerala, India) പുറത്തിറക്കുന്നതും Microsoft Store-ൽ ലഭ്യമായതുമായ വിശ്വസനീയ ക്ലൗഡ് പ്രിന്റിംഗ് കിയോസ്ക് സിസ്റ്റമാണ് RTS Smart Print. ഉപഭോക്താക്കൾക്ക് QR സ്കാൻ ചെയ്ത് ഫയലുകൾ അപ്‌ലോഡ് ചെയ്ത് 0% കമ്മീഷനിൽ നേരിട്ട് UPI വഴി പണമടച്ച് പ്രിന്റ് എടുക്കാം.'
    },
    {
      id: 'pricing',
      label: '🔥 Current Plan Offers',
      answerEn: `Our plans start at ₹${dbPlans[0]?.offer_price || customMonthly}/${dbPlans[0]?.billing_period || 'month'} and include a ${customTrialDays}-Day Free Trial. There is 0% platform commission on your customer payments.`,
      answerMl: `പ്ലാനുകൾ ₹${dbPlans[0]?.offer_price || customMonthly} മുതൽ ആരംഭിക്കുന്നു (${customTrialDays} ദിവസത്തെ സൗജന്യ ട്രയൽ ലഭ്യമാണ്). കസ്റ്റമർ പേയ്‌മെന്റുകൾക്ക് 0% കമ്മീഷനാണ്.`
    },
    {
      id: 'file_deletion',
      label: '⏱️ File Auto-Delete (1/4/12/24h)',
      answerEn: 'Customer privacy first: Uploaded files are automatically removed from the dashboard and database based on the schedule set by the shop (1 hour, 4 hours, 12 hours, or 24 hours).',
      answerMl: 'Customer privacy first: കടയുടമ തിരഞ്ഞെടുക്കുന്ന സമയക്രമം അനുസരിച്ച് (1 മണിക്കൂർ, 4 മണിക്കൂർ, 12 മണിക്കൂർ, അല്ലെങ്കിൽ 24 മണിക്കൂർ) ഫയലുകൾ dashboard-ൽ നിന്നും database-ൽ നിന്നും തനിയെ നീക്കം ചെയ്യപ്പെടും.'
    },
    {
      id: 'start_trial',
      label: '🚀 Start Free Trial',
      answerEn: 'Click "Activate Free Trial" on this page and fill in your Shop Name, WhatsApp number, Email, and Printer Model to register your station.',
      answerMl: 'ഈ പേജിലെ "സൗജന്യ ട്രയൽ ആരംഭിക്കൂ" എന്ന ബട്ടൺ ക്ലിക്ക് ചെയ്ത് നിങ്ങളുടെ കടയുടെ പേര്, ഫോൺ നമ്പർ, ഇമെയിൽ എന്നിവ പൂരിപ്പിച്ച് സൈൻ അപ്പ് ചെയ്യാം.'
    }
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
    const qrToken = createStandeeToken();

    const { data: createdShop, error: shopErr } = await supabase
      .from('shops')
      .insert([{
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
        download_requested: false
      }])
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
          plan_scan_pdf_allowed: true
        })
        .eq('id', createdShop.id);
    } catch {
      // Safe fallback if optional columns not migrated yet
    }

    await supabase.from('shop_connector_keys').insert([{
      shop_id: createdShop.id,
      pairing_code: pairingCode,
      is_active: true
    }]);

    await supabase.from('pricing_rules').insert([
      { shop_id: createdShop.id, paper_size: 'A4', is_color: false, is_double_sided: false, price_per_page: 2.0 },
      { shop_id: createdShop.id, paper_size: 'A4', is_color: false, is_double_sided: true, price_per_page: 3.5 },
      { shop_id: createdShop.id, paper_size: 'A4', is_color: true, is_double_sided: false, price_per_page: 10.0 },
      { shop_id: createdShop.id, paper_size: 'A4', is_color: true, is_double_sided: true, price_per_page: 18.0 },
      { shop_id: createdShop.id, paper_size: 'Letter', is_color: false, is_double_sided: false, price_per_page: 2.0 },
      { shop_id: createdShop.id, paper_size: 'Legal', is_color: false, is_double_sided: false, price_per_page: 3.0 }
    ]);

    await supabase.from('shop_inquiries').insert([{
      business_name: formData.businessName.trim(),
      owner_name: formData.ownerName.trim(),
      phone: formData.phone.trim(),
      email: formData.email.trim(),
      city: formData.city.trim(),
      selected_plan: formData.selectedPlan,
      printer_model: formData.printerModel.trim(),
      message: `${formData.message || ''} [PAID: ${paymentRef} — ₹${planInfo.amount}]`.trim(),
      status: 'approved'
    }]);

    const adminUrl = `${SITE_BASE_URL}/shop/${slug}/admin`;
    const kioskUrl = `${SITE_BASE_URL}/shop/${slug}`;
    const aboutUs =
      'RTS Smart Print & RTS Print Agent (published by RTS Digital Seva / RTS Reliable Technology Services) provide a QR & self-service document printing platform for print shops and digital seva centers.';
    const howToUse = [
      `1. Open your Shop Admin Link (${adminUrl}) using User ID "${adminUsername}" and 6-Digit PIN "${adminPin}".`,
      '2. Install RTS Print Agent from the Microsoft Store (or use your Shop Admin setup link), then enter your 6-digit Pairing Code.',
      `3. Enter your 6-digit Pairing Code (${pairingCode}) when setting up your counter agent, and share your Customer Kiosk Link (${kioskUrl}) with customers.`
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
        howToUse
      })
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
      days: planInfo.days
    });
    setSubmitted(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setProvisionedShop(null);

    try {
      // CASE 1: Free Trial is ON -> Register free without payment gateway, go to manual approval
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
          }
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
            printerModel: formData.printerModel
          })
        });

        setSubmitted(true);
        return;
      }

      // CASE 2: Free Trial is OFF -> Launch central payment gateway, verify payment, auto-approve & email
      const planInfo = getSelectedPlanAmountAndDays();
      const { data: orderData, error: orderErr } = await supabase.functions.invoke(
        'shop-gateway-checkout',
        {
          body: {
            action: 'create_subscription_order',
            amount: planInfo.amount,
            planSlug: formData.selectedPlan,
            businessName: formData.businessName.trim(),
            customerName: formData.ownerName.trim(),
            customerPhone: formData.phone.trim(),
            customerEmail: formData.email.trim()
          }
        }
      );

      if (orderErr || !orderData?.provider) {
        throw new Error(
          orderData?.error ||
            orderErr?.message ||
            'Subscription payment gateway is not configured yet. Please contact RTS Support.'
        );
      }

      if (orderData.provider === 'cashfree' && orderData.paymentSessionId) {
        const cfLoaded = await loadCashfreeScript();
        if (!cfLoaded || !(window as any).Cashfree) {
          throw new Error('Failed to load Cashfree SDK.');
        }

        const cf = (window as any).Cashfree({
          mode: orderData.mode === 'production' ? 'production' : 'sandbox'
        });

        const cfResult = await cf.checkout({
          paymentSessionId: orderData.paymentSessionId,
          redirectTarget: '_modal'
        });

        if (cfResult?.error) {
          throw new Error(cfResult.error.message || 'Payment was cancelled.');
        }

        let isPaid = false;
        let lastStatus = 'PENDING';
        for (let attempt = 0; attempt < 12; attempt++) {
          const { data: verifyRes } = await supabase.functions.invoke(
            'shop-gateway-checkout',
            {
              body: {
                action: 'verify_subscription_order',
                provider: 'cashfree',
                orderId: orderData.orderId
              }
            }
          );
          if (verifyRes?.paid) {
            isPaid = true;
            lastStatus = 'PAID';
            break;
          }
          lastStatus = verifyRes?.orderStatus || 'PENDING';
          if (lastStatus === 'FAILED' || lastStatus === 'CANCELLED' || lastStatus === 'EXPIRED') {
            break;
          }
          await new Promise((r) => setTimeout(r, 2000));
        }

        if (!isPaid) {
          throw new Error(`Payment status is ${lastStatus}. Shop was not activated.`);
        }

        await finalizePaidShopProvisioning(`CF_${orderData.orderId}`);
        return;
      }

      if (orderData.provider === 'razorpay' && orderData.razorpayOrderId) {
        const rzpLoaded = await loadRazorpayScript();
        if (!rzpLoaded || !(window as any).Razorpay) {
          throw new Error('Failed to load Razorpay SDK.');
        }

        await new Promise<void>((resolve, reject) => {
          const options = {
            key: orderData.keyId,
            amount: orderData.amountPaise,
            currency: 'INR',
            order_id: orderData.razorpayOrderId,
            name: 'RTS Smart Print',
            description: `${formData.businessName} — ${planInfo.planLabel}`,
            prefill: {
              name: formData.ownerName,
              email: formData.email,
              contact: formData.phone
            },
            theme: { color: '#059669' },
            handler: async function (response: any) {
              try {
                const { data: verifyRes } = await supabase.functions.invoke(
                  'shop-gateway-checkout',
                  {
                    body: {
                      action: 'verify_subscription_order',
                      provider: 'razorpay',
                      razorpayOrderId: response.razorpay_order_id,
                      razorpayPaymentId: response.razorpay_payment_id,
                      razorpaySignature: response.razorpay_signature
                    }
                  }
                );
                if (!verifyRes?.paid) {
                  reject(new Error('Razorpay payment verification failed.'));
                  return;
                }
                await finalizePaidShopProvisioning(`RZP_${response.razorpay_payment_id}`);
                resolve();
              } catch (e: any) {
                reject(e);
              }
            },
            modal: {
              ondismiss: function () {
                reject(new Error('Payment was cancelled before completion.'));
              }
            }
          };

          const rzp = new (window as any).Razorpay(options);
          rzp.open();
        });
        return;
      }

      throw new Error('Unsupported subscription payment gateway response.');
    } catch (err: any) {
      console.error('Submission error:', err);
      alert(err?.message || 'Error processing registration. Please contact RTS Support at info@rtsdigitalseva.online.');
    } finally {
      setLoading(false);
    }
  };

  const scrollToForm = () => {
    document.getElementById('inquiry-form-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToPricing = () => {
    document.getElementById('pricing-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToSupport = () => {
    document.getElementById('rts-support-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectChatTopic = async (option: typeof CHAT_FAQ_OPTIONS[0]) => {
    const uMsg: ChatMessage = { id: `u-${Date.now()}`, sender: 'user', text: option.label };
    const bMsg: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      sender: 'bot',
      text: lang === 'en' ? option.answerEn : option.answerMl
    };
    const updated = [...chatMessages, uMsg, bMsg];
    setChatMessages(updated);
    lastMsgCountRef.current = updated.length;

    if (chatSessionId) {
      await supabase
        .from('support_chats')
        .update({ messages: updated, updated_at: new Date().toISOString() })
        .eq('id', chatSessionId);
    }
  };

  const handleStartLiveChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatUser.name.trim() || !chatUser.phone.trim() || !chatUser.email.trim()) return;

    setStartingChat(true);
    try {
      const startTimestamp = Date.now();
      const initialMsgs: ChatMessage[] = [
        ...chatMessages,
        {
          id: `sys-${startTimestamp}`,
          sender: 'bot',
          text: lang === 'en'
            ? `✅ Hi ${chatUser.name}! You are now connected to RTS Admin. Type your question below and our Admin will reply here directly.`
            : `✅ നമസ്കാരം ${chatUser.name}! നിങ്ങൾ ഇപ്പോൾ അഡ്മിനുമായി കണക്റ്റ് ചെയ്തിരിക്കുന്നു. നിങ്ങളുടെ ചോദ്യം താഴെ ടൈപ്പ് ചെയ്യുക, അഡ്മിൻ ഇവിടെ നേരിട്ട് മറുപടി നൽകും.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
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
            unread_admin: true
          }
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
          message: 'New customer just connected to Live Support Chat! Open Super Admin Panel to chat live.'
        })
      });
    } catch (err: any) {
      alert('Failed to connect live chat: ' + (err.message || 'Please check connection'));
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
      const { data: currentRow } = await supabase
        .from('support_chats')
        .select('messages')
        .eq('id', chatSessionId)
        .maybeSingle();

      const baseMessages = Array.isArray(currentRow?.messages) ? currentRow.messages : chatMessages;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      const updatedMessages = [...baseMessages, userMsg];
      setChatMessages(updatedMessages);
      lastMsgCountRef.current = updatedMessages.length;

      await supabase
        .from('support_chats')
        .update({
          messages: updatedMessages,
          unread_admin: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', chatSessionId);
    } catch (err) {
      console.error('Failed to send live chat message:', err);
    } finally {
      setSendingChatMsg(false);
    }
  };

  const handleVote = async (type: 'like' | 'dislike') => {
    if (hasVoted) return;
    setHasVoted(true);
    
    const newLikes = type === 'like' ? likesData.likes + 1 : likesData.likes;
    const newDislikes = type === 'dislike' ? likesData.dislikes + 1 : likesData.dislikes;
    
    setLikesData({ likes: newLikes, dislikes: newDislikes });

    try {
      await supabase
        .from('site_likes')
        .update({ likes_count: newLikes, dislikes_count: newDislikes })
        .eq('id', 1);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewForm.name.trim() || !reviewForm.comment.trim()) return;
    
    setSubmittingReview(true);
    try {
      await supabase.from('site_reviews').insert([{
        author_name: reviewForm.name,
        rating: reviewForm.rating,
        comment_text: reviewForm.comment,
        is_approved: false // Must be approved by super admin
      }]);
      alert(lang === 'en' ? 'Thank you! Your review has been submitted for approval.' : 'നന്ദി! നിങ്ങളുടെ അഭിപ്രായം അഡ്മിൻ പരിശോധിച്ച ശേഷം പ്രസിദ്ധീകരിക്കും.');
      setReviewForm({ name: '', rating: 5, comment: '' });
    } catch (err) {
      alert('Error submitting review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const selectedPlanPricingPreview = getSelectedPlanAmountAndDays();

  return (
    <div className={`min-h-screen bg-slate-950 text-slate-100 selection:bg-emerald-500 selection:text-slate-950 overflow-x-hidden ${lang === 'ml' ? 'font-malayalam' : 'font-sans'}`}>
      {/* Inline styles specifically for forcing beautiful Malayalam typography & alignment */}
      <style>{`
        .font-malayalam {
          font-family: 'Manjari', 'Noto Sans Malayalam', sans-serif !important;
          line-height: 1.7 !important;
          letter-spacing: 0.2px;
        }
        h2.font-malayalam, h3.font-malayalam {
          line-height: 1.4 !important;
          letter-spacing: -0.5px;
        }
      `}</style>

      {/* Header */}
      <header className="bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950/70 backdrop-blur-md border-b border-emerald-500/20 py-3 px-3 sm:px-6 flex justify-between items-center sticky top-0 z-40 shadow-xl">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-emerald-400 via-teal-400 to-cyan-400 rounded-xl flex items-center justify-center text-slate-950 font-black text-base sm:text-lg shadow-lg shadow-emerald-500/30 shrink-0">
            ⚡
          </div>
          <div>
            <h1 className="font-extrabold text-white text-sm sm:text-base leading-tight flex items-center gap-1.5 flex-wrap">
              <span>RTS Smart Print</span>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 font-sans">
                0% COMM
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 font-sans">
                🪟 Microsoft Store Live
              </span>
            </h1>
            <p className="text-[9px] sm:text-[10px] text-emerald-400 font-mono font-bold uppercase tracking-wider">
              RTS Digital Seva • RTS Reliable Technology Services
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'ml' : 'en')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-cyan-500/30 bg-cyan-950/40 hover:bg-cyan-900/50 text-[11px] sm:text-xs font-bold text-cyan-200 transition shadow"
          >
            <Languages className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="font-sans">{lang === 'en' ? 'മലയാളം' : 'English'}</span>
          </button>
          
          <button
            type="button"
            onClick={scrollToForm}
            className="text-[11px] sm:text-xs font-black px-3 sm:px-4 py-1.5 sm:py-2 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 rounded-xl shadow-lg shadow-emerald-500/25 transition flex items-center gap-1"
          >
            <span>{freeTrialEnabled ? t.applyNowBtn : (lang === 'en' ? '💳 Buy Subscription' : '💳 പ്ലാൻ എടുക്കുക')}</span>
            <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
          </button>
        </div>
      </header>

      {/* SUPER ADMIN DYNAMIC OFFERS & UPDATES MESSAGE BOX */}
      {superAdminAnnouncement && (
        <div className="max-w-4xl mx-auto px-3 sm:px-4 pt-4">
          <div className="bg-gradient-to-r from-amber-950/90 via-emerald-950/90 to-teal-950/90 border-2 border-amber-400/60 rounded-2xl p-3.5 sm:p-4 shadow-xl shadow-amber-950/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4 animate-bounce" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 block font-sans">
                  {lang === 'en' ? '🔥 Special Offer & Update' : '🔥 പ്രത്യേക അറിയിപ്പും ഓഫറുകളും'}
                </span>
                <p className={`text-xs sm:text-sm font-bold text-white mt-0.5 ${lang === 'ml' ? 'font-malayalam' : ''}`}>
                  {superAdminAnnouncement}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={scrollToForm}
              className="hidden sm:inline-flex items-center gap-1 px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] rounded-xl transition shadow shrink-0 font-sans"
            >
              <span>Claim Now</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-10 pb-10 sm:pt-16 sm:pb-14 px-3 sm:px-4">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-900/45 via-indigo-950/25 to-slate-950 -z-10" />
        
        <div className="max-w-4xl mx-auto text-center space-y-5">
          <div className="inline-flex flex-col items-center gap-2 max-w-xl mx-auto">
            <span className={`px-3.5 py-1.5 bg-gradient-to-r from-emerald-500/20 via-teal-500/20 to-sky-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] sm:text-[11px] font-black rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow ${lang === 'ml' ? 'font-malayalam' : ''}`}>
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              {t.heroBadge}
            </span>
            <p className={`text-[11px] sm:text-xs font-medium text-slate-300 leading-relaxed px-2 ${lang === 'ml' ? 'font-malayalam' : ''}`}>
              {t.heroTrustLine}{' '}
              <a
                href="/?lang=en&modal=privacy#privacy"
                onClick={(e) => {
                  e.preventDefault();
                  setLang('en');
                  setActiveModal('privacy');
                }}
                className="text-cyan-400 hover:text-cyan-300 hover:underline font-bold"
              >
                {t.privacyLinkText}
              </a>
            </p>
          </div>

          {/* Malayalam Heading with proper line-height class applied */}
          <h2 className={`text-2xl sm:text-5xl md:text-6xl font-black bg-gradient-to-r from-white via-emerald-100 to-cyan-200 bg-clip-text text-transparent tracking-tight px-2 ${lang === 'ml' ? 'font-malayalam' : 'leading-[1.2]'}`}>
            {t.heroTitle}
          </h2>

          {/* GEO Self-Contained Entity Definition */}
          <div className="max-w-2xl mx-auto bg-emerald-950/40 border border-emerald-500/25 rounded-2xl px-4 py-2.5 text-xs sm:text-sm text-emerald-100 font-medium">
            {t.geoSummary}
          </div>

          <p className={`text-slate-300 text-xs sm:text-base max-w-2xl mx-auto px-2 ${lang === 'ml' ? 'font-malayalam' : 'leading-relaxed'}`}>
            {t.heroDesc}
          </p>

          {/* Genuine Trust & Credibility Strip */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold font-sans pt-1">
            <span className="px-3 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/35 text-emerald-300 shadow">
              🏆 Payyanur &amp; Kannur Counter Ready
            </span>
            <span className="px-3 py-1.5 rounded-full bg-sky-950/80 border border-sky-400/35 text-sky-300 shadow">
              🪟 RTS Print Agent Live on Microsoft Store
            </span>
            <span className="px-3 py-1.5 rounded-full bg-amber-950/80 border border-amber-400/35 text-amber-300 shadow">
              ✅ Published by RTS Digital Seva
            </span>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={scrollToForm}
              className="px-6 py-3.5 bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black text-xs sm:text-sm rounded-2xl shadow-xl shadow-emerald-600/30 transition inline-flex items-center gap-2"
            >
              <span>{freeTrialEnabled ? t.applyNowBtn : (lang === 'en' ? '💳 Buy Subscription' : '💳 പ്ലാൻ എടുക്കുക')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={scrollToPricing}
              className="px-5 py-3.5 bg-gradient-to-r from-indigo-950/90 to-slate-900 hover:from-indigo-900/90 hover:to-slate-800 text-indigo-200 font-bold text-xs sm:text-sm rounded-2xl border border-indigo-500/30 shadow-lg transition"
            >
              {t.viewPlansBtn}
            </button>
            <a
              href={MICROSOFT_STORE_URL}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-3.5 bg-slate-900 hover:bg-slate-800 text-sky-300 font-bold text-xs sm:text-sm rounded-2xl border border-sky-500/35 shadow-lg transition inline-flex items-center gap-1.5"
            >
              <span>🪟 Microsoft Store Agent</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="pt-6 grid grid-cols-3 gap-2 sm:gap-4 max-w-xl mx-auto border-t border-slate-800/80">
            <div className="bg-emerald-950/30 border border-emerald-500/20 rounded-2xl py-2.5 px-2">
              <p className="text-lg sm:text-2xl font-black text-emerald-400 font-mono">0% 🎉</p>
              <p className="text-[10px] sm:text-xs text-slate-300 font-medium font-sans">Commission</p>
            </div>
            <div className="bg-cyan-950/30 border border-cyan-500/20 rounded-2xl py-2.5 px-2">
              <p className="text-lg sm:text-2xl font-black text-cyan-300 font-mono">100% ⚡</p>
              <p className="text-[10px] sm:text-xs text-slate-300 font-medium font-sans">Direct Settlement</p>
            </div>
            <div className="bg-amber-950/30 border border-amber-500/20 rounded-2xl py-2.5 px-2">
              <p className="text-lg sm:text-2xl font-black text-amber-300 font-mono">1h–24h 🧹</p>
              <p className="text-[10px] sm:text-xs text-slate-300 font-medium font-sans">Auto-Deletion</p>
            </div>
          </div>
        </div>
      </section>

      {/* Highlights */}
      <section className="max-w-5xl mx-auto px-3 sm:px-4 py-6 grid md:grid-cols-3 gap-4 sm:gap-6">
        <div className={`bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/50 border border-emerald-500/30 p-5 sm:p-6 rounded-3xl space-y-2.5 shadow-lg hover:border-emerald-400/60 transition ${lang === 'ml' ? 'font-malayalam' : ''}`}>
          <div className="w-11 h-11 bg-emerald-500/15 text-emerald-400 rounded-xl flex items-center justify-center border border-emerald-400/30">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base">{t.privacyTitle}</h3>
          <p className="text-xs text-slate-300">{t.privacyDesc}</p>
          <a
            href="/?lang=en&modal=privacy#privacy"
            onClick={(e) => {
              e.preventDefault();
              setLang('en');
              setActiveModal('privacy');
            }}
            className="text-[11px] font-bold text-emerald-400 hover:underline inline-block pt-1"
          >
            {t.privacyLinkText}
          </a>
        </div>

        <div className={`bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/50 border border-cyan-500/30 p-5 sm:p-6 rounded-3xl space-y-2.5 shadow-lg hover:border-cyan-400/60 transition ${lang === 'ml' ? 'font-malayalam' : ''}`}>
          <div className="w-11 h-11 bg-cyan-500/15 text-cyan-300 rounded-xl flex items-center justify-center border border-cyan-400/30">
            <Zap className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base">{t.upiTitle}</h3>
          <p className="text-xs text-slate-300">{t.upiDesc}</p>
        </div>

        <div className={`bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/50 border border-indigo-500/30 p-5 sm:p-6 rounded-3xl space-y-2.5 shadow-lg hover:border-indigo-400/60 transition ${lang === 'ml' ? 'font-malayalam' : ''}`}>
          <div className="w-11 h-11 bg-indigo-500/15 text-indigo-300 rounded-xl flex items-center justify-center border border-indigo-400/30">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base">{t.safeTitle}</h3>
          <p className="text-xs text-slate-300">{t.safeDesc}</p>
        </div>
      </section>

      {/* RTS Print Agent (Windows Desktop App) & Microsoft Store Section */}
      <section id="windows-agent-section" className="max-w-5xl mx-auto px-3 sm:px-4 py-6">
        <div className={`bg-gradient-to-br from-slate-900 via-blue-950/35 to-indigo-950/50 border-2 border-blue-500/35 p-6 sm:p-8 rounded-3xl shadow-2xl space-y-5 ${lang === 'ml' ? 'font-malayalam' : ''}`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 inline-block font-sans">
                🪟 Published on Microsoft Store • RTS Print Agent
              </span>
              <h3 className="text-lg sm:text-2xl font-black text-white">
                🖨️ RTS Print Agent for Windows PCs
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                Published by <strong>RTS Digital Seva</strong> on the Microsoft Store—connecting your shop counter directly to local USB &amp; Wi-Fi printers (HP, Canon, Epson, Brother) with zero manual file hunting.
              </p>
            </div>

            {IS_STORE_CERTIFIED ? (
              <a
                href={MICROSOFT_STORE_URL}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-3 rounded-2xl bg-slate-950 hover:bg-slate-900 text-white border border-sky-400/40 shadow-lg flex items-center gap-3 shrink-0 font-sans transition"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 21 21" fill="none">
                  <rect x="1" y="1" width="9" height="9" fill="#F25022" />
                  <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
                  <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
                  <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
                </svg>
                <div className="text-left leading-tight">
                  <span className="text-[9px] uppercase tracking-wider text-sky-300 block font-semibold">
                    Verified Listing • Get it from
                  </span>
                  <span className="text-sm font-black text-white">Microsoft Store</span>
                </div>
              </a>
            ) : (
              <span className="px-3.5 py-2 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-200 text-xs font-extrabold shrink-0 font-sans">
                🪟 Microsoft Store Submission Ready
              </span>
            )}
          </div>

          <div className="grid md:grid-cols-3 gap-4 text-xs">
            <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 space-y-1">
              <span className="font-black text-emerald-400 block font-sans">Step 1 • Activate &amp; Access</span>
              <p className="text-slate-300 leading-relaxed">
                Register your shop on <strong>rtsprint.online</strong> to receive your Shop Admin dashboard, credentials, and setup instructions.
              </p>
            </div>
            <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 space-y-1">
              <span className="font-black text-cyan-300 block font-sans">Step 2 • Pair Your Counter</span>
              <p className="text-slate-300 leading-relaxed">
                Open <strong>RTS Print Agent</strong> on Windows and enter your shop&apos;s 6-digit Pairing Code from Counter Configuration.
              </p>
            </div>
            <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 space-y-1">
              <span className="font-black text-amber-300 block font-sans">Step 3 • Print Automatically</span>
              <p className="text-slate-300 leading-relaxed">
                Choose your local printer (HP, Canon, Epson, or Brother) and run in <strong>Auto-Pilot</strong> or <strong>Manual Mode</strong>.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Privacy & File-Deletion Section */}
      <section className="max-w-5xl mx-auto px-3 sm:px-4 py-6">
        <div className={`bg-gradient-to-br from-slate-900 via-indigo-950/30 to-emerald-950/50 border border-emerald-500/35 p-6 sm:p-10 rounded-3xl shadow-2xl space-y-6 ${lang === 'ml' ? 'font-malayalam' : ''}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-5">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 inline-block mb-2 font-sans">
                🛡️ Customer Privacy First
              </span>
              <h3 className="text-lg sm:text-2xl font-black text-white">{t.storageHeadline}</h3>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">{t.storageSub}</p>
            </div>
            <div className="w-12 h-12 bg-emerald-500/15 text-emerald-400 rounded-2xl flex items-center justify-center shrink-0 border border-emerald-500/30">
              <ServerOff className="w-6 h-6" />
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4 sm:gap-5">
            <div className="bg-slate-950/85 p-5 rounded-2xl border border-emerald-500/20 space-y-2 shadow">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                <HardDrive className="w-4 h-4 shrink-0" />
                <h4>{t.storageP1Title}</h4>
              </div>
              <p className="text-xs text-slate-300">{t.storageP1Desc}</p>
            </div>

            <div className="bg-slate-950/85 p-5 rounded-2xl border border-cyan-500/20 space-y-2 shadow">
              <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
                <Sliders className="w-4 h-4 shrink-0" />
                <h4>{t.storageP2Title}</h4>
              </div>
              <p className="text-xs text-slate-300">{t.storageP2Desc}</p>
              <div className="flex gap-1.5 pt-1">
                {['1h', '4h', '12h', '24h'].map((time) => (
                  <span key={time} className="text-[10px] font-mono font-bold bg-cyan-950/60 border border-cyan-500/30 px-2 py-0.5 rounded text-cyan-200">
                    {time}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-slate-950/85 p-5 rounded-2xl border border-amber-500/20 space-y-2 shadow">
              <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
                <Trash2 className="w-4 h-4 shrink-0" />
                <h4>{t.storageP3Title}</h4>
              </div>
              <p className="text-xs text-slate-300">{t.storageP3Desc}</p>
              <a
                href="/?lang=en&modal=privacy#privacy"
                onClick={(e) => {
                  e.preventDefault();
                  setLang('en');
                  setActiveModal('privacy');
                }}
                className="text-[11px] font-bold text-emerald-400 hover:underline inline-block pt-1 font-sans"
              >
                {t.privacyLinkText}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Video Demo + 5-Step Process */}
      <section className="max-w-5xl mx-auto px-3 sm:px-4 py-6 space-y-6">
        <div className={`bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/40 border border-indigo-500/30 p-6 sm:p-8 rounded-3xl shadow-xl ${lang === 'ml' ? 'font-malayalam' : ''}`}>
          <div className="grid md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-4 text-center md:text-left">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-3.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-sans">
                <PlayCircle className="w-3.5 h-3.5" />
                {t.videoBadge}
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-white">
                {t.videoTitle}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                {t.videoSub}
              </p>
              <div className="pt-2 flex flex-wrap justify-center md:justify-start gap-2.5 text-xs text-slate-200 font-sans">
                <span className="bg-emerald-950/60 border border-emerald-500/30 px-3 py-1.5 rounded-xl flex items-center gap-1.5 font-semibold">
                  <QrCode className="w-3.5 h-3.5 text-emerald-400" /> 🪧 Print Standee
                </span>
                <span className="bg-cyan-950/60 border border-cyan-500/30 px-3 py-1.5 rounded-xl flex items-center gap-1.5 font-semibold">
                  <CreditCard className="w-3.5 h-3.5 text-cyan-300" /> 💳 Easy Counter / Gateway
                </span>
                <span className="bg-amber-950/60 border border-amber-500/30 px-3 py-1.5 rounded-xl flex items-center gap-1.5 font-semibold">
                  <Printer className="w-3.5 h-3.5 text-amber-300" /> 🤖 Auto-Pilot Mode
                </span>
              </div>
            </div>

            <div className="md:col-span-5 flex justify-center">
              <div className="w-full max-w-[337px] aspect-[337/599] rounded-3xl overflow-hidden border-2 border-emerald-400/50 shadow-2xl shadow-emerald-950/50 bg-slate-950">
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
                ></iframe>
              </div>
            </div>
          </div>
        </div>

        {/* 1. 5-Step Process */}
        <div className={`bg-slate-900/95 border border-slate-800 p-5 sm:p-8 rounded-3xl space-y-6 shadow-xl ${lang === 'ml' ? 'font-malayalam' : ''}`}>
          <div className="border-b border-slate-800 pb-4">
            <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider font-sans">✨ Step-By-Step Workflow</span>
            <h3 className="text-lg sm:text-2xl font-black text-white flex items-center gap-2 mt-0.5">
              <Cpu className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400 shrink-0" />
              <span>{lang === 'en' ? "1. How RTS Smart Print Works at Your Shop" : "1. RTS Smart Print എങ്ങനെ പ്രവർത്തിക്കുന്നു?"}</span>
            </h3>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-gradient-to-b from-slate-950 to-emerald-950/20 p-4 sm:p-5 rounded-2xl border border-emerald-500/25 hover:border-emerald-400/50 transition">
              <div className="w-full h-32 bg-slate-900 rounded-xl mb-3 overflow-hidden border border-slate-800 flex items-center justify-center p-2">
                <img src="/step1_scan_qr_code.png" alt="Step 1" className="max-h-full max-w-full object-contain rounded-lg" />
              </div>
              <span className="text-xs font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-md inline-block font-sans">
                {lang === 'en' ? "🪧 Step 1 • Print Standee" : "🪧 ഘട്ടം 1 • Print Standee"}
              </span>
              <h4 className="font-extrabold text-base text-white mt-2">
                {lang === 'en' ? "Customer Scans Counter QR" : "QR Code സ്കാൻ ചെയ്യുക"}
              </h4>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {lang === 'en' 
                  ? "Customer scans your Print Standee QR code using their phone camera to open your shop's upload page."
                  : "കടയിൽ സ്ഥാപിക്കുന്ന Print Standee-ലെ QR Code ഉപഭോക്താവ് ഫോൺ ക്യാമറ ഉപയോഗിച്ച് സ്കാൻ ചെയ്യുന്നു."}
              </p>
            </div>

            <div className="bg-gradient-to-b from-slate-950 to-cyan-950/20 p-4 sm:p-5 rounded-2xl border border-cyan-500/25 hover:border-cyan-400/50 transition">
              <div className="w-full h-32 bg-slate-900 rounded-xl mb-3 overflow-hidden border border-slate-800 flex items-center justify-center p-2">
                <img src="/step2_upload_file.png" alt="Step 2" className="max-h-full max-w-full object-contain rounded-lg" />
              </div>
              <span className="text-xs font-black uppercase bg-cyan-500/20 text-cyan-200 border border-cyan-500/30 px-2.5 py-0.5 rounded-md inline-block font-sans">
                {lang === 'en' ? "📤 Step 2 • Upload" : "📤 ഘട്ടം 2 • ഫയൽ അപ്‌ലോഡ്"}
              </span>
              <h4 className="font-extrabold text-base text-white mt-2">
                {lang === 'en' ? "Upload & Select Options" : "ഫയൽ അപ്‌ലോഡ് ചെയ്യുക"}
              </h4>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {lang === 'en' 
                  ? "Upload PDF or image files and choose copies, Black & White or Color, and page settings."
                  : "PDF അല്ലെങ്കിൽ ചിത്രങ്ങൾ അപ്‌ലോഡ് ചെയ്യാം. കോപ്പികളുടെ എണ്ണം, കളർ അല്ലെങ്കിൽ ബ്ലാക്ക് ആൻഡ് വൈറ്റ് എന്നിവ തിരഞ്ഞെടുക്കാം."}
              </p>
            </div>

            <div className="bg-gradient-to-b from-slate-950 to-amber-950/20 p-4 sm:p-5 rounded-2xl border border-amber-500/25 hover:border-amber-400/50 transition">
              <div className="w-full h-32 bg-slate-900 rounded-xl mb-3 overflow-hidden border border-slate-800 flex items-center justify-center p-2">
                <img src="/step3_pay_amount.png" alt="Step 3" className="max-h-full max-w-full object-contain rounded-lg" />
              </div>
              <span className="text-xs font-black uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 rounded-md inline-block font-sans">
                {lang === 'en' ? "💳 Step 3 • Dynamic Page Rate" : "💳 ഘട്ടം 3 • Dynamic Page Rate"}
              </span>
              <h4 className="font-extrabold text-base text-white mt-2">
                {lang === 'en' ? "Direct UPI or Cash Choice" : "തുകയും പേയ്‌മെന്റും"}
              </h4>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {lang === 'en' 
                  ? "Amount is calculated via your Dynamic Page Rate. Customer pays via Direct UPI (0% commission) or cash at counter."
                  : "നിരക്കുകൾ അനുസരിച്ച് തുക കാണിക്കുന്നു. 0% കമ്മീഷനിൽ നേരിട്ട് UPI വഴിയോ കൗണ്ടറിൽ പണമായോ നൽകാം."}
              </p>
            </div>

            <div className="bg-gradient-to-b from-slate-950 to-indigo-950/20 p-4 sm:p-5 rounded-2xl border border-indigo-500/25 hover:border-indigo-400/50 transition">
              <div className="w-full h-32 bg-slate-900 rounded-xl mb-3 overflow-hidden border border-slate-800 flex items-center justify-center p-2">
                <img src="/step4_order_received.png" alt="Step 4" className="max-h-full max-w-full object-contain rounded-lg" />
              </div>
              <span className="text-xs font-black uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2.5 py-0.5 rounded-md inline-block font-sans">
                {lang === 'en' ? "📥 Step 4 • Live Print Queue" : "📥 ഘട്ടം 4 • Live Print Queue"}
              </span>
              <h4 className="font-extrabold text-base text-white mt-2">
                {lang === 'en' ? "Order Lands in Live Print Queue" : "ഓർഡർ കമ്പ്യൂട്ടറിൽ എത്തുന്നു"}
              </h4>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {lang === 'en' 
                  ? "Incoming order appears immediately in your Shop Admin Live Print Queue and RTS Print Agent for Windows."
                  : "ഓർഡർ നിങ്ങളുടെ കമ്പ്യൂട്ടറിലെ Live Print Queue-ലും RTS Print Agent-ലും തൽക്ഷണം ലഭിക്കുന്നു."}
              </p>
            </div>

            <div className="bg-gradient-to-b from-slate-950 to-teal-950/20 p-4 sm:p-5 rounded-2xl border border-teal-500/25 hover:border-teal-400/50 transition sm:col-span-2 lg:col-span-1">
              <div className="w-full h-32 bg-slate-900 rounded-xl mb-3 overflow-hidden border border-slate-800 flex items-center justify-center p-2">
                <img src="/step5_auto_print.png" alt="Step 5" className="max-h-full max-w-full object-contain rounded-lg" />
              </div>
              <span className="text-xs font-black uppercase bg-teal-500/20 text-teal-300 border border-teal-500/30 px-2.5 py-0.5 rounded-md inline-block font-sans">
                {lang === 'en' ? "🖨️ Step 5 • Auto-Pilot / Manual Mode" : "🖨️ ഘട്ടം 5 • Auto-Pilot / Manual Mode"}
              </span>
              <h4 className="font-extrabold text-base text-white mt-2">
                {lang === 'en' ? "Auto-Pilot or Manual Mode Print" : "Auto-Pilot / Manual പ്രിന്റിംഗ്"}
              </h4>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {lang === 'en' 
                  ? "Auto-Pilot Mode prints automatically after payment is confirmed. Manual Mode prints after the shop approves each order."
                  : "Auto-Pilot Mode-ൽ പേയ്‌മെന്റ് കൺഫേം ആയ ഉടൻ പ്രിന്റ് ആകുന്നു. Manual Mode-ൽ കടയുടമ അപ്രൂവ് ചെയ്ത ശേഷം പ്രിന്റ് ചെയ്യുന്നു."}
              </p>
            </div>
          </div>
        </div>

        {/* 2. Shop Facilities */}
        <div className={`bg-slate-900/95 border border-slate-800 p-5 sm:p-8 rounded-3xl space-y-4 shadow-xl ${lang === 'ml' ? 'font-malayalam' : ''}`}>
          <h3 className="text-lg sm:text-2xl font-black text-white border-b border-slate-800 pb-3 flex items-center gap-2">
            <Store className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400 shrink-0" />
            <span>{lang === 'en' ? "2. Confirmed Dashboard & Counter Features" : "2. കടയുടമയ്ക്ക് ലഭിക്കുന്ന പ്രധാന സൗകര്യങ്ങൾ"}</span>
          </h3>
          <ul className="grid sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-200">
            <li className="flex items-start gap-2.5 bg-gradient-to-r from-slate-950 to-emerald-950/20 p-3.5 rounded-xl border border-emerald-500/20">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> 
              <span>🪧 <strong>Print Standee:</strong> Counter QR code standee with optional access PIN.</span>
            </li>
            <li className="flex items-start gap-2.5 bg-gradient-to-r from-slate-950 to-cyan-950/20 p-3.5 rounded-xl border border-cyan-500/20">
              <CheckCircle2 className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" /> 
              <span>⚙️ <strong>Counter Configuration:</strong> Manage shop name, printer selection, payment mode, and PIN.</span>
            </li>
            <li className="flex items-start gap-2.5 bg-gradient-to-r from-slate-950 to-amber-950/20 p-3.5 rounded-xl border border-amber-500/20">
              <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" /> 
              <span>₹ <strong>Dynamic Page Rate:</strong> Configure per-page rates for B&W and Color printing.</span>
            </li>
            <li className="flex items-start gap-2.5 bg-gradient-to-r from-slate-950 to-indigo-950/20 p-3.5 rounded-xl border border-indigo-500/20">
              <CheckCircle2 className="w-4 h-4 text-indigo-300 shrink-0 mt-0.5" /> 
              <span>📋 <strong>Live Print Queue:</strong> Real-time incoming order management with 0% commission.</span>
            </li>
            <li className="flex items-start gap-2.5 bg-gradient-to-r from-slate-950 to-teal-950/20 p-3.5 rounded-xl border border-teal-500/20">
              <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" /> 
              <span>🤖 <strong>Auto-Pilot Mode & Manual Mode:</strong> Automatic printing after payment or manual counter release.</span>
            </li>
            <li className="flex items-start gap-2.5 bg-gradient-to-r from-slate-950 to-rose-950/20 p-3.5 rounded-xl border border-rose-500/20">
              <CheckCircle2 className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" /> 
              <span>🧹 <strong>Scheduled File Deletion:</strong> Automatic removal from dashboard and database (1h, 4h, 12h, 24h).</span>
            </li>
          </ul>
        </div>
      </section>

      {/* DYNAMIC SUBSCRIPTION PRICING CARDS */}
      <section className="max-w-4xl mx-auto px-3 sm:px-4 py-8" id="pricing-section">
        <div className={`text-center mb-8 space-y-1.5 ${lang === 'ml' ? 'font-malayalam' : ''}`}>
          <span className="text-[11px] font-black uppercase bg-amber-500/20 text-amber-300 border border-amber-400/40 px-3.5 py-1 rounded-full inline-flex items-center gap-1 font-sans shadow">
            <Tag className="w-3 h-3" /> {freeTrialEnabled ? t.trialBadge : '💎 Direct Subscription Plans'}
          </span>
          <h3 className="text-2xl sm:text-3xl font-black text-white">{t.plansTitle}</h3>
          <p className="text-xs sm:text-sm text-slate-300">{t.plansSubtitle}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {dbPlans.length > 0 ? (
            dbPlans.map((plan, index) => {
              const isHighlighted = index === 0;
              const isComingSoon = plan.badge_text?.toLowerCase().includes('coming soon');

              return (
                <div 
                  key={plan.id}
                  className={`bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 rounded-3xl p-6 sm:p-7 shadow-2xl relative flex flex-col justify-between transition ${
                    isHighlighted
                      ? 'border-2 border-emerald-400 shadow-emerald-950/40'
                      : 'border-2 border-amber-400/40 shadow-amber-950/20'
                  }`}
                >
                  <span className={`absolute top-4 right-4 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider shadow ${
                    isHighlighted
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-amber-400 text-slate-950'
                  }`}>
                    {plan.badge_text || (isHighlighted ? '🔥 Popular Choice' : '⭐ Best Value')}
                  </span>

                  <div>
                    <h4 className="font-extrabold text-xl text-white pr-28">🏪 {plan.name}</h4>
                    <div className="mt-3 mb-4">
                      <div className="flex items-baseline gap-2">
                        <span className="text-4xl font-black text-emerald-400 font-mono">₹{plan.offer_price}</span>
                        {plan.original_price > plan.offer_price && (
                          <span className="text-sm text-slate-500 line-through font-mono">
                            ₹{plan.original_price}
                          </span>
                        )}
                        <span className="text-xs text-slate-300 capitalize">/{plan.billing_period}</span>
                      </div>

                      {freeTrialEnabled && plan.trial_days > 0 && (
                        <p className="text-xs text-amber-300 font-bold mt-1.5 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          🎁 {plan.trial_days}-Day Free Trial Included
                        </p>
                      )}
                    </div>

                    <ul className="space-y-2.5 text-xs text-slate-200">
                      {plan.features && Array.isArray(plan.features) && plan.features.length > 0 ? (
                        plan.features.map((feat, idx) => (
                          <li key={idx} className="flex items-center gap-2">
                            <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                            <span>{feat}</span>
                          </li>
                        ))
                      ) : (
                        <>
                          <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Counter Configuration & Print Standee</li>
                          <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Live Print Queue & Dynamic Page Rate</li>
                          <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Auto-Pilot Mode & Manual Mode</li>
                          <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> 0% Commission Counter & Gateway Support</li>
                          <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Scheduled File Deletion (1h, 4h, 12h, 24h)</li>
                        </>
                      )}
                    </ul>
                  </div>

                  {isComingSoon ? (
                    <button
                      type="button"
                      disabled
                      className="mt-6 w-full py-3 bg-slate-800 text-slate-500 rounded-xl text-xs font-bold cursor-not-allowed border border-slate-700"
                    >
                      ⏳ Coming Soon
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const targetSlug = plan.billing_period?.toLowerCase().includes('year')
                          ? 'starter_yearly'
                          : 'starter_monthly';
                        setFormData(prev => ({ ...prev, selectedPlan: targetSlug }));
                        scrollToForm();
                      }}
                      className="mt-6 w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 rounded-xl text-xs font-black transition shadow-lg shadow-emerald-500/20"
                    >
                      🚀 Select {plan.name}
                    </button>
                  )}
                </div>
              );
            })
          ) : (
            <div className="bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-emerald-400 rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col justify-between relative">
              <span className="absolute top-4 right-4 bg-emerald-500 text-slate-950 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase">
                🔥 Popular Choice
              </span>
              <div>
                <h4 className="font-extrabold text-xl text-white">🏪 Starter Station</h4>
                <div className="mt-3 mb-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-black text-emerald-400 font-mono">₹{customMonthly}</span>
                    <span className="text-xs text-slate-300">/Monthly</span>
                  </div>
                  {freeTrialEnabled && (
                    <p className="text-xs text-amber-300 font-bold mt-1.5 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      🎁 {customTrialDays}-Day Free Trial Included
                    </p>
                  )}
                </div>
                <ul className="space-y-2.5 text-xs text-slate-200">
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Counter Configuration & Print Standee</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Live Print Queue & Dynamic Page Rate</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Auto-Pilot Mode & Manual Mode</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> 0% Commission Counter & Gateway Support</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Scheduled File Deletion (1h, 4h, 12h, 24h)</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormData(prev => ({ ...prev, selectedPlan: 'starter_monthly' }));
                  scrollToForm();
                }}
                className="mt-6 w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 rounded-xl text-xs font-black transition shadow-lg"
              >
                🚀 Select Starter Station
              </button>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-slate-400 mt-5 font-sans">{t.pricingFootnote}</p>
      </section>

      {/* AEO VISIBLE FAQ SECTION (MATCHES FAQPage JSON-LD) */}
      <section id="faq-section" className="max-w-4xl mx-auto px-3 sm:px-4 py-8">
        <div className={`bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/30 border border-indigo-500/30 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5 ${lang === 'ml' ? 'font-malayalam' : ''}`}>
          <div className="border-b border-slate-800 pb-4">
            <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 inline-block mb-2 font-sans">
              💡 Quick Answers • Payyanur &amp; Kannur
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>{lang === 'en' ? 'Frequently Asked Questions' : 'പൊതുവായ ചോദ്യങ്ങളും ഉത്തരങ്ങളും'}</span>
            </h3>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => (
              <div key={idx} className="bg-slate-950/85 border border-slate-800 rounded-2xl p-4 space-y-1.5">
                <h4 className="font-extrabold text-sm text-emerald-300">
                  {lang === 'en' ? item.qEn : item.qMl}
                </h4>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {lang === 'en' ? item.aEn : item.aMl}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sign-Up Form */}
      <section id="inquiry-form-section" className="max-w-xl mx-auto px-3 sm:px-4 py-8">
        <div className={`bg-gradient-to-b from-slate-900 via-slate-900 to-emerald-950/30 border-2 border-emerald-500/30 p-5 sm:p-8 rounded-3xl shadow-2xl ${lang === 'ml' ? 'font-malayalam' : ''}`}>
          {submitted ? (
            <div className="text-center py-6 space-y-4 font-sans">
              <div className="w-14 h-14 bg-emerald-500/15 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto border border-emerald-400/30">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-xl font-black text-white">
                {provisionedShop ? '🎉 Payment Verified & Shop Approved Automatically!' : t.successTitle}
              </h4>
              <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                {provisionedShop
                  ? `Your shop "${provisionedShop.name}" (${provisionedShop.planLabel} • ${provisionedShop.days} days) is now ACTIVE and confirmation details have been sent to ${formData.email}.`
                  : t.successDesc}
              </p>

              {provisionedShop && (
                <div className="bg-slate-950 border border-emerald-500/40 rounded-2xl p-4 text-left space-y-2 text-xs max-w-md mx-auto">
                  <div className="flex justify-between">
                    <span className="text-slate-400">User ID:</span>
                    <span className="font-mono font-bold text-emerald-400">{provisionedShop.adminUsername}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">6-Digit Admin PIN:</span>
                    <span className="font-mono font-bold text-amber-400">{provisionedShop.adminPin}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">6-Digit Pairing Code:</span>
                    <span className="font-mono font-bold text-white">{provisionedShop.pairingCode}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-2 justify-center">
                    <a
                      href={provisionedShop.adminUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs inline-flex items-center gap-1"
                    >
                      <span>Open Shop Admin</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={provisionedShop.kioskUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs inline-flex items-center gap-1"
                    >
                      <span>Open Customer Kiosk</span>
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
                }}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs transition"
              >
                Register Another Shop
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="text-center mb-4">
                <h3 className="text-xl font-black text-white">{t.formTitle}</h3>
                <p className="text-xs text-slate-300 mt-0.5">{t.formSubtitle}</p>
              </div>

              {freeTrialEnabled ? (
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/80 to-teal-950/80 border border-emerald-400/40 text-xs text-emerald-100 flex items-center gap-2.5 shadow">
                  <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>
                    {lang === 'en'
                      ? `🎉 Free Trial is currently running (${customTrialDays}-Day Free Trial) — you can register free with no payment required now. Approval is processed by Super Admin.`
                      : `🎉 സൗജന്യ ട്രയൽ നിലവിലുണ്ട് (${customTrialDays} ദിവസത്തെ സൗജന്യ ട്രയൽ) — ഇപ്പോൾ പേയ്‌മെന്റ് ഇല്ലാതെ സൗജന്യമായി രജിസ്റ്റർ ചെയ്യാം. Super Admin പരിശോധിച്ച ശേഷം അപ്രൂവ് ചെയ്യുന്നതാണ്.`}
                  </span>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-950/80 to-purple-950/80 border border-indigo-400/40 text-xs text-indigo-100 flex items-center justify-between gap-2 shadow">
                  <span className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>
                      {lang === 'en'
                        ? 'Direct Payment Checkout: Shop is approved automatically right after payment succeeds.'
                        : 'പേയ്‌മെന്റ് പൂർത്തിയായാലുടൻ ഷോപ്പ് തനിയെ അപ്രൂവ് ആകുന്നതാണ്.'}
                    </span>
                  </span>
                  <span className="font-mono font-black text-emerald-300 shrink-0">
                    ₹{selectedPlanPricingPreview.amount}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">{t.businessNameLabel}</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Friends Xerox & Digital Center"
                  value={formData.businessName}
                  onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-emerald-400 outline-none font-sans"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">{t.ownerNameLabel}</label>
                  <input
                    type="text"
                    required
                    placeholder="Your Name"
                    value={formData.ownerName}
                    onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-emerald-400 outline-none font-sans"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">{t.whatsappLabel}</label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit mobile"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-emerald-400 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">{t.emailLabel}</label>
                  <input
                    type="email"
                    required
                    placeholder="email@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-emerald-400 outline-none font-sans"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">{t.cityLabel}</label>
                  <input
                    type="text"
                    required
                    placeholder="City / Town in Kerala"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-emerald-400 outline-none font-sans"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">{t.planLabel}</label>
                  <select
                    value={formData.selectedPlan}
                    onChange={(e) => setFormData({ ...formData, selectedPlan: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs outline-none focus:border-emerald-400 font-bold font-sans"
                  >
                    <option value="starter_monthly">Monthly Plan (₹{customMonthly}/mo)</option>
                    <option value="starter_yearly">Yearly Plan (₹{customYearly}/yr)</option>
                    {freeTrialEnabled && (
                      <option value="trial_7">{customTrialDays}-Day Free Trial (₹0)</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">{t.printerLabel}</label>
                  <input
                    type="text"
                    placeholder="e.g. HP, Canon, Epson, Brother"
                    value={formData.printerModel}
                    onChange={(e) => setFormData({ ...formData, printerModel: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs outline-none focus:border-emerald-400 font-sans"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black rounded-xl shadow-xl shadow-emerald-600/25 transition flex items-center justify-center gap-2 mt-3 text-xs uppercase tracking-wider font-sans"
              >
                {loading
                  ? t.btnSubmitting
                  : freeTrialEnabled
                  ? t.btnSubmit
                  : (lang === 'en' ? `💳 Pay ₹${selectedPlanPricingPreview.amount} & Activate Shop` : `💳 ₹${selectedPlanPricingPreview.amount} അടച്ച് ഷോപ്പ് തുടങ്ങുക`)}
              </button>

              <div className="text-[11px] text-center text-slate-400 space-y-1 pt-1 font-sans">
                <p>
                  {t.formPrivacyNote}{' '}
                  <a
                    href="/?lang=en&modal=privacy#privacy"
                    onClick={(e) => {
                      e.preventDefault();
                      setLang('en');
                      setActiveModal('privacy');
                    }}
                    className="text-emerald-400 hover:underline font-semibold"
                  >
                    Privacy Policy
                  </a>
                </p>
                <p className="text-slate-500">
                  RTS Smart Print &amp; RTS Print Agent — Developed &amp; Published by RTS Digital Seva (RTS Reliable Technology Services), Kerala, India (info@rtsdigitalseva.online).
                </p>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* NEW: ADMIN-CONTROLLED CUSTOMER REVIEWS & LIKES/RATINGS SECTION            */}
      {/* ========================================================================= */}
      {showReviewsSection && (
        <section id="reviews-section" className="max-w-4xl mx-auto px-3 sm:px-4 py-8">
          <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/25 border border-amber-500/25 rounded-3xl p-6 sm:p-8 shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div>
                <h3 className="text-xl font-black text-white flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                  <span>⭐ What Our Print Shop Partners Say</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Verified reviews from digital service centers across Kerala
                </p>
              </div>
              <div className="flex items-center gap-3 bg-slate-950 px-4 py-2 rounded-2xl border border-slate-800 shrink-0">
                <button 
                  type="button"
                  onClick={() => handleVote('like')}
                  disabled={hasVoted}
                  className="flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 disabled:opacity-50 transition"
                >
                  <ThumbsUp className="w-4 h-4" />
                  <span className="text-xs font-black">{likesData.likes}</span>
                </button>
                <span className="text-slate-700">|</span>
                <button 
                  type="button"
                  onClick={() => handleVote('dislike')}
                  disabled={hasVoted}
                  className="flex items-center gap-1.5 text-rose-400 hover:text-rose-300 disabled:opacity-50 transition"
                >
                  <ThumbsDown className="w-4 h-4" />
                  <span className="text-xs font-black">{likesData.dislikes}</span>
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6 pt-5">
              {/* Write a Review Form */}
              <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3 h-fit">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-emerald-400" />
                  <span>✍️ Share Your Experience</span>
                </h4>
                <form onSubmit={handleSubmitReview} className="space-y-3 text-xs">
                  <div>
                    <input 
                      type="text" 
                      placeholder="Your Shop / Business Name"
                      required
                      value={reviewForm.name}
                      onChange={(e) => setReviewForm({...reviewForm, name: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <select 
                      value={reviewForm.rating}
                      onChange={(e) => setReviewForm({...reviewForm, rating: Number(e.target.value)})}
                      className="w-full bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none font-bold text-amber-400 focus:border-emerald-500"
                    >
                      <option value={5}>⭐⭐⭐⭐⭐ (5/5) Excellent</option>
                      <option value={4}>⭐⭐⭐⭐ (4/5) Very Good</option>
                      <option value={3}>⭐⭐⭐ (3/5) Average</option>
                      <option value={2}>⭐⭐ (2/5) Poor</option>
                      <option value={1}>⭐ (1/5) Terrible</option>
                    </select>
                  </div>
                  <div>
                    <textarea 
                      placeholder="Write your review here..."
                      required
                      rows={3}
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm({...reviewForm, comment: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black rounded-xl transition shadow"
                  >
                    {submittingReview ? '⏳ Submitting...' : '🌟 Submit Review'}
                  </button>
                  <p className="text-[10px] text-slate-500 text-center">
                    Note: Your review will be visible publicly once approved by our admin team.
                  </p>
                </form>
              </div>

              {/* Display Approved Reviews Only */}
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                {reviewsList.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-slate-500 text-xs py-10 border border-slate-800 border-dashed rounded-2xl bg-slate-950/50">
                    <Star className="w-6 h-6 mb-2 opacity-50" />
                    No reviews published yet.
                  </div>
                ) : (
                  reviewsList.map((rev) => (
                    <div key={rev.id} className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1.5">
                      <div className="flex justify-between items-start">
                        <span className="font-extrabold text-white text-xs">🏪 {rev.author_name}</span>
                        <div className="flex gap-0.5 text-amber-400">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="w-3 h-3 fill-amber-400" />
                          ))}
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed italic">
                        "{rev.comment_text}"
                      </p>
                      <span className="text-[9px] text-slate-500 block pt-1 font-mono">
                        {new Date(rev.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Support Section */}
      <section id="rts-support-section" className="max-w-4xl mx-auto px-3 sm:px-4 py-8">
        <div className={`bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950/35 border border-teal-500/30 rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-xl ${lang === 'ml' ? 'font-malayalam' : ''}`}>
          <h3 className="text-lg sm:text-xl font-black text-white">{t.supportSectionTitle}</h3>
          <p className="text-xs sm:text-sm text-slate-200 max-w-xl mx-auto">
            🇮🇳 <strong>RTS Smart Print &amp; RTS Print Agent — Published by RTS Digital Seva (RTS Reliable Technology Services)</strong> • Location: Kerala, India
          </p>
          <p className="text-xs text-slate-400 font-sans">
            Official Support Email:{' '}
            <a href="mailto:info@rtsdigitalseva.online" className="text-emerald-400 font-bold hover:underline">
              info@rtsdigitalseva.online
            </a>
          </p>
          <div className="pt-1 flex flex-wrap justify-center gap-3">
            <a
              href="mailto:info@rtsdigitalseva.online?subject=RTS%20Smart%20Print%20Support"
              className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black rounded-xl text-xs transition inline-flex items-center gap-2 shadow-lg font-sans"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{t.contactSupportBtn}</span>
            </a>
            <a
              href="/?lang=en&modal=about#about"
              onClick={(e) => {
                e.preventDefault();
                setLang('en');
                setActiveModal('about');
              }}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs transition font-sans"
            >
              ℹ️ About Us
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-10 px-4 text-center text-xs text-slate-400 space-y-3 pb-24 font-sans">
        
        {/* TRUST & VERIFICATION BADGES */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-950/50 border border-emerald-500/30 rounded-lg text-[10px] font-bold text-emerald-300">
            <Lock className="w-3.5 h-3.5" /> 🔒 SSL Secured Connection
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-cyan-950/50 border border-cyan-500/30 rounded-lg text-[10px] font-bold text-cyan-300">
            <ShieldCheck className="w-3.5 h-3.5" /> 🛡️ 256-Bit Data Encryption
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-950/50 border border-indigo-500/30 rounded-lg text-[10px] font-bold text-indigo-300">
            <CheckCircle2 className="w-3.5 h-3.5" /> ✅ Verified MSME Kerala Business
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-950/50 border border-sky-400/30 rounded-lg text-[10px] font-bold text-sky-300">
            <Award className="w-3.5 h-3.5" /> 🪟 Microsoft Store Published Agent
          </span>
        </div>

        <p className="font-bold text-slate-200">
          © 2026 RTS Smart Print — Developed &amp; Published by RTS Digital Seva (RTS Reliable Technology Services), Kerala, India.
        </p>
        <p className="text-[11px] sm:text-xs text-slate-400">
          Our citizen service portal:{' '}
          <a
            href="https://rtsdigitalseva.online/"
            target="_blank"
            rel="noreferrer"
            className="text-emerald-400 font-semibold hover:underline"
          >
            RTS Digital Seva
          </a>{' '}
          <span className="text-slate-500">
            (an online citizen services portal in Kerala, operated by RTS Digital Seva / RTS Reliable Technology Services)
          </span>{' '}
          | Contact:{' '}
          <a href="mailto:info@rtsdigitalseva.online" className="text-emerald-400 hover:underline">
            info@rtsdigitalseva.online
          </a>
        </p>

        <div className="pt-1">
          <button
            type="button"
            onClick={scrollToSupport}
            className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 rounded-xl text-[11px] font-bold transition"
          >
            💬 Contact RTS Support
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 pt-2 text-[11px] font-semibold text-slate-400">
          <a
            href="/?lang=en&modal=privacy#privacy"
            onClick={(e) => {
              e.preventDefault();
              setLang('en');
              setActiveModal('privacy');
            }}
            className="hover:text-emerald-400"
          >
            Privacy Policy
          </a>
          <span className="text-slate-700">|</span>
          <a
            href="/?lang=en&modal=terms#terms"
            onClick={(e) => {
              e.preventDefault();
              setLang('en');
              setActiveModal('terms');
            }}
            className="hover:text-emerald-400"
          >
            Terms and Conditions
          </a>
          <span className="text-slate-700">|</span>
          <a
            href="/?lang=en&modal=refund#refund"
            onClick={(e) => {
              e.preventDefault();
              setLang('en');
              setActiveModal('refund');
            }}
            className="hover:text-emerald-400"
          >
            Refund Policy
          </a>
          <span className="text-slate-700">|</span>
          <a
            href="/?lang=en&modal=about#about"
            onClick={(e) => {
              e.preventDefault();
              setLang('en');
              setActiveModal('about');
            }}
            className="hover:text-emerald-400"
          >
            About Us
          </a>
          <span className="text-slate-700">|</span>
          <a
            href="/?lang=en&modal=contact#contact"
            onClick={(e) => {
              e.preventDefault();
              setLang('en');
              setActiveModal('contact');
            }}
            className="hover:text-emerald-400"
          >
            Contact
          </a>
        </div>
      </footer>

      {/* Legal & Trust Modals */}
      {activeModal && (
        <div
          id={activeModal}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 max-h-[85vh] overflow-y-auto space-y-4 shadow-2xl text-xs text-slate-300 font-sans">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-black text-white uppercase">
                {activeModal === 'privacy' && '🔒 Privacy Policy — RTS Smart Print & RTS Print Agent'}
                {activeModal === 'terms' && '📜 Terms and Conditions'}
                {activeModal === 'refund' && '💸 Refund Policy'}
                {activeModal === 'about' && 'ℹ️ About Us'}
                {activeModal === 'contact' && '📩 Contact RTS Support'}
              </h3>
              <button
                type="button"
                onClick={handleCloseModal}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeModal === 'about' && (
              <div className="space-y-3 leading-relaxed">
                <p><strong>Publisher / Company:</strong> RTS Digital Seva (RTS Reliable Technology Services)</p>
                <p><strong>Location:</strong> Cheruthazham, Kannur, Kerala, India</p>
                <p>
                  <strong>What RTS Smart Print &amp; RTS Print Agent Do:</strong> RTS Smart Print (web kiosk and shop counter console) and RTS Print Agent (Windows desktop print spooler published on the Microsoft Store), operated by RTS Digital Seva (RTS Reliable Technology Services), enable print shops and service centers to receive QR-submitted documents, collect counter or gateway payments with 0% platform commission, and print automatically via Auto-Pilot Mode or after approval in Manual Mode.
                </p>
                <p>
                  <strong>Related Service:</strong> RTS Digital Seva (https://rtsdigitalseva.online/) is an online citizen services portal in Kerala, also operated by RTS Digital Seva (RTS Reliable Technology Services).
                </p>
                <p className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-400">
                  RTS Smart Print is not connected to any business in the UK that uses rtsprint.co.uk.
                </p>
                <p>
                  <strong>Contact Email:</strong>{' '}
                  <a href="mailto:info@rtsdigitalseva.online" className="text-emerald-400 font-bold underline">
                    info@rtsdigitalseva.online
                  </a>
                </p>
              </div>
            )}

            {activeModal === 'privacy' && (
              <div className="space-y-3 leading-relaxed">
                <p><strong>Publisher:</strong> RTS Digital Seva (RTS Reliable Technology Services), Kerala, India.</p>
                <p>
                  <strong>RTS Print Agent (Windows Desktop App) &amp; Web Kiosk Data Access:</strong> When a shop pairs <strong>RTS Print Agent</strong> using its 6-digit Pairing Code, the Windows desktop app accesses authenticated print job metadata, local printer names installed on the Windows PC, and temporary document files from that shop&apos;s print queue solely to spool and print customer orders on the selected local printer.
                </p>
                <p><strong>Customer Privacy First:</strong> Uploaded print files are used solely to fulfill the customer&apos;s print job at the selected counter and are not sold or shared with third-party data brokers.</p>
                <p><strong>Automatic File Deletion:</strong> Files are deleted automatically from the dashboard, storage, and database after the retention timer selected by the shop: <strong>1 hour, 4 hours, 12 hours, or 24 hours</strong>.</p>
                <p><strong>Sign-Up Data:</strong> Shop registration form details are used only to provision and support your RTS Smart Print account.</p>
                <p><strong>Contact:</strong> info@rtsdigitalseva.online</p>
              </div>
            )}

            {activeModal === 'terms' && (
              <div className="space-y-3 leading-relaxed">
                <p><strong>Publisher &amp; Operator:</strong> RTS Digital Seva (RTS Reliable Technology Services), Kerala, India.</p>
                <p><strong>Licence &amp; Pricing:</strong> Subscribing shops receive access to the Counter Configuration dashboard, QR Print Standee, and RTS Print Agent for Windows. Subscription plans are billed in Indian Rupees (₹).</p>
                <p><strong>Payment &amp; Settlement:</strong> RTS Smart Print charges 0% platform commission; shops collect payments at their counter or via their configured gateway.</p>
              </div>
            )}

            {activeModal === 'refund' && (
              <div className="space-y-3 leading-relaxed">
                <p><strong>Free Trial:</strong> Every new shop receives a Free Trial to test printer compatibility before billing.</p>
                <p><strong>Support &amp; Refunds:</strong> For subscription billing assistance, contact info@rtsdigitalseva.online.</p>
              </div>
            )}

            {activeModal === 'contact' && (
              <div className="space-y-3 leading-relaxed">
                <p><strong>Publisher:</strong> RTS Digital Seva (RTS Reliable Technology Services), Kerala, India</p>
                <p><strong>Email:</strong> <a href="mailto:info@rtsdigitalseva.online" className="text-emerald-400 underline">info@rtsdigitalseva.online</a></p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* FLOATING LIVE SUPPORT CHAT WIDGET (With Per-Tab Session & Customer Name)  */}
      {/* ========================================================================= */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
        {chatOpen && (
          <div className="w-[350px] sm:w-[375px] max-w-[calc(100vw-24px)] bg-white text-slate-800 rounded-3xl shadow-2xl border border-slate-200 overflow-hidden mb-3 flex flex-col font-sans">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#0b3b42] to-[#0b5c58] text-white px-4 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center font-black text-emerald-300 text-base">
                  ⚡
                </div>
                <div>
                  <h4 className="font-extrabold text-xs sm:text-sm text-white leading-tight">
                    RTS Smart Print Live Support
                  </h4>
                  <span className="text-[10px] text-emerald-300 font-semibold flex items-center gap-1 mt-0.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    {chatSessionId && chatUser.name
                      ? `Connected as ${chatUser.name} • Live`
                      : 'Connected to Admin • Instant Reply'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                className="p-1 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages & Quick FAQ Pills Area */}
            <div className="p-3.5 max-h-64 overflow-y-auto space-y-2.5 bg-slate-50 text-xs">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 max-w-[86%] leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-[#0b5c58] text-white font-semibold'
                        : msg.sender === 'admin'
                        ? 'bg-emerald-50 border-2 border-emerald-400 text-slate-900 font-semibold shadow-sm'
                        : 'bg-white border border-slate-200 text-slate-700 shadow-sm'
                    }`}
                  >
                    {msg.sender === 'admin' && (
                      <span className="text-[9px] font-black uppercase text-emerald-700 block mb-0.5">
                        👨‍💻 RTS Admin Reply
                      </span>
                    )}
                    <p className="whitespace-pre-line">{msg.text}</p>
                  </div>
                </div>
              ))}

              <div className="pt-1 flex flex-wrap gap-1.5">
                {CHAT_FAQ_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectChatTopic(opt)}
                    className={`px-3 py-1.5 rounded-full font-bold text-[11px] transition border ${
                      opt.id === 'pricing'
                        ? 'bg-amber-100/90 hover:bg-amber-200 text-amber-900 border-amber-300'
                        : 'bg-slate-200/80 hover:bg-emerald-100 text-slate-800 border-slate-300/60'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div ref={chatEndRef} />
            </div>

            {/* Pre-Chat Details Form (Name, Phone, Email) OR Unlocked Live Message Box */}
            {!chatSessionId ? (
              <form
                onSubmit={handleStartLiveChat}
                className="p-3.5 bg-white border-t border-slate-200 space-y-2.5"
              >
                <p className="text-[11px] font-extrabold text-[#0b3b42] flex items-center gap-1.5">
                  <span>💬 Enter your details to chat live with Admin:</span>
                </p>

                <input
                  type="text"
                  required
                  placeholder="Your Full Name *"
                  value={chatUser.name}
                  onChange={(e) => setChatUser({ ...chatUser, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl outline-none focus:border-teal-700 text-slate-800"
                />

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="tel"
                    required
                    placeholder="Phone Number *"
                    value={chatUser.phone}
                    onChange={(e) => setChatUser({ ...chatUser, phone: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl outline-none focus:border-teal-700 text-slate-800"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Your Email *"
                    value={chatUser.email}
                    onChange={(e) => setChatUser({ ...chatUser, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl outline-none focus:border-teal-700 text-slate-800"
                  />
                </div>

                <button
                  type="submit"
                  disabled={startingChat}
                  className="w-full py-2.5 bg-[#0b4b54] hover:bg-[#093b42] text-white font-extrabold text-xs rounded-xl transition shadow flex items-center justify-center gap-1.5"
                >
                  <span>{startingChat ? 'Connecting to Admin...' : 'Start Live Chat with Admin →'}</span>
                </button>
              </form>
            ) : (
              <div className="bg-white border-t border-slate-200">
                <form
                  onSubmit={handleSendCustomChat}
                  className="p-2.5 flex items-center gap-2"
                >
                  <input
                    type="text"
                    placeholder="Type your message to Admin (e.g. is this offer available)..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="flex-1 px-3.5 py-2 text-xs border border-slate-300 rounded-full outline-none focus:border-teal-700 text-slate-800"
                  />
                  <button
                    type="submit"
                    disabled={sendingChatMsg}
                    className="px-4 py-2 bg-[#0b5c58] hover:bg-teal-700 text-white font-bold text-xs rounded-full transition flex items-center gap-1 shrink-0"
                  >
                    <span>Send →</span>
                  </button>
                </form>
                <div className="px-3.5 pb-2 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Session auto-refreshes after {chatTimeoutMinutes} min</span>
                  <button
                    type="button"
                    onClick={resetCustomerChatToFresh}
                    className="text-teal-700 hover:underline font-bold"
                  >
                    Start New Chat
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setChatOpen(!chatOpen)}
          className="px-4 py-3 rounded-full bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-extrabold text-xs shadow-xl shadow-emerald-950/50 flex items-center gap-2 border border-emerald-400/40"
        >
          <MessageCircle className="w-4 h-4" />
          <span>💬 Help &amp; Offers Chat</span>
        </button>
      </div>
    </div>
  );
};

export default BusinessLandingPage;
