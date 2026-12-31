// ======================== AdminPage.tsx — PART 1 OF 2 ========================
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { PrintStudioEngine } from '@/components/PrintStudioEngine';
import { VendorPhotoGridModal } from '@/components/VendorPhotoGridModal';
import { DEFAULT_SHOP_SLUG } from '@/lib/pricing';
import { speakTextWithFallback, VoiceLang } from '@/lib/voiceAnnouncer';
import {
  Printer,
  Settings,
  RefreshCw,
  CreditCard,
  ExternalLink,
  ShieldAlert,
  Save,
  QrCode,
  Banknote,
  Smartphone,
  Lock,
  Play,
  Pause,
  Trash2,
  Check,
  KeyRound,
  LogOut,
  Mail,
  Download,
  Bell,
  Send,
  MessageCircle,
  HelpCircle,
  X,
  Languages,
  FileSpreadsheet,
  Building2,
  Layers,
  Camera,
  UserSquare,
  UploadCloud,
  Sparkles,
  ShieldCheck,
  Zap,
  Image as ImageIcon,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertTriangle,
  Volume2
} from 'lucide-react';

type ActivePaymentChannel = 'cash' | 'upi_qr' | 'easy_split' | 'own_gateway';

interface ShopData {
  id: string;
  slug: string;
  name: string;
  phone: string | null;
  owner_email: string | null;
  upi_id: string | null;
  upi_name?: string | null;
  target_printer_name: string | null;
  photo_printer_name?: string | null;
  available_printers?: string[] | null;
  agent_last_seen?: string | null;
  counter_notice: string | null;
  is_accepting_orders: boolean;
  require_payment: boolean;
  subscription_status: string;
  is_pin_protected: boolean;
  counter_pin: string;
  auto_print_enabled: boolean;
  auto_delete_hours: number;
  pairing_code: string;
  admin_pin: string;
  admin_username: string;
  created_at?: string;
  approved_at?: string | null;
  subscription_days?: number | null;
  download_count?: number;
  download_allowed?: boolean;
  max_downloads?: number;
  download_requested?: boolean;
  admin_message?: string | null;
  targeted_message?: string | null;
  gateway_enabled?: boolean;
  gateway_provider?: string | null;
  gateway_key_id?: string | null;
  gateway_key_secret?: string | null;
  split_payment_enabled?: boolean;
  bank_account_name?: string | null;
  bank_account_number?: string | null;
  bank_ifsc?: string | null;
  daily_statement_enabled?: boolean;
  split_vendor_status?: 'none' | 'pending' | 'approved' | 'rejected' | string | null;
  cashfree_vendor_id?: string | null;
  vendor_business_type?: string | null;
  vendor_pan?: string | null;
  vendor_gstin?: string | null;
  vendor_settlement_method?: 'bank' | 'upi' | string | null;
  vendor_doc_urls?: string[] | null;
  vendor_policy_accepted?: boolean | null;
  vendor_policy_accepted_at?: string | null;
  split_commission_percent?: number | null;
  split_fixed_fee?: number | null;
  duplex_supported?: boolean;
  id_card_bw_price?: number | null;
  id_card_color_price?: number | null;
  passport_bw_price?: number | null;
  passport_color_price?: number | null;
  id_card_enabled?: boolean;
  passport_enabled?: boolean;
  scan_pdf_enabled?: boolean;
  half_a4_enabled?: boolean;
  plan_id_card_allowed?: boolean;
  plan_passport_allowed?: boolean;
  plan_scan_pdf_allowed?: boolean;
  plan_duplex_allowed?: boolean;
  plan_half_a4_allowed?: boolean;
  plan_self_pg_allowed?: boolean;
  plan_pin_gate_allowed?: boolean;
  plan_direct_print_allowed?: boolean;
  plan_voice_alerts_allowed?: boolean;
  voice_alerts_enabled?: boolean;
  voice_alerts_lang?: VoiceLang | string | null;
  autopay_allowed?: boolean;
  autopay_status?: string | null;
  cashfree_subscription_id?: string | null;
  last_paid_at?: string | null;
  last_paid_amount?: number | null;
  next_billing_at?: string | null;
  qr_only_enabled?: boolean;
  scan_session_minutes?: number | null;
  qr_scan_token?: string | null;
  direct_link_until?: string | null;
  max_pages_per_session?: number | null;
  max_copies_per_session?: number | null;
  active_agent_device_id?: string | null;
  active_agent_device_name?: string | null;
}

interface OrderRow {
  id: string;
  order_number: string;
  file_name: string;
  file_url?: string;
  total_amount: number;
  status: string;
  error_message?: string | null;
  created_at: string;
  copies: number;
  page_count: number;
  payment_ref?: string;
}

interface TransactionLedgerRow {
  id: string;
  order_number: string;
  amount: number;
  payment_mode: string;
  collection_type: string;
  payment_ref?: string;
  status: string;
  created_at: string;
}

interface PricingRule {
  id: string;
  paper_size: string;
  is_color: boolean;
  is_double_sided: boolean;
  price_per_page: number;
}

interface SupportChatMessage {
  id: string;
  sender: 'bot' | 'user' | 'admin';
  text: string;
  time?: string;
}

interface UpgradePlanOption {
  id: string;
  plan_slug: string;
  name: string;
  original_price: number;
  offer_price: number;
  billing_period: string;
  days: number;
  badge_text: string;
  features: string[];
}

interface SaveResultPopup {
  type: 'success' | 'error';
  title: string;
  changes: string[];
  errorMessage?: string;
}

const AGENT_DOWNLOAD_URL = "https://github.com/RTS-DIGITAL/rts-smart-print-live/releases/download/v1.0.0/RTS-Print-Setup.exe";
const MICROSOFT_STORE_URL = "https://apps.microsoft.com/detail/9P2C1QTM2853";
const IS_STORE_CERTIFIED = true;
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbytAx6dxUypNjcrwCHWh537MguDjcvVYqdduYfe4k9_d3-x_HW8xPwc3vxt2NxTpNs/exec";
const RAZORPAY_JS_URL = "https://checkout.razorpay.com/v1/checkout.js";
const CASHFREE_JS_URL = "https://sdk.cashfree.com/js/v3/cashfree.js";

function isVirtualPrinterName(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.includes('microsoft print to pdf') ||
    lower.includes('xps document writer') ||
    lower.includes('onenote') ||
    lower === 'fax' ||
    lower.includes('microsoft fax')
  );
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

function speakShopVoice(textEn: string, textMl: string, lang: VoiceLang) {
  speakTextWithFallback(textEn, textMl, lang, { fallbackChimeIfNoMl: true });
}

const COMMON_PRINTERS = [
  "Brother DCP-T830DW Printer",
  "Brother DCP-T730DW Printer",
  "Canon LBP2900",
  "Brother DCP-T720DW",
  "Brother DCP-T426W",
  "Brother HL-L2321D series",
  "HP LaserJet Professional P1108",
  "HP LaserJet M1005",
  "HP Ink Tank 310 series",
  "HP Smart Tank 580 series",
  "Epson L3110 Series",
  "Epson L3210 Series",
  "Epson L3250 Series",
  "Canon G2010 series",
  "Canon G3010 series",
  "POS-58-Series",
  "POS-80-Printer",
  "Microsoft Print to PDF"
];

const SHOP_ADMIN_FAQS = [
  {
    id: 'q1',
    qEn: '1. What is RTS Smart Print & RTS Print Agent?',
    aEn: 'RTS Smart Print is an automated printing system for your shop, paired with RTS Print Agent on Windows. Customers scan your counter QR code, upload their file, choose copies and colour, and pay by UPI or cash. Your shop computer receives the order and prints it.',
    qMl: '1. എന്താണ് RTS Smart Print & RTS Print Agent?',
    aMl: 'നിങ്ങളുടെ കടയ്ക്കായുള്ള ഒരു ഓട്ടോമേറ്റഡ് പ്രിന്റിംഗ് സംവിധാനമാണ് RTS Smart Print. ഉപഭോക്താക്കൾ കൗണ്ടറിലെ QR കോഡ് സ്കാൻ ചെയ്ത് ഫയൽ അപ്‌ലോഡ് ചെയ്യുകയും UPI വഴിയോ ക്യാഷ് ആയോ പണമടയ്ക്കുകയും ചെയ്യുന്നു. ഓർഡർ നിങ്ങളുടെ കമ്പ്യൂട്ടറിലെ RTS Print Agent വഴി പ്രിന്റ് ആകുന്നു.'
  },
  {
    id: 'q2',
    qEn: '2. How much does it cost?',
    aEn: 'The Starter Station plan is ₹199 per month. It includes a 7-day free trial. You can see the plan details on the pricing section of the website, or ask RTS Support for the current offer.',
    qMl: '2. ഇതിന് എത്രയാണ് നിരക്ക്?',
    aMl: 'Starter Station പ്ലാനിന് പ്രതിമാസം ₹199 ആണ്. ഇതിൽ 7 ദിവസത്തെ സൗജന്യ ട്രയൽ ഉൾപ്പെടുന്നു. നിലവിലെ ഓഫറുകൾ അറിയാൻ RTS Support-ൽ ചോദിക്കാവുന്നതാണ്.'
  },
  {
    id: 'q3',
    qEn: '3. Is there a free trial?',
    aEn: 'Yes, the Starter Station plan includes a 7-day free trial with no card or upfront payment required to start. When the trial ends, you can renew your subscription to continue receiving orders.',
    qMl: '3. സൗജന്യ ട്രയൽ ലഭ്യമാണോ?',
    aMl: 'അതെ, കാർഡോ മുൻകൂർ പേയ്‌മെന്റോ ഇല്ലാതെ തന്നെ 7 ദിവസത്തെ സൗജന്യ ട്രയൽ ലഭിക്കും. ട്രയൽ അവസാനിക്കുമ്പോൾ സബ്‌സ്‌ക്രിപ്ഷൻ പുതുക്കി സേവനം തുടരാവുന്നതാണ്.'
  },
  {
    id: 'q4',
    qEn: '4. How do Easy Split, Direct UPI QR, and Own Gateway work?',
    aEn: 'Only one payment method runs at a time. You can collect cash at the counter, show a direct UPI QR for the exact order amount, connect your own payment gateway, or apply for Cashfree Easy Split where customer payments split automatically to your bank/UPI without needing your own gateway.',
    qMl: '4. Easy Split, Direct UPI QR, സ്വന്തം Gateway എന്നിവ എങ്ങനെ പ്രവർത്തിക്കുന്നു?',
    aMl: 'ഒരു സമയം ഒരു പേയ്‌മെന്റ് രീതി മാത്രമേ പ്രവർത്തിക്കൂ. കൗണ്ടറിൽ ക്യാഷ് സ്വീകരിക്കാം, കൃത്യമായ തുകയ്ക്കുള്ള UPI QR കാണിക്കാം, സ്വന്തം ഗേറ്റ്‌വേ കണക്റ്റ് ചെയ്യാം, അല്ലെങ്കിൽ സ്വന്തം ഗേറ്റ്‌വേ ഇല്ലാതെ തന്നെ Cashfree Easy Split വഴി ബാങ്ക്/UPI-യിലേക്ക് പണം ലഭിക്കാൻ അപേക്ഷിക്കാം.'
  },
  {
    id: 'q5',
    qEn: "5. How do I change my shop's printing prices?",
    aEn: "In your Shop Admin Dashboard, scroll to the 'Dynamic Page Rate' section. Change the rate for A4, Legal, Letter, colour, black and white, single-sided or double-sided printing. The new prices appear on the customer's screen as soon as they are saved, so there is no need to restart anything.",
    qMl: '5. പ്രിന്റിംഗ് നിരക്കുകൾ എങ്ങനെ മാറ്റാം?',
    aMl: "ഈ ഡാഷ്‌ബോർഡിലെ 'Dynamic Page Rate' കാർഡിൽ A4, Legal, Letter, B&W, Color നിരക്കുകൾ മാറ്റിയാൽ ഉടൻ തന്നെ അത് സേവ് ആകുകയും കസ്റ്റമറുടെ സ്ക്രീനിൽ തത്സമയം മാറുകയും ചെയ്യും."
  },
  {
    id: 'q6',
    qEn: '6. How do I connect or update RTS Print Agent on my shop PC?',
    aEn: '1. Log in to the Shop Admin Dashboard and copy your permanent 6-digit pairing code.\n2. Install or open RTS Print Agent from the Microsoft Store on your Windows PC.\n3. Enter your 6-digit pairing code when prompted (if resetting pairing code, clear %LOCALAPPDATA%\\RTS_Smart_Print\\rts_agent_config.json).\n4. Select your default local printer and run in Auto-Pilot or Manual Mode.',
    qMl: '6. കടയിലെ കമ്പ്യൂട്ടറിൽ RTS Print Agent എങ്ങനെ കണക്റ്റ് ചെയ്യാം?',
    aMl: '1. ഡാഷ്‌ബോർഡിലെ 6-അക്ക Pairing Code കോപ്പി ചെയ്യുക.\n2. Microsoft Store-ൽ നിന്ന് RTS Print Agent ഇൻസ്റ്റാൾ ചെയ്ത് തുറക്കുക.\n3. അതിൽ 6-അക്ക Pairing Code നൽകുക.\n4. നിങ്ങളുടെ പ്രിന്റർ തിരഞ്ഞെടുത്ത് Auto-Pilot അല്ലെങ്കിൽ Manual മോഡിൽ പ്രവർത്തിപ്പിക്കുക.'
  },
  {
    id: 'q7',
    qEn: '7. Do I need to install anything on my phone?',
    aEn: 'No app is needed for customers. They scan the QR code with their phone camera and use the web page. You only need RTS Print Agent on your shop computer.',
    qMl: '7. ഫോണിൽ ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യേണ്ടതുണ്ടോ?',
    aMl: 'ഇല്ല. ഉപഭോക്താക്കൾക്ക് ആപ്പിന്റെ ആവശ്യമില്ല. അവർ ഫോൺ ക്യാമറ വഴി QR കോഡ് സ്കാൻ ചെയ്ത് വെബ് പേജ് ഉപയോഗിക്കുന്നു. കടയിലെ കമ്പ്യൂട്ടറിൽ മാത്രം RTS Print Agent ഉണ്ടായാൽ മതി.'
  },
  {
    id: 'q8',
    qEn: '8. What do I need before I start?',
    aEn: 'You need a Windows computer, an internet connection, a printer connected to that computer, your UPI ID (or cash payment), and a phone to test with.',
    qMl: '8. തുടങ്ങുന്നതിന് മുൻപ് എന്തെല്ലാം ആവശ്യമാണ്?',
    aMl: 'ഒരു വിൻഡോസ് കമ്പ്യൂട്ടർ, ഇന്റർനെറ്റ് കണക്ഷൻ, കമ്പ്യൂട്ടറുമായി ഘടിപ്പിച്ച പ്രിന്റർ, നിങ്ങളുടെ UPI ID (അല്ലെങ്കിൽ ക്യാഷ് പേയ്‌മെന്റ്), ടെസ്റ്റ് ചെയ്യാൻ ഒരു ഫോൺ എന്നിവ മാത്രം മതി.'
  },
  {
    id: 'q9',
    qEn: '9. How do I print the QR code for my counter?',
    aEn: 'Open the Shop Admin Dashboard and click Print Counter Standee. Print the QR code and place it on your counter. Customers can scan it with any phone camera.',
    qMl: '9. കൗണ്ടറിൽ വെക്കാനുള്ള QR കോഡ് എങ്ങനെ പ്രിന്റ് ചെയ്യാം?',
    aMl: 'Shop Admin Dashboard-ലെ "Print Counter Standee" ക്ലിക്ക് ചെയ്ത് QR കോഡ് പ്രിന്റ് എടുത്ത് കൗണ്ടറിൽ വെക്കുക. ഏത് ഫോൺ ക്യാമറ ഉപയോഗിച്ചും ഇത് സ്കാൻ ചെയ്യാം.'
  },
  {
    id: 'q10',
    qEn: '10. What happens when a customer places an order?',
    aEn: "The order appears in your Live Print Queue, showing the order number, file name, copies, amount and status. In Auto-Pilot mode, printing starts automatically after payment is confirmed. In Manual mode, press Print Now after you check the order. You can press Reject / Discard to remove an order you don't want to print.",
    qMl: '10. കസ്റ്റമർ ഓർഡർ നൽകുമ്പോൾ എന്ത് സംഭവിക്കും?',
    aMl: 'ഓർഡർ നിങ്ങളുടെ Live Print Queue-ൽ കാണാം. Auto-Pilot മോഡിൽ പേയ്‌മെന്റ് കഴിഞ്ഞാൽ തനിയെ പ്രിന്റ് ആകും. Manual മോഡിൽ ഓർഡർ പരിശോധിച്ച ശേഷം "Print Now" ക്ലിക്ക് ചെയ്യാം, അല്ലെങ്കിൽ ഒഴിവാക്കാൻ Reject ബട്ടൺ അമർത്താം.'
  },
  {
    id: 'q11',
    qEn: '11. How long are customer files kept?',
    aEn: "You choose how long customer files are kept: 1 hour, 4 hours, 12 hours or 24 hours. When that time ends, the files are removed automatically from the Shop Admin Dashboard and our database. You don't need to clear any storage yourself.",
    qMl: '11. ഉപഭോക്താക്കളുടെ ഫയലുകൾ എത്ര സമയം സൂക്ഷിക്കും?',
    aMl: '1 മണിക്കൂർ, 4 മണിക്കൂർ, 12 മണിക്കൂർ, അല്ലെങ്കിൽ 24 മണിക്കൂർ എന്നിങ്ങനെ നിങ്ങൾ തിരഞ്ഞെടുക്കുന്ന സമയത്തിന് ശേഷം ഫയലുകൾ ഡാഷ്‌ബോർഡിൽ നിന്നും ഡാറ്റാബേസിൽ നിന്നും തനിയെ നീക്കം ചെയ്യപ്പെടും.'
  },
  {
    id: 'q12',
    qEn: '12. Who do I contact if I have a problem?',
    aEn: 'First check that the printer is on, has paper, is connected to the computer, and is selected in the dashboard, and that the internet is working. If the problem continues, switch to the "Live Chat (Super Admin)" tab above to contact RTS Support directly.',
    qMl: '12. എന്തെങ്കിലും പ്രശ്നമുണ്ടായാൽ ആരെ ബന്ധപ്പെടണം?',
    aMl: 'ആദ്യം പ്രിന്റർ ഓൺ ആണെന്നും പേപ്പർ ഉണ്ടെന്നും ഇന്റർനെറ്റ് പ്രവർത്തിക്കുന്നുണ്ടെന്നും ഉറപ്പാക്കുക. പ്രശ്നം തുടരുകയാണെങ്കിൽ മുകളിലുള്ള "Live Chat (Super Admin)" ടാബിൽ ക്ലിക്ക് ചെയ്ത് RTS Support-മായി നേരിട്ട് ചാറ്റ് ചെയ്യുക.'
  }
];

function generateStandeeToken(): string {
  return `qr_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

function sanitizeVendorIdInput(val: string): string {
  return val.toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 32);
}

const sortPricingRules = (rules: PricingRule[]) => {
  const paperOrder: Record<string, number> = { A4: 1, Letter: 2, Legal: 3 };
  return [...rules].sort((a, b) => {
    const pDiff = (paperOrder[a.paper_size] || 99) - (paperOrder[b.paper_size] || 99);
    if (pDiff !== 0) return pDiff;
    const dDiff = Number(a.is_double_sided) - Number(b.is_double_sided);
    if (dDiff !== 0) return dDiff;
    return Number(a.is_color) - Number(b.is_color);
  });
};

export default function AdminPage() {
  const { shopSlug } = useParams<{ shopSlug: string }>();
  const activeSlug = shopSlug || DEFAULT_SHOP_SLUG;

  const [shop, setShop] = useState<ShopData | null>(null);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [approvingIds, setApprovingIds] = useState<string[]>([]);
  const [pricing, setPricing] = useState<PricingRule[]>([]);
  const [savedRuleId, setSavedRuleId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [savePopup, setSavePopup] = useState<SaveResultPopup | null>(null);
  const [resettingDevice, setResettingDevice] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [requestingUnlock, setRequestingUnlock] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [isReconnecting, setIsReconnecting] = useState(false);

  // Voice Alerts (Premium Plan gated)
  const [voiceAlertsEnabled, setVoiceAlertsEnabled] = useState<boolean>(false);
  const [voiceAlertsLang, setVoiceAlertsLang] = useState<VoiceLang>('en');
  const [voicesReady, setVoicesReady] = useState<boolean>(false);
  const readyAnnouncedRef = useRef<Record<string, boolean>>({});

  // Global AutoPay toggle from site_announcements
  const [autopayEnabled, setAutopayEnabled] = useState<boolean>(false);
  const [useAutopayInUpgrade, setUseAutopayInUpgrade] = useState<boolean>(false);
  const [rbiMandateAccepted, setRbiMandateAccepted] = useState<boolean>(false);

  // Direct Print Kiosk (Premium staff-only PC upload via PrintStudioEngine)
  const [directPrintOpen, setDirectPrintOpen] = useState<boolean>(false);

  // Multi-Photo A4 Grid Modal (2, 4, 6, 8, or custom)
  const [photoGridOpen, setPhotoGridOpen] = useState<boolean>(false);

  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradePlans, setUpgradePlans] = useState<UpgradePlanOption[]>([
    {
      id: 'starter_monthly',
      plan_slug: 'starter_monthly',
      name: 'Starter Station',
      original_price: 299,
      offer_price: 199,
      billing_period: 'Monthly',
      days: 30,
      badge_text: 'POPULAR CHOICE',
      features: [
        '1 Counter Printer Connection',
        'QR Standee Generator',
        'Cash & Direct UPI Support',
        'Live Order Queue & Auto-Delete'
      ]
    },
    {
      id: 'starter_yearly',
      plan_slug: 'starter_yearly',
      name: 'Pro Digital Seva',
      original_price: 2999,
      offer_price: 1499,
      billing_period: 'Yearly',
      days: 365,
      badge_text: 'BEST VALUE (FLAT 40% OFF)',
      features: [
        'Multi-Printer Spooling (A4 + Photo Printer)',
        'ID Card (2-in-1) & Passport Photo (8 Pics)',
        'Anti-Spam Counter PIN & QR-Only Gate',
        'Priority Cloud Queuing & WhatsApp Support'
      ]
    }
  ]);
  const [selectedUpgradePlanSlug, setSelectedUpgradePlanSlug] = useState<string>('starter_monthly');
  const [upgradingSubscription, setUpgradingSubscription] = useState<boolean>(false);

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginId, setLoginId] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState('');

  const [showForgotBox, setShowForgotBox] = useState(false);
  const [forgotUserId, setForgotUserId] = useState('');
  const [sendingReset, setSendingReset] = useState(false);
  const [forgotStatusMsg, setForgotStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [upiId, setUpiId] = useState('');
  const [upiName, setUpiName] = useState('');
  const [installedPrinters, setInstalledPrinters] = useState<string[]>([]);
  const [targetPrinter, setTargetPrinter] = useState('');
  const [isCustomPrinter, setIsCustomPrinter] = useState(false);
  const [photoPrinter, setPhotoPrinter] = useState('');
  const [counterNotice, setCounterNotice] = useState('');
  const [isAccepting, setIsAccepting] = useState(true);
  const [isPinProtected, setIsPinProtected] = useState(false);
  const [counterPin, setCounterPin] = useState('1234');
  const [adminPin, setAdminPin] = useState('123456');
  const [autoPrintEnabled, setAutoPrintEnabled] = useState(true);
  const [autoDeleteHours, setAutoDeleteHours] = useState(24);

  const [activePaymentChannel, setActivePaymentChannel] = useState<ActivePaymentChannel>('cash');
  const [gatewayProvider, setGatewayProvider] = useState('cashfree');
  const [gatewayKeyId, setGatewayKeyId] = useState('');
  const [gatewayKeySecret, setGatewayKeySecret] = useState('');

  const [splitVendorStatus, setSplitVendorStatus] = useState<string>('none');
  const [cashfreeVendorId, setCashfreeVendorId] = useState<string>('');
  const [preferredVendorId, setPreferredVendorId] = useState<string>('');
  const [preferredSettlementCycle, setPreferredSettlementCycle] = useState<string>('T+1');
  const [vendorBusinessType, setVendorBusinessType] = useState<string>('Individual / Sole Proprietorship');
  const [vendorPan, setVendorPan] = useState<string>('');
  const [vendorGstin, setVendorGstin] = useState<string>('');
  const [vendorSettlementMethod, setVendorSettlementMethod] = useState<'bank' | 'upi'>('bank');
  const [bankAccountName, setBankAccountName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [vendorDocUrls, setVendorDocUrls] = useState<string[]>([]);
  const [vendorPolicyAccepted, setVendorPolicyAccepted] = useState(false);
  const [vendorPolicyAcceptedAt, setVendorPolicyAcceptedAt] = useState<string | null>(null);
  const [showPolicySummary, setShowPolicySummary] = useState(false);
  const [submittingVendorApplication, setSubmittingVendorApplication] = useState(false);

  const [dailyStatementEnabled, setDailyStatementEnabled] = useState(true);

  const [qrOnlyEnabled, setQrOnlyEnabled] = useState(false);
  const [scanSessionMinutes, setScanSessionMinutes] = useState<number>(10);
  const [qrScanToken, setQrScanToken] = useState<string>('');
  const [directLinkUntil, setDirectLinkUntil] = useState<string | null>(null);
  const [maxPagesPerSession, setMaxPagesPerSession] = useState<number>(50);
  const [maxCopiesPerSession, setMaxCopiesPerSession] = useState<number>(10);
  const [resettingQr, setResettingQr] = useState(false);

  const [idCardEnabled, setIdCardEnabled] = useState(true);
  const [passportEnabled, setPassportEnabled] = useState(true);
  const [halfA4Enabled, setHalfA4Enabled] = useState(true);
  const [scanPdfEnabled, setScanPdfEnabled] = useState(true);

  const [duplexSupported, setDuplexSupported] = useState(true);
  const [idCardBwPrice, setIdCardBwPrice] = useState<number>(5);
  const [idCardColorPrice, setIdCardColorPrice] = useState<number>(15);
  const [passportBwPrice, setPassportBwPrice] = useState<number>(20);
  const [passportColorPrice, setPassportColorPrice] = useState<number>(40);

  const [transactions, setTransactions] = useState<TransactionLedgerRow[]>([]);
  const [statementRange, setStatementRange] = useState<'today' | '7days' | '30days' | 'custom'>('today');
  const [statementChannelFilter, setStatementChannelFilter] = useState<'ALL' | 'EASY_SPLIT' | 'DIRECT_SHOP'>('ALL');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [sendingStatementEmail, setSendingStatementEmail] = useState(false);

  const [supportOpen, setSupportOpen] = useState(false);
  const [supportTab, setSupportTab] = useState<'faq' | 'livechat'>('faq');
  const [faqLang, setFaqLang] = useState<'en' | 'ml'>('en');
  const [selectedFaqId, setSelectedFaqId] = useState<string>('q1');

  const [chatTimeoutMinutes, setChatTimeoutMinutes] = useState<number>(10);
  const [shopChatSessionId, setShopChatSessionId] = useState<string | null>(null);
  const [shopChatStartedAt, setShopChatStartedAt] = useState<number | null>(null);
  const [startingShopChat, setStartingShopChat] = useState(false);
  const [shopChatInput, setShopChatInput] = useState('');
  const [sendingShopChat, setSendingShopChat] = useState(false);
  const [shopChatMessages, setShopChatMessages] = useState<SupportChatMessage[]>([]);
  const lastShopMsgCountRef = useRef<number>(0);
  const shopChatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const handleVoices = () => setVoicesReady(window.speechSynthesis.getVoices().length > 0);
    handleVoices();
    window.speechSynthesis.addEventListener('voiceschanged', handleVoices);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', handleVoices);
  }, []);

  const playReplyChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch {
      // Ignore audio block
    }
  };

  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const sessionKey = `rts_auth_${activeSlug}`;
    if (localStorage.getItem(sessionKey) === 'true') {
      setIsLoggedIn(true);
    }
    const savedChatId = sessionStorage.getItem(`rts_shop_chat_id_${activeSlug}`);
    const savedChatStart = sessionStorage.getItem(`rts_shop_chat_start_${activeSlug}`);
    if (savedChatId) setShopChatSessionId(savedChatId);
    if (savedChatStart) setShopChatStartedAt(Number(savedChatStart));
  }, [activeSlug]);

  const resetShopChatToFresh = () => {
    sessionStorage.removeItem(`rts_shop_chat_id_${activeSlug}`);
    sessionStorage.removeItem(`rts_shop_chat_start_${activeSlug}`);
    setShopChatSessionId(null);
    setShopChatStartedAt(null);
    setShopChatInput('');
    setShopChatMessages([]);
    lastShopMsgCountRef.current = 0;
  };

  const loadShopData = useCallback(async () => {
    try {
      const { data: shopRes, error: shopErr } = await supabase
        .from('shops')
        .select('*')
        .eq('slug', activeSlug)
        .single();

      if (shopErr || !shopRes) throw new Error('Shop not found');

      if (
        !shopRes.qr_only_enabled &&
        shopRes.direct_link_until &&
        new Date(shopRes.direct_link_until).getTime() <= Date.now()
      ) {
        try {
          await supabase
            .from('shops')
            .update({ qr_only_enabled: true, direct_link_until: null })
            .eq('id', shopRes.id);
          shopRes.qr_only_enabled = true;
          shopRes.direct_link_until = null;
        } catch {
          // Ignore if optional column not migrated yet
        }
      }

      const approvalDate = shopRes.approved_at
        ? new Date(shopRes.approved_at).getTime()
        : new Date(shopRes.created_at || Date.now()).getTime();
      const elapsedDays = Math.floor((Date.now() - approvalDate) / (1000 * 60 * 60 * 24));
      const remainingDays = Math.max(0, (shopRes.subscription_days || 7) - elapsedDays);

      if (remainingDays <= 0 && shopRes.is_accepting_orders) {
        await supabase
          .from('shops')
          .update({ is_accepting_orders: false })
          .eq('id', shopRes.id);
        shopRes.is_accepting_orders = false;
      }

      const retentionHours = shopRes.auto_delete_hours || 1;
      const expirationThreshold = new Date(Date.now() - retentionHours * 60 * 60 * 1000).toISOString();

      const { data: expiredOrders } = await supabase
        .from('print_orders')
        .select('id, file_url')
        .eq('shop_id', shopRes.id)
        .lt('created_at', expirationThreshold);

      if (expiredOrders && expiredOrders.length > 0) {
        const filePathsToRemove = expiredOrders
          .map((o) => o.file_url)
          .filter((url): url is string => Boolean(url));

        if (filePathsToRemove.length > 0) {
          await supabase.storage.from('print-files').remove(filePathsToRemove);
        }

        const idsToDelete = expiredOrders.map((o) => o.id);
        await supabase.from('print_orders').delete().in('id', idsToDelete);
      }

      const thirtyOneDaysAgo = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString();
      await supabase
        .from('shop_transactions')
        .delete()
        .eq('shop_id', shopRes.id)
        .lt('created_at', thirtyOneDaysAgo);

      setShop(shopRes);
      setShopName(shopRes.name || '');
      setPhone(shopRes.phone || '');
      setOwnerEmail(shopRes.owner_email || '');
      setUpiId(shopRes.upi_id || '');
      setUpiName(shopRes.upi_name || '');

      const planAllowsVoice = Boolean(shopRes.plan_voice_alerts_allowed ?? false);
      setVoiceAlertsEnabled(planAllowsVoice ? Boolean(shopRes.voice_alerts_enabled ?? false) : false);
      setVoiceAlertsLang(shopRes.voice_alerts_lang === 'ml' ? 'ml' : 'en');

      const syncedPrinters = Array.isArray(shopRes.available_printers)
        ? shopRes.available_printers.filter((p: any) => typeof p === 'string' && p.trim() !== '')
        : [];
      setInstalledPrinters(syncedPrinters);
      const printerOptions = Array.from(new Set([...syncedPrinters, ...COMMON_PRINTERS]));
      const savedPrinter = shopRes.target_printer_name || printerOptions[0] || 'Microsoft Print to PDF';
      setTargetPrinter(savedPrinter);
      setIsCustomPrinter(Boolean(savedPrinter && !printerOptions.includes(savedPrinter)));
      setPhotoPrinter(shopRes.photo_printer_name || '');

      setCounterNotice(shopRes.counter_notice || '');
      setIsAccepting(shopRes.is_accepting_orders ?? true);
      setIsPinProtected(
        shopRes.plan_pin_gate_allowed === false ? false : (shopRes.is_pin_protected ?? false)
      );
      setCounterPin(shopRes.counter_pin || '1234');
      setAdminPin(shopRes.admin_pin || '123456');
      setAutoPrintEnabled(shopRes.auto_print_enabled ?? true);
      setAutoDeleteHours(shopRes.auto_delete_hours || 24);

      setQrOnlyEnabled(Boolean(shopRes.qr_only_enabled));
      setScanSessionMinutes(
        [5, 10, 15, 20].includes(Number(shopRes.scan_session_minutes))
          ? Number(shopRes.scan_session_minutes)
          : 10
      );
      const existingToken =
        shopRes.qr_scan_token || localStorage.getItem(`rts_qr_token_${shopRes.id}`) || generateStandeeToken();
      setQrScanToken(existingToken);
      setDirectLinkUntil(shopRes.direct_link_until || null);
      setMaxPagesPerSession(Number(shopRes.max_pages_per_session || 50));
      setMaxCopiesPerSession(Number(shopRes.max_copies_per_session || 10));

      const planAllowsId = shopRes.plan_id_card_allowed !== false;
      const planAllowsPassport = shopRes.plan_passport_allowed !== false;
      const planAllowsHalfA4 = shopRes.plan_half_a4_allowed !== false;
      const planAllowsScan = shopRes.plan_scan_pdf_allowed !== false;
      const planAllowsDuplex = shopRes.plan_duplex_allowed !== false;
      const planAllowsSelfPg = shopRes.plan_self_pg_allowed !== false;

      setIdCardEnabled(planAllowsId ? (shopRes.id_card_enabled ?? true) : false);
      setPassportEnabled(planAllowsPassport ? (shopRes.passport_enabled ?? true) : false);
      setHalfA4Enabled(planAllowsHalfA4 ? (shopRes.half_a4_enabled ?? true) : false);
      setScanPdfEnabled(planAllowsScan ? (shopRes.scan_pdf_enabled ?? true) : false);

      const vStatus = shopRes.split_vendor_status || 'none';
      const defaultVendorId = sanitizeVendorIdInput(`RTS_SHOP_${shopRes.pairing_code || shopRes.slug}`);
      setSplitVendorStatus(vStatus);
      setCashfreeVendorId(shopRes.cashfree_vendor_id || '');
      setPreferredVendorId(shopRes.cashfree_vendor_id || defaultVendorId);
      setVendorBusinessType(shopRes.vendor_business_type || 'Individual / Sole Proprietorship');
      setVendorPan(shopRes.vendor_pan || '');
      setVendorGstin(shopRes.vendor_gstin || '');
      setVendorSettlementMethod(shopRes.vendor_settlement_method === 'upi' ? 'upi' : 'bank');
      setVendorDocUrls(Array.isArray(shopRes.vendor_doc_urls) ? shopRes.vendor_doc_urls : []);
      setVendorPolicyAccepted(Boolean(shopRes.vendor_policy_accepted));
      setVendorPolicyAcceptedAt(shopRes.vendor_policy_accepted_at || null);

      setGatewayProvider(shopRes.gateway_provider || 'cashfree');
      setGatewayKeyId(shopRes.gateway_key_id || '');
      setGatewayKeySecret(shopRes.gateway_key_secret || '');
      setBankAccountName(shopRes.bank_account_name || shopRes.upi_name || '');
      setBankAccountNumber(shopRes.bank_account_number || '');
      setBankIfsc(shopRes.bank_ifsc || '');
      setDailyStatementEnabled(shopRes.daily_statement_enabled ?? true);

      if (shopRes.split_payment_enabled && vStatus === 'approved') {
        setActivePaymentChannel('easy_split');
      } else if (planAllowsSelfPg && shopRes.gateway_enabled) {
        setActivePaymentChannel('own_gateway');
      } else if (shopRes.require_payment) {
        setActivePaymentChannel('upi_qr');
      } else {
        setActivePaymentChannel('cash');
      }

      setDuplexSupported(planAllowsDuplex ? (shopRes.duplex_supported ?? true) : false);
      setIdCardBwPrice(Number(shopRes.id_card_bw_price ?? 5));
      setIdCardColorPrice(Number(shopRes.id_card_color_price ?? 15));
      setPassportBwPrice(Number(shopRes.passport_bw_price ?? 20));
      setPassportColorPrice(Number(shopRes.passport_color_price ?? 40));

      const { data: ordersRes } = await supabase
        .from('print_orders')
        .select('*')
        .eq('shop_id', shopRes.id)
        .order('created_at', { ascending: false })
        .limit(30);

      if (ordersRes) {
        setOrders(ordersRes);
        const canSpeak = isLoggedIn && planAllowsVoice && Boolean(shopRes.voice_alerts_enabled);
        const lang: VoiceLang = shopRes.voice_alerts_lang === 'ml' ? 'ml' : 'en';
        for (const row of ordersRes) {
          if (canSpeak && row.status === 'completed' && !readyAnnouncedRef.current[row.id]) {
            readyAnnouncedRef.current[row.id] = true;
            speakShopVoice(
              `Your print is ready. Please collect order ${row.order_number} from the counter.`,
              `നിങ്ങളുടെ പ്രിന്റ് തയ്യാറാണ്. ഓർഡർ ${row.order_number} കൗണ്ടറിൽ നിന്ന് എടുക്കുക.`,
              lang
            );
          }
        }
      }

      const { data: txRes } = await supabase
        .from('shop_transactions')
        .select('*')
        .eq('shop_id', shopRes.id)
        .order('created_at', { ascending: false })
        .limit(500);

      if (txRes && txRes.length > 0) {
        setTransactions(txRes as TransactionLedgerRow[]);
      } else if (ordersRes) {
        const fallbackTx: TransactionLedgerRow[] = ordersRes.map((o: any) => ({
          id: o.id,
          order_number: o.order_number,
          amount: Number(o.total_amount || 0),
          payment_mode: o.payment_ref === 'CASH_AT_COUNTER' ? 'CASH' : 'UPI / GATEWAY',
          collection_type: shopRes.split_payment_enabled ? 'SPLIT_SETTLEMENT' : 'DIRECT_SHOP',
          payment_ref: o.payment_ref || 'DIRECT',
          status: o.status,
          created_at: o.created_at
        }));
        setTransactions(fallbackTx);
      }

      const { data: pricingRes } = await supabase
        .from('pricing_rules')
        .select('*')
        .eq('shop_id', shopRes.id);

      const standardRules = [
        { paper_size: 'A4', is_color: false, is_double_sided: false, price_per_page: 2.0 },
        { paper_size: 'A4', is_color: false, is_double_sided: true, price_per_page: 3.5 },
        { paper_size: 'A4', is_color: true, is_double_sided: false, price_per_page: 10.0 },
        { paper_size: 'A4', is_color: true, is_double_sided: true, price_per_page: 18.0 },
        { paper_size: 'Letter', is_color: false, is_double_sided: false, price_per_page: 2.0 },
        { paper_size: 'Legal', is_color: false, is_double_sided: false, price_per_page: 3.0 }
      ];

      const existing = pricingRes || [];
      const missingRules = standardRules.filter(
        (std) =>
          !existing.some(
            (ex: any) =>
              ex.paper_size === std.paper_size &&
              ex.is_color === std.is_color &&
              ex.is_double_sided === std.is_double_sided
          )
      );

      if (missingRules.length > 0) {
        await supabase.from('pricing_rules').insert(
          missingRules.map((r) => ({ ...r, shop_id: shopRes.id }))
        );
        const { data: updatedPricing } = await supabase
          .from('pricing_rules')
          .select('*')
          .eq('shop_id', shopRes.id);
        if (updatedPricing) setPricing(sortPricingRules(updatedPricing));
      } else {
        setPricing(sortPricingRules(existing));
      }

      const { data: plansData } = await supabase
        .from('platform_plans')
        .select('*')
        .eq('is_active', true)
        .order('original_price', { ascending: true });

      if (plansData && plansData.length > 0) {
        const mappedPlans: UpgradePlanOption[] = plansData.map((p: any) => {
          const isYearly = String(p.billing_period || '').toLowerCase().includes('year');
          const slug = isYearly ? 'starter_yearly' : 'starter_monthly';
          return {
            id: p.id,
            plan_slug: slug,
            name: p.name || (isYearly ? 'Pro Digital Seva' : 'Starter Station'),
            original_price: Number(p.original_price || (isYearly ? 2999 : 299)),
            offer_price: Number(p.offer_price || (isYearly ? 1499 : 199)),
            billing_period: isYearly ? 'Yearly' : 'Monthly',
            days: isYearly ? 365 : 30,
            badge_text: p.badge_text || (isYearly ? 'BEST VALUE' : 'POPULAR CHOICE'),
            features:
              Array.isArray(p.features) && p.features.length > 0
                ? p.features
                : isYearly
                ? [
                    'Multi-Printer Spooling (A4 + Photo Printer)',
                    'ID Card (2-in-1) & Passport Photo (8 Pics)',
                    'Double-Sided (Duplex) Front & Back Print',
                    'Anti-Spam Counter PIN & QR-Only Gate'
                  ]
                : [
                    '1 Counter Printer Connection',
                    'QR Standee Generator',
                    'Cash & Direct UPI Support',
                    'Live Order Queue & Auto-Delete'
                  ]
          };
        });
        setUpgradePlans(mappedPlans);
        setSelectedUpgradePlanSlug(mappedPlans[0].plan_slug);
      }

      const { data: announceData } = await supabase
        .from('site_announcements')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (announceData) {
        if (announceData.chat_timeout_minutes) {
          setChatTimeoutMinutes(Number(announceData.chat_timeout_minutes));
        }
        const globalAp = Boolean(announceData.autopay_enabled);
        setAutopayEnabled(globalAp);
        setUseAutopayInUpgrade(globalAp && shopRes.autopay_allowed !== false);
      }
    } catch (err) {
      console.error('Failed to load shop admin:', err);
    } finally {
      setLoading(false);
    }
  }, [activeSlug, isLoggedIn]);

  useEffect(() => {
    loadShopData();

    const handleTabWake = () => {
      if (document.visibilityState === 'visible') {
        setIsReconnecting(true);
        loadShopData().finally(() => setIsReconnecting(false));
      }
    };
    window.addEventListener('focus', handleTabWake);
    document.addEventListener('visibilitychange', handleTabWake);
    return () => {
      window.removeEventListener('focus', handleTabWake);
      document.removeEventListener('visibilitychange', handleTabWake);
    };
  }, [loadShopData]);

  useEffect(() => {
    if (!shop?.id) return;
    const channel = supabase
      .channel(`admin-queue-${shop.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'print_orders', filter: `shop_id=eq.${shop.id}` },
        () => loadShopData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shop_transactions', filter: `shop_id=eq.${shop.id}` },
        () => loadShopData()
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'shops', filter: `id=eq.${shop.id}` },
        (payload: any) => {
          if (payload?.new) {
            setShop((prev) => (prev ? { ...prev, ...payload.new } : payload.new));
          }
        }
      )
      .subscribe((status) => {
        setIsReconnecting(status === 'CHANNEL_ERROR' || status === 'TIMED_OUT');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [shop?.id, loadShopData]);

  const digestRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    if (!shopChatSessionId || !shopChatStartedAt) return;
    const timeoutMs = (chatTimeoutMinutes || 10) * 60 * 1000;

    const checkExpiry = () => {
      if (Date.now() - shopChatStartedAt >= timeoutMs) {
        resetShopChatToFresh();
      }
    };

    checkExpiry();
    const timer = setInterval(checkExpiry, 5000);
    return () => clearInterval(timer);
  }, [shopChatSessionId, shopChatStartedAt, chatTimeoutMinutes]);

  useEffect(() => {
    if (!shopChatSessionId) return;

    async function fetchShopChat() {
      const { data, error } = await supabase
        .from('support_chats')
        .select('*')
        .eq('id', shopChatSessionId)
        .maybeSingle();

      if (error || !data) {
        resetShopChatToFresh();
        return;
      }

      if (Array.isArray(data.messages)) {
        if (data.messages.length > lastShopMsgCountRef.current) {
          const newest = data.messages[data.messages.length - 1];
          if (newest?.sender === 'admin') {
            playReplyChime();
          }
        }
        lastShopMsgCountRef.current = data.messages.length;
        setShopChatMessages(data.messages);
      }
    }

    fetchShopChat();
    const poll = setInterval(fetchShopChat, 3000);

    const chatSub = supabase
      .channel(`shop-admin-support-${shopChatSessionId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'support_chats', filter: `id=eq.${shopChatSessionId}` },
        () => fetchShopChat()
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'support_chats', filter: `id=eq.${shopChatSessionId}` },
        () => resetShopChatToFresh()
      )
      .subscribe();

    return () => {
      clearInterval(poll);
      supabase.removeChannel(chatSub);
    };
  }, [shopChatSessionId]);

  useEffect(() => {
    shopChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [shopChatMessages, supportOpen, supportTab]);

  const handleSubmitVendorOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop) return;

    if (!vendorPolicyAccepted) {
      alert('Please read and tick the Vendor Terms, Settlement & Refund Policy checkbox before submitting.');
      return;
    }

    if (vendorSettlementMethod === 'bank') {
      if (!bankAccountName.trim() || !bankAccountNumber.trim() || !bankIfsc.trim()) {
        alert('Please enter Account Holder Name, Bank Account Number, and IFSC Code.');
        return;
      }
    } else if (!upiId.trim()) {
      alert('Please enter your verified UPI ID for Easy Split settlements.');
      return;
    }

    const wasAlreadyApproved = shop.split_vendor_status === 'approved';
    const bankOrUpiChanged =
      (shop.vendor_settlement_method || 'bank') !== vendorSettlementMethod ||
      (shop.bank_account_name || '').trim() !== bankAccountName.trim() ||
      (shop.bank_account_number || '').trim() !== bankAccountNumber.trim() ||
      (shop.bank_ifsc || '').toUpperCase().trim() !== bankIfsc.toUpperCase().trim() ||
      (shop.upi_id || '').trim() !== upiId.trim();

    if (
      wasAlreadyApproved &&
      bankOrUpiChanged &&
      !window.confirm(
        'Changing your settlement bank account or UPI ID will pause Easy Split payouts until Super Admin updates your Cashfree vendor profile and re-verifies it. Continue?'
      )
    ) {
      return;
    }

    setSubmittingVendorApplication(true);
    try {
      const acceptedTimestamp = new Date().toISOString();
      const nextVendorStatus =
        wasAlreadyApproved && !bankOrUpiChanged ? 'approved' : 'pending';
      const nextSplitEnabled =
        nextVendorStatus === 'approved' ? Boolean(shop.split_payment_enabled) : false;

      const cleanPreferredVendorId =
        sanitizeVendorIdInput(preferredVendorId) ||
        sanitizeVendorIdInput(`RTS_SHOP_${shop.pairing_code || shop.slug}`);

      const { error } = await supabase
        .from('shops')
        .update({
          name: shopName.trim() || shop.name,
          phone: phone.trim() || shop.phone,
          owner_email: ownerEmail.trim() || shop.owner_email,
          upi_id: upiId.trim() || null,
          upi_name: upiName.trim() || bankAccountName.trim() || null,
          bank_account_name: bankAccountName.trim() || null,
          bank_account_number: bankAccountNumber.trim() || null,
          bank_ifsc: bankIfsc.toUpperCase().trim() || null,
          split_payment_enabled: nextSplitEnabled,
          split_vendor_status: nextVendorStatus,
          cashfree_vendor_id: shop.cashfree_vendor_id || cleanPreferredVendorId,
          vendor_business_type: vendorBusinessType,
          vendor_pan: vendorPan.toUpperCase().trim() || null,
          vendor_gstin: vendorGstin.toUpperCase().trim() || null,
          vendor_settlement_method: vendorSettlementMethod,
          vendor_doc_urls: vendorDocUrls,
          vendor_policy_accepted: true,
          vendor_policy_accepted_at: acceptedTimestamp
        })
        .eq('id', shop.id);

      if (error) throw error;

      fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'vendor_onboarding_alert',
          shopName: shopName.trim() || shop.name,
          pairingCode: shop.pairing_code,
          preferredVendorId: shop.cashfree_vendor_id || cleanPreferredVendorId,
          settlementCycle: preferredSettlementCycle,
          isBankUpdate: wasAlreadyApproved && bankOrUpiChanged,
          businessType: vendorBusinessType,
          settlementMethod: vendorSettlementMethod,
          phone: phone.trim() || shop.phone || '',
          email: ownerEmail.trim() || shop.owner_email || '',
          acceptedAt: acceptedTimestamp
        })
      });

      setSplitVendorStatus(nextVendorStatus);
      setVendorPolicyAcceptedAt(acceptedTimestamp);
      if (nextVendorStatus === 'pending' && activePaymentChannel === 'easy_split') {
        setActivePaymentChannel('cash');
      }

      alert(
        wasAlreadyApproved && bankOrUpiChanged
          ? '🔄 Updated Bank/UPI Details Submitted for Re-Verification!\n\nEasy Split is temporarily paused while Super Admin updates your Cashfree vendor account and re-approves it.'
          : '✅ Easy Split Vendor Application Submitted!\n\nYour details and policy consent are saved. Once Super Admin verifies and links your Cashfree Vendor ID, you can toggle Easy Split ON or OFF anytime.'
      );
      await loadShopData();
    } catch (err: any) {
      alert('Failed to submit Easy Split onboarding: ' + (err?.message || 'Please check database migration.'));
    } finally {
      setSubmittingVendorApplication(false);
    }
  };

  const handleProceedUpgradePayment = async () => {
    if (!shop) return;
    const chosenPlan =
      upgradePlans.find((p) => p.plan_slug === selectedUpgradePlanSlug) || upgradePlans[0];
    if (!chosenPlan) return;

    const canUseAutopay =
      autopayEnabled && shop.autopay_allowed !== false && useAutopayInUpgrade;

    if (canUseAutopay && !rbiMandateAccepted) {
      alert('Please confirm the RBI e-Mandate disclosure checkbox before enabling UPI AutoPay.');
      return;
    }

    setUpgradingSubscription(true);
    try {
      const activateShopAfterUpgrade = async (
        paymentRef: string,
        extraPatch: Record<string, any> = {}
      ) => {
        const isYearlyOrPro =
          chosenPlan.plan_slug.includes('year') ||
          chosenPlan.days >= 365 ||
          chosenPlan.offer_price >= 999;

        const { error: updateErr } = await supabase
          .from('shops')
          .update({
            subscription_status: 'active',
            selected_plan: chosenPlan.plan_slug,
            subscription_days: chosenPlan.days,
            approved_at: new Date().toISOString(),
            is_accepting_orders: true,
            last_paid_at: new Date().toISOString(),
            last_paid_amount: chosenPlan.offer_price,
            ...extraPatch
          })
          .eq('id', shop.id);

        if (updateErr) throw updateErr;

        try {
          await supabase
            .from('shops')
            .update({
              plan_id_card_allowed: isYearlyOrPro,
              plan_passport_allowed: isYearlyOrPro,
              plan_scan_pdf_allowed: true,
              plan_duplex_allowed: true,
              plan_half_a4_allowed: true,
              plan_self_pg_allowed: isYearlyOrPro,
              plan_pin_gate_allowed: true,
              plan_direct_print_allowed: isYearlyOrPro,
              plan_voice_alerts_allowed: isYearlyOrPro
            })
            .eq('id', shop.id);
        } catch {
          // Ignore if optional columns not migrated yet
        }

        if (shop.owner_email) {
          fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'approve',
              email: shop.owner_email,
              shopName: shop.name,
              slug: shop.slug,
              pairingCode: shop.pairing_code,
              selectedPlan: `${chosenPlan.name} (${paymentRef})`
            })
          });
        }

        setShowUpgradeModal(false);
        await loadShopData();
        alert(
          `🎉 Subscription Activated!\n\nYour shop "${shop.name}" is now ACTIVE for ${chosenPlan.days} days (${chosenPlan.name}).`
        );
      };

      // A. Cashfree Subscriptions UPI AutoPay Mandate Flow
      if (canUseAutopay) {
        const { data: mandateData, error: mandateErr } = await supabase.functions.invoke(
          'shop-gateway-checkout',
          {
            body: {
              action: 'create_subscription_mandate',
              amount: chosenPlan.offer_price,
              planSlug: chosenPlan.plan_slug,
              billingPeriod: chosenPlan.billing_period,
              shopId: shop.id,
              shopSlug: shop.slug,
              businessName: shop.name,
              customerName: shop.upi_name || shop.name,
              customerPhone: shop.phone || '9999999999',
              customerEmail: shop.owner_email || 'info@rtsdigitalseva.online',
              returnUrl: window.location.href
            }
          }
        );

        if (mandateErr || !mandateData?.subscriptionId) {
          throw new Error(
            mandateData?.error || mandateErr?.message || 'Failed to create Cashfree AutoPay mandate.'
          );
        }

        if (mandateData.authorizationLink && String(mandateData.authorizationLink).startsWith('http')) {
          window.open(String(mandateData.authorizationLink), '_blank', 'noopener,noreferrer');
        }

        const nextBillingIso = new Date(Date.now() + chosenPlan.days * 86400 * 1000).toISOString();
        await activateShopAfterUpgrade(`AUTOPAY_${mandateData.subscriptionId}`, {
          cashfree_subscription_id: mandateData.subscriptionId,
          autopay_allowed: true,
          autopay_status: 'pending',
          next_billing_at: nextBillingIso
        });
        return;
      }

      // B. Existing One-Time Payment Gateway Flow
      const { data: orderData, error: orderErr } = await supabase.functions.invoke(
        'shop-gateway-checkout',
        {
          body: {
            action: 'create_subscription_order',
            amount: chosenPlan.offer_price,
            planSlug: chosenPlan.plan_slug,
            shopId: shop.id,
            businessName: shop.name,
            customerName: shop.upi_name || shop.name,
            customerPhone: shop.phone || '9999999999',
            customerEmail: shop.owner_email || 'info@rtsdigitalseva.online'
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
          throw new Error(`Payment status: ${lastStatus}. Subscription not renewed.`);
        }

        await activateShopAfterUpgrade(`CF_${orderData.orderId}`);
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
            description: `${shop.name} — ${chosenPlan.name} Renewal`,
            prefill: {
              name: shop.upi_name || shop.name,
              email: shop.owner_email || '',
              contact: shop.phone || ''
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
                await activateShopAfterUpgrade(`RZP_${response.razorpay_payment_id}`);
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
      alert(err?.message || 'Subscription upgrade failed. Please try again.');
    } finally {
      setUpgradingSubscription(false);
    }
  };
  // ======================== END OF PART 1 OF 2 ========================
  // ======================== AdminPage.tsx — PART 2 OF 2 ========================
  const handleToggleQrOnlyMode = () => {
    const nextQrOnly = !qrOnlyEnabled;
    setQrOnlyEnabled(nextQrOnly);
    if (!nextQrOnly) {
      setDirectLinkUntil(new Date(Date.now() + 30 * 60 * 1000).toISOString());
    } else {
      setDirectLinkUntil(null);
    }
  };

  const handleResetPairedDevice = async () => {
    if (!shop) return;
    if (
      !window.confirm(
        'Disconnect the currently paired PC/laptop?\n\nThis clears the active device lock so you can pair a new shop PC with your 6-digit code.'
      )
    ) {
      return;
    }

    setResettingDevice(true);
    try {
      const { error } = await supabase
        .from('shops')
        .update({
          active_agent_device_id: null,
          active_agent_device_name: null
        })
        .eq('id', shop.id);

      if (error) throw error;

      setSavePopup({
        type: 'success',
        title: 'Paired PC Disconnected',
        changes: [
          'Cleared active PC/laptop lock for this shop code.',
          'You can now enter your 6-digit code on the new PC.'
        ]
      });
      await loadShopData();
    } catch (err: any) {
      setSavePopup({
        type: 'error',
        title: 'Could Not Disconnect PC',
        changes: [],
        errorMessage:
          err?.message || 'Optional device lock columns may not be added to Supabase yet.'
      });
    } finally {
      setResettingDevice(false);
    }
  };

  const handleResetStandeeQr = async () => {
    if (!shop) return;
    if (
      !window.confirm(
        'Reset Counter QR Code?\n\nThis will immediately cancel the old QR standee and close all open customer upload sessions. You will need to print the new Counter Standee.'
      )
    ) {
      return;
    }

    setResettingQr(true);
    try {
      const freshToken = generateStandeeToken();
      setQrScanToken(freshToken);
      localStorage.setItem(`rts_qr_token_${shop.id}`, freshToken);

      try {
        await supabase
          .from('shops')
          .update({ qr_scan_token: freshToken })
          .eq('id', shop.id);
      } catch {
        // Ignore if optional column not migrated yet
      }

      try {
        await supabase
          .from('scan_sessions')
          .update({ status: 'revoked' })
          .eq('shop_id', shop.id)
          .eq('status', 'active');
      } catch {
        // Ignore if scan_sessions table not migrated yet
      }

      setSavePopup({
        type: 'success',
        title: 'Counter QR Code Reset',
        changes: [
          'Generated a fresh Counter Standee QR token.',
          'Closed all previous active scan sessions.',
          'Click "Print Counter Standee" to print the new QR.'
        ]
      });
    } finally {
      setResettingQr(false);
    }
  };

  const handleStartShopLiveChat = async () => {
    if (!shop) return;
    setStartingShopChat(true);

    try {
      const startTimestamp = Date.now();
      const displayShopLabel = `[SHOP: ${shop.pairing_code || shop.slug}] ${shop.name}`;
      const shopPhone = shop.phone || 'No Phone';
      const shopEmail = shop.owner_email || 'info@rtsdigitalseva.online';

      const initialMsgs: SupportChatMessage[] = [
        {
          id: `sys-${startTimestamp}`,
          sender: 'bot',
          text: faqLang === 'en'
            ? `✅ Connected to RTS Super Admin! Hello ${shop.name} (Code: ${shop.pairing_code}), type your question below and Super Admin will reply here live.`
            : `✅ RTS Super Admin-മായി കണക്റ്റ് ചെയ്തു! നമസ്കാരം ${shop.name} (Code: ${shop.pairing_code}), നിങ്ങളുടെ സന്ദേശം താഴെ ടൈപ്പ് ചെയ്യുക.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ];

      const { data: newChat, error } = await supabase
        .from('support_chats')
        .insert([
          {
            customer_name: displayShopLabel,
            customer_phone: shopPhone,
            customer_email: shopEmail,
            messages: initialMsgs,
            status: 'active',
            unread_admin: true
          }
        ])
        .select()
        .single();

      if (error) throw error;

      sessionStorage.setItem(`rts_shop_chat_id_${activeSlug}`, newChat.id);
      sessionStorage.setItem(`rts_shop_chat_start_${activeSlug}`, String(startTimestamp));

      setShopChatSessionId(newChat.id);
      setShopChatStartedAt(startTimestamp);
      setShopChatMessages(initialMsgs);
      lastShopMsgCountRef.current = initialMsgs.length;

      fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'live_chat_alert',
          customerName: displayShopLabel,
          customerPhone: shopPhone,
          customerEmail: shopEmail,
          message: `Shop Admin (${shop.name} - Pairing Code: ${shop.pairing_code}) just connected to Live Support Chat!`
        })
      });
    } catch (err: any) {
      alert('Could not start live chat: ' + (err.message || 'Check connection'));
    } finally {
      setStartingShopChat(false);
    }
  };

  const handleSendShopLiveMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = shopChatInput.trim();
    if (!trimmed || !shopChatSessionId) return;

    if (shopChatStartedAt && Date.now() - shopChatStartedAt >= (chatTimeoutMinutes || 10) * 60 * 1000) {
      resetShopChatToFresh();
      return;
    }

    setSendingShopChat(true);
    setShopChatInput('');

    try {
      const { data: currentRow } = await supabase
        .from('support_chats')
        .select('messages')
        .eq('id', shopChatSessionId)
        .maybeSingle();

      const baseMsgs = Array.isArray(currentRow?.messages) ? currentRow.messages : shopChatMessages;

      const newMsg: SupportChatMessage = {
        id: `u-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      const updated = [...baseMsgs, newMsg];
      setShopChatMessages(updated);
      lastShopMsgCountRef.current = updated.length;

      await supabase
        .from('support_chats')
        .update({
          messages: updated,
          unread_admin: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', shopChatSessionId);
    } catch (err) {
      console.error('Failed to send shop chat message:', err);
    } finally {
      setSendingShopChat(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop) return;

    const { data: freshShop } = await supabase
      .from('shops')
      .select('*')
      .eq('id', shop.id)
      .single();

    const currentShop = freshShop || shop;
    const validId = (currentShop.admin_username || currentShop.slug || '').toLowerCase().trim();
    const validSlug = (currentShop.slug || '').toLowerCase().trim();
    const validPhone = (currentShop.phone || '').trim();
    const enteredId = loginId.toLowerCase().trim();
    const validPin = (currentShop.admin_pin || '123456').trim();

    if (
      (enteredId === validId || enteredId === validSlug || enteredId === validPhone) &&
      loginPin.trim() === validPin
    ) {
      setShop(currentShop);
      setAdminPin(validPin);
      setIsLoggedIn(true);
      localStorage.setItem(`rts_auth_${activeSlug}`, 'true');
      setLoginError('');
      if (currentShop.plan_voice_alerts_allowed && currentShop.voice_alerts_enabled) {
        const lang: VoiceLang = currentShop.voice_alerts_lang === 'ml' ? 'ml' : 'en';
        speakShopVoice(
          `Welcome to ${currentShop.name} counter dashboard.`,
          `${currentShop.name} കൗണ്ടർ ഡാഷ്‌ബോർഡിലേക്ക് സ്വാഗതം.`,
          lang
        );
      }
    } else {
      setLoginError('Invalid User ID or 6-digit PIN');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(`rts_auth_${activeSlug}`);
    setIsLoggedIn(false);
  };

  const handleSendResetPinEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop) return;

    const enteredUser = forgotUserId.toLowerCase().trim();
    const validUsername = (shop.admin_username || '').toLowerCase().trim();
    const validSlug = (shop.slug || '').toLowerCase().trim();
    const validName = (shop.name || '').toLowerCase().trim();
    const validPhone = (shop.phone || '').trim();

    if (!enteredUser) {
      setForgotStatusMsg({ type: 'error', text: 'Please enter your Shop ID / User ID (e.g. ramu).' });
      return;
    }

    if (
      enteredUser !== validUsername &&
      enteredUser !== validSlug &&
      enteredUser !== validName &&
      enteredUser !== validPhone
    ) {
      setForgotStatusMsg({
        type: 'error',
        text: `User ID "${forgotUserId}" does not match this shop. Try "${shop.admin_username || shop.slug}".`
      });
      return;
    }

    if (!shop.owner_email) {
      setForgotStatusMsg({
        type: 'error',
        text: 'No owner email is registered for this shop. Please contact RTS Support (info@rtsdigitalseva.online).'
      });
      return;
    }

    setSendingReset(true);
    setForgotStatusMsg(null);

    try {
      const newSixDigitPin = Math.floor(100000 + Math.random() * 900000).toString();

      const { error: updateErr } = await supabase
        .from('shops')
        .update({ admin_pin: newSixDigitPin })
        .eq('id', shop.id);

      if (updateErr) throw updateErr;

      setAdminPin(newSixDigitPin);
      setShop({ ...shop, admin_pin: newSixDigitPin });

      await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset_pin',
          email: shop.owner_email,
          shopName: shop.name,
          userId: shop.admin_username || shop.slug,
          newPin: newSixDigitPin,
          slug: shop.slug
        })
      });

      const maskedEmail = shop.owner_email.replace(/(.{2})(.*)(?=@)/, '$1***');
      setForgotStatusMsg({
        type: 'success',
        text: `✅ A new 6-digit Admin PIN has been sent to your registered email (${maskedEmail}). Enter it above to sign in!`
      });
      setLoginId(shop.admin_username || shop.slug);
    } catch (err: any) {
      setForgotStatusMsg({
        type: 'error',
        text: 'Failed to reset PIN: ' + (err.message || 'Please try again.')
      });
    } finally {
      setSendingReset(false);
    }
  };

  const handleDownloadSetup = async () => {
    if (!shop) return;
    const used = shop.download_count || 0;
    const max = shop.max_downloads || 3;
    const allowed = shop.download_allowed ?? true;

    if (!allowed || used >= max) {
      alert(`Download limit reached (${used}/${max}) or paused by Super Admin. Please click "Request Re-Download Approval" below.`);
      return;
    }

    setDownloading(true);
    try {
      const newCount = used + 1;
      const stillAllowed = newCount < max;

      const { error } = await supabase
        .from('shops')
        .update({
          download_count: newCount,
          download_allowed: stillAllowed,
          download_requested: false
        })
        .eq('id', shop.id);

      if (error) throw error;

      window.open(AGENT_DOWNLOAD_URL, '_blank');
      await loadShopData();
    } catch (err: any) {
      alert('Failed to process download: ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  const handleRequestDownloadUnlock = async () => {
    if (!shop) return;
    setRequestingUnlock(true);
    try {
      const { error } = await supabase
        .from('shops')
        .update({ download_requested: true })
        .eq('id', shop.id);

      if (error) throw error;
      alert(`Re-download request for Shop Code (${shop.pairing_code}) sent to Super Admin!`);
      await loadShopData();
    } catch (err: any) {
      alert('Failed to send unlock request: ' + err.message);
    } finally {
      setRequestingUnlock(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop) return;

    const effectiveSelfPg = shop.plan_self_pg_allowed === false ? false : activePaymentChannel === 'own_gateway';
    const isEasySplitApproved = splitVendorStatus === 'approved' && Boolean(cashfreeVendorId.trim());
    const effectiveEasySplit = activePaymentChannel === 'easy_split' && isEasySplitApproved;
    const effectiveUpiQr = activePaymentChannel === 'upi_qr';

    if (activePaymentChannel === 'easy_split' && !isEasySplitApproved) {
      setSavePopup({
        type: 'error',
        title: 'Easy Split Not Approved Yet',
        changes: [],
        errorMessage: 'Easy Split can be turned ON only after Super Admin approves your vendor onboarding and links your Cashfree Vendor ID.'
      });
      return;
    }

    if (effectiveUpiQr && !upiId.trim()) {
      setSavePopup({
        type: 'error',
        title: 'Missing Shop UPI ID',
        changes: [],
        errorMessage: 'Please enter your Shop UPI ID to activate Shop Direct UPI QR payment.'
      });
      return;
    }

    if (effectiveSelfPg && !gatewayKeyId.trim()) {
      setSavePopup({
        type: 'error',
        title: 'Missing Gateway Key ID',
        changes: [],
        errorMessage: 'Please enter your Individual Payment Gateway Key ID / App ID.'
      });
      return;
    }

    setSaving(true);
    try {
      const cleanAdminPin = adminPin.trim() || '123456';
      const trimmedSecret = gatewayKeySecret.trim();
      const counterPinChanged = counterPin.trim() !== (shop.counter_pin || '1234');

      if (trimmedSecret !== '' || counterPinChanged) {
        await supabase.functions.invoke('shop-gateway-checkout', {
          body: {
            action: 'save_shop_secrets',
            shopId: shop.id,
            adminPin: cleanAdminPin,
            ...(trimmedSecret !== '' ? { gatewayKeySecret: trimmedSecret } : {}),
            counterPin: counterPin.trim() || '1234',
          },
        });
      }

      const effectiveDuplex = shop.plan_duplex_allowed === false ? false : duplexSupported;
      const effectivePinGate = shop.plan_pin_gate_allowed === false ? false : isPinProtected;
      const effectiveVoiceEnabled = shop.plan_voice_alerts_allowed === false ? false : voiceAlertsEnabled;
      const cleanPrimaryPrinter = targetPrinter.trim() || 'Microsoft Print to PDF';
      const cleanPhotoPrinter = photoPrinter.trim() || '';

      // Track what actually changed for the confirmation popup
      const changes: string[] = [];
      if (shopName !== (shop.name || '')) changes.push(`Shop Name → ${shopName}`);
      if (cleanPrimaryPrinter !== (shop.target_printer_name || '')) changes.push(`Primary Printer → ${cleanPrimaryPrinter}`);
      if (cleanPhotoPrinter !== (shop.photo_printer_name || '')) {
        changes.push(`Photo / Color Printer → ${cleanPhotoPrinter || 'Same as Primary Printer'}`);
      }
      if (autoPrintEnabled !== Boolean(shop.auto_print_enabled ?? true)) {
        changes.push(`Execution Mode → ${autoPrintEnabled ? 'Auto-Pilot' : 'Manual Approval'}`);
      }
      if (effectivePinGate !== Boolean(shop.is_pin_protected)) {
        changes.push(`Counter PIN Gate → ${effectivePinGate ? 'ENABLED' : 'DISABLED'}`);
      }
      if (counterPinChanged) changes.push('Counter PIN updated');
      if (cleanAdminPin !== (shop.admin_pin || '123456')) changes.push('Admin PIN updated');
      if (Number(autoDeleteHours) !== Number(shop.auto_delete_hours || 24)) {
        changes.push(`Auto-Delete Files → ${autoDeleteHours} Hours`);
      }
      if (counterNotice !== (shop.counter_notice || '')) changes.push('Counter Notice updated');
      if (effectiveVoiceEnabled !== Boolean(shop.voice_alerts_enabled)) {
        changes.push(`Voice Notifications → ${effectiveVoiceEnabled ? 'ON' : 'OFF'}`);
      }
      if (qrOnlyEnabled !== Boolean(shop.qr_only_enabled)) {
        changes.push(`QR-Only Mode → ${qrOnlyEnabled ? 'ON (QR Only)' : 'OFF (Link Open 30 min)'}`);
      }
      if (upiId.trim() !== (shop.upi_id || '').trim()) {
        changes.push(`Shop UPI ID → ${upiId.trim() || 'Cleared'}`);
      }
      if (changes.length === 0) {
        changes.push('All current settings confirmed & synced.');
      }

      const corePayload: Record<string, any> = {
        name: shopName,
        phone: phone,
        owner_email: ownerEmail,
        upi_id: upiId.trim(),
        upi_name: upiName.trim(),
        target_printer_name: cleanPrimaryPrinter,
        counter_notice: counterNotice,
        is_accepting_orders: isAccepting,
        require_payment: activePaymentChannel !== 'cash',
        is_pin_protected: effectivePinGate,
        counter_pin: counterPin,
        admin_pin: cleanAdminPin,
        auto_print_enabled: autoPrintEnabled,
        auto_delete_hours: autoDeleteHours,
        gateway_enabled: effectiveSelfPg,
        gateway_provider: gatewayProvider || shop.gateway_provider || 'cashfree',
        gateway_key_id: gatewayKeyId.trim() || shop.gateway_key_id || null,
        split_payment_enabled: effectiveEasySplit,
        bank_account_name: bankAccountName.trim() || null,
        bank_account_number: bankAccountNumber.trim() || null,
        bank_ifsc: bankIfsc.toUpperCase().trim() || null,
        daily_statement_enabled: dailyStatementEnabled,
        duplex_supported: effectiveDuplex,
        id_card_bw_price: Number(idCardBwPrice || 5),
        id_card_color_price: Number(idCardColorPrice || 15)
      };

      const { error } = await supabase
        .from('shops')
        .update(corePayload)
        .eq('id', shop.id);

      if (error) throw error;

      try {
        await supabase
          .from('shops')
          .update({
            id_card_enabled: shop.plan_id_card_allowed === false ? false : idCardEnabled,
            passport_enabled: shop.plan_passport_allowed === false ? false : passportEnabled,
            half_a4_enabled: shop.plan_half_a4_allowed === false ? false : halfA4Enabled,
            scan_pdf_enabled: shop.plan_scan_pdf_allowed === false ? false : scanPdfEnabled,
            passport_bw_price: Number(passportBwPrice || 20),
            passport_color_price: Number(passportColorPrice || 40),
            photo_printer_name: cleanPhotoPrinter || null,
            voice_alerts_enabled: effectiveVoiceEnabled,
            voice_alerts_lang: voiceAlertsLang
          })
          .eq('id', shop.id);
      } catch {
        // Ignore if optional columns have not been added via SQL yet
      }

      const activeToken = qrScanToken || generateStandeeToken();
      localStorage.setItem(`rts_qr_token_${shop.id}`, activeToken);
      try {
        await supabase
          .from('shops')
          .update({
            qr_only_enabled: qrOnlyEnabled,
            scan_session_minutes: scanSessionMinutes,
            qr_scan_token: activeToken,
            direct_link_until: qrOnlyEnabled ? null : directLinkUntil,
            max_pages_per_session: Math.max(1, Number(maxPagesPerSession || 50)),
            max_copies_per_session: Math.max(1, Number(maxCopiesPerSession || 10))
          })
          .eq('id', shop.id);
      } catch {
        // Ignore if QR-only columns have not been added via SQL yet
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      setSavePopup({
        type: 'success',
        title: 'Settings Saved Successfully!',
        changes
      });
      if (shop.plan_voice_alerts_allowed && effectiveVoiceEnabled) {
        speakShopVoice('Shop settings saved.', 'കടയുടെ ക്രമീകരണങ്ങൾ സേവ് ചെയ്തു.', voiceAlertsLang);
      }
      loadShopData();
    } catch (err: any) {
      setSavePopup({
        type: 'error',
        title: 'Failed to Save Settings',
        changes: [],
        errorMessage: err?.message || 'Unexpected error while saving settings. Please try again.'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleApproveOrder = async (orderRow: OrderRow) => {
    if (approvingIds.includes(orderRow.id)) return;
    setApprovingIds((prev) => [...prev, orderRow.id]);

    try {
      await supabase
        .from('print_orders')
        .update({ status: 'paid' })
        .eq('id', orderRow.id);

      if (shop && orderRow.payment_ref !== 'counter_direct / paid_at_counter') {
        await supabase.from('shop_transactions').insert([
          {
            shop_id: shop.id,
            order_number: orderRow.order_number,
            amount: Number(orderRow.total_amount || 0),
            payment_mode:
              orderRow.payment_ref === 'CASH_AT_COUNTER'
                ? 'CASH'
                : activePaymentChannel === 'easy_split'
                ? 'CASHFREE SPLIT'
                : activePaymentChannel === 'own_gateway'
                ? gatewayProvider.toUpperCase()
                : 'UPI QR',
            collection_type: activePaymentChannel === 'easy_split' ? 'SPLIT_SETTLEMENT' : 'DIRECT_SHOP',
            payment_ref: orderRow.payment_ref || 'COUNTER_APPROVED',
            status: 'paid'
          }
        ]);
      }

      setSelectedOrderIds((prev) => prev.filter((id) => id !== orderRow.id));
      await loadShopData();
    } catch (err: any) {
      alert('Error approving order: ' + err.message);
    } finally {
      setApprovingIds((prev) => prev.filter((id) => id !== orderRow.id));
    }
  };

  const handlePrintSelectedOrders = async () => {
    if (selectedOrderIds.length === 0) return;
    try {
      const targets = orders.filter((o) => selectedOrderIds.includes(o.id));
      for (const row of targets) {
        await handleApproveOrder(row);
      }
      setSelectedOrderIds([]);
    } catch (err: any) {
      alert('Error printing selected files: ' + err.message);
    }
  };

  const handleRequeueOrder = async (orderRow: OrderRow) => {
    try {
      const { error } = await supabase
        .from('print_orders')
        .update({ status: 'paid' })
        .eq('id', orderRow.id);

      if (error) throw error;
      await loadShopData();
    } catch (err: any) {
      alert('Error requeueing order: ' + err.message);
    }
  };

  const handleRejectOrder = async (orderRow: OrderRow) => {
    if (!window.confirm(`Stop / cancel print job "${orderRow.file_name}" (${orderRow.order_number})?`)) return;
    try {
      const { error } = await supabase
        .from('print_orders')
        .update({ status: 'cancelled' })
        .eq('id', orderRow.id);

      if (error) throw error;
      setSelectedOrderIds((prev) => prev.filter((id) => id !== orderRow.id));
      await loadShopData();
    } catch (err: any) {
      alert('Error stopping order: ' + err.message);
    }
  };

  const handleEmergencyStopAllPrints = async () => {
    if (!shop) return;
    if (
      !window.confirm(
        'EMERGENCY STOP?\n\nThis will immediately cancel all PAID and PRINTING jobs in the queue so your printer stops receiving new pages.'
      )
    ) {
      return;
    }

    try {
      const { error } = await supabase
        .from('print_orders')
        .update({ status: 'cancelled' })
        .eq('shop_id', shop.id)
        .in('status', ['paid', 'printing']);

      if (error) throw error;
      setSelectedOrderIds([]);
      alert(
        '🛑 All active print jobs cancelled! If pages are still coming out, cancel the remaining spooler queue on Windows or turn the printer off for 10 seconds.'
      );
      await loadShopData();
    } catch (err: any) {
      alert('Emergency stop failed: ' + err.message);
    }
  };

  const handleCancelAndDeleteOrder = async (orderRow: OrderRow) => {
    if (!window.confirm(`Cancel & permanently delete "${orderRow.file_name}" (${orderRow.order_number})?`)) return;
    try {
      await supabase
        .from('print_orders')
        .update({ status: 'cancelled' })
        .eq('id', orderRow.id);

      if (orderRow.file_url) {
        await supabase.storage.from('print-files').remove([orderRow.file_url]);
      }

      await supabase
        .from('print_orders')
        .delete()
        .eq('id', orderRow.id);

      setSelectedOrderIds((prev) => prev.filter((id) => id !== orderRow.id));
      await loadShopData();
    } catch (err: any) {
      alert('Error deleting order: ' + err.message);
    }
  };

  const toggleSelectOrder = (orderId: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  const handleUpdatePrice = async (ruleId: string, newPrice: number) => {
    if (isNaN(newPrice) || newPrice < 0) return;
    const { error } = await supabase
      .from('pricing_rules')
      .update({ price_per_page: newPrice })
      .eq('id', ruleId);

    if (!error) {
      setSavedRuleId(ruleId);
      setTimeout(() => setSavedRuleId(null), 2000);
      loadShopData();
    }
  };

  const getFilteredTransactions = (): TransactionLedgerRow[] => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    return transactions.filter((tx) => {
      if (tx.status === 'rejected' || tx.status === 'cancelled') return false;
      if (statementChannelFilter === 'EASY_SPLIT' && tx.collection_type !== 'SPLIT_SETTLEMENT') return false;
      if (statementChannelFilter === 'DIRECT_SHOP' && tx.collection_type === 'SPLIT_SETTLEMENT') return false;

      const txTime = new Date(tx.created_at).getTime();

      if (statementRange === 'today') return txTime >= startOfToday;
      if (statementRange === '7days') return txTime >= now.getTime() - 7 * 24 * 60 * 60 * 1000;
      if (statementRange === '30days') return txTime >= now.getTime() - 30 * 24 * 60 * 60 * 1000;
      if (statementRange === 'custom') {
        const start = customStartDate ? new Date(customStartDate).getTime() : 0;
        const end = customEndDate ? new Date(customEndDate).getTime() + 86400000 : Infinity;
        return txTime >= start && txTime <= end;
      }
      return true;
    });
  };

  const calculateSplitFeeBreakdown = (rows: TransactionLedgerRow[]) => {
    const commPct = Math.max(0, Math.min(100, Number(shop?.split_commission_percent || 0)));
    const fixedFee = Math.max(0, Number(shop?.split_fixed_fee || 0));

    let splitGross = 0;
    let estimatedPlatformFee = 0;
    let estimatedNetPayout = 0;

    for (const r of rows) {
      if (r.collection_type === 'SPLIT_SETTLEMENT') {
        const amt = Number(r.amount || 0);
        const fee = Math.min(amt, (amt * commPct) / 100 + fixedFee);
        splitGross += amt;
        estimatedPlatformFee += fee;
        estimatedNetPayout += Math.max(0, amt - fee);
      }
    }

    return {
      splitGross: Number(splitGross.toFixed(2)),
      estimatedPlatformFee: Number(estimatedPlatformFee.toFixed(2)),
      estimatedNetPayout: Number(estimatedNetPayout.toFixed(2))
    };
  };

  const handleSendStatementEmail = async (silent: boolean = false) => {
    if (!shop || !shop.owner_email) {
      if (!silent) alert('Please save an Owner Email in Counter Configuration first.');
      return;
    }

    setSendingStatementEmail(true);
    try {
      const filtered = getFilteredTransactions();
      const totalAmount = filtered.reduce((sum, r) => sum + Number(r.amount || 0), 0);
      const directTotal = filtered
        .filter((r) => r.collection_type !== 'SPLIT_SETTLEMENT')
        .reduce((sum, r) => sum + Number(r.amount || 0), 0);
      const splitStats = calculateSplitFeeBreakdown(filtered);

      await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'daily_statement',
          email: shop.owner_email,
          shopName: shop.name,
          pairingCode: shop.pairing_code,
          periodLabel: `${statementRange.toUpperCase()} (${statementChannelFilter})`,
          totalOrders: filtered.length,
          totalAmount: totalAmount.toFixed(2),
          directShopAmount: directTotal.toFixed(2),
          splitSettlementAmount: `${splitStats.splitGross.toFixed(2)} (Net Est: ₹${splitStats.estimatedNetPayout.toFixed(2)})`
        })
      });

      if (!silent) {
        alert(`📧 Consolidated Statement (${filtered.length} orders • ₹${totalAmount.toFixed(2)}) emailed to ${shop.owner_email}!`);
      }
    } catch {
      if (!silent) alert('Failed to email statement.');
    } finally {
      setSendingStatementEmail(false);
    }
  };

  digestRef.current = () => handleSendStatementEmail(true);

  useEffect(() => {
    if (!shop || !dailyStatementEnabled || !shop.owner_email) return;

    const checkEightPmDigest = () => {
      const now = new Date();
      const todayKey = `rts_8pm_statement_${shop.id}_${now.toISOString().slice(0, 10)}`;
      if (now.getHours() >= 20 && !localStorage.getItem(todayKey)) {
        localStorage.setItem(todayKey, 'sent');
        void digestRef.current();
      }
    };

    const digestInterval = setInterval(checkEightPmDigest, 60000);
    return () => clearInterval(digestInterval);
  }, [shop, dailyStatementEnabled]);

  const handleShareStatementWhatsApp = () => {
    if (!shop) return;
    const filtered = getFilteredTransactions();
    const totalAmount = filtered.reduce((sum, r) => sum + Number(r.amount || 0), 0);
    const directTotal = filtered
      .filter((r) => r.collection_type !== 'SPLIT_SETTLEMENT')
      .reduce((sum, r) => sum + Number(r.amount || 0), 0);
    const splitStats = calculateSplitFeeBreakdown(filtered);

    const lines = [
      `📊 *${shop.name} — Print & Settlement Summary*`,
      `🔑 Shop Code: *${shop.pairing_code}*`,
      `📅 Period: *${statementRange.toUpperCase()}* (${statementChannelFilter})`,
      ``,
      `• Completed Orders: *${filtered.length}*`,
      `• Gross Collection: *₹${totalAmount.toFixed(2)}*`,
      `• Direct Shop (UPI QR / Cash / Own PG): *₹${directTotal.toFixed(2)}*`,
      `• Easy Split Gross: *₹${splitStats.splitGross.toFixed(2)}*`,
      `• Est. Platform Fee: *₹${splitStats.estimatedPlatformFee.toFixed(2)}*`,
      `• Est. Net Vendor Payout: *₹${splitStats.estimatedNetPayout.toFixed(2)}*`,
      ...(cashfreeVendorId ? [`• Cashfree Vendor ID: *${cashfreeVendorId}*`] : []),
      ``,
      `_Note: Easy Split payouts settle in T+1 to T+2 business days per Cashfree & Vendor Policy (rtsprint.online/vendor-policy)._`
    ].join('\n');

    const cleanPhone = (shop.phone || '').replace(/[^0-9]/g, '');
    const waTarget = cleanPhone.length === 10 ? `https://wa.me/91${cleanPhone}` : `https://wa.me/`;
    window.open(`${waTarget}?text=${encodeURIComponent(lines)}`, '_blank', 'noopener,noreferrer');
  };

  const handlePrintStatementReport = () => {
    if (!shop) return;
    const filtered = getFilteredTransactions();
    const totalRev = filtered.reduce((s, r) => s + Number(r.amount || 0), 0);
    const splitStats = calculateSplitFeeBreakdown(filtered);

    const win = window.open('', '_blank');
    if (!win) return;

    const rowsHtml = filtered
      .map(
        (r) => `
        <tr>
          <td>${new Date(r.created_at).toLocaleString('en-IN')}</td>
          <td><strong>${r.order_number}</strong></td>
          <td>${r.payment_mode}</td>
          <td>${r.collection_type === 'SPLIT_SETTLEMENT' ? 'Easy Split Settlement' : 'Direct Shop Collection'}</td>
          <td style="text-align:right;font-weight:bold;">₹${Number(r.amount || 0).toFixed(2)}</td>
        </tr>`
      )
      .join('');

    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${shop.name} - Print Earnings Statement</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 30px; color: #0f172a; }
            h1 { margin: 0 0 4px 0; font-size: 22px; }
            p { margin: 0 0 16px 0; font-size: 12px; color: #475569; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 16px; }
            th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
            th { background: #f1f5f9; }
            .summary { margin-top: 16px; font-size: 13px; font-weight: bold; text-align: right; line-height: 1.7; }
          </style>
        </head>
        <body>
          <h1>${shop.name} — Print Earnings &amp; Settlement Statement</h1>
          <p>Shop Code: ${shop.pairing_code} | Vendor ID: ${cashfreeVendorId || 'N/A'} | Period: ${statementRange.toUpperCase()} | Generated: ${new Date().toLocaleString('en-IN')}</p>
          <table>
            <thead>
              <tr>
                <th>Date &amp; Time</th>
                <th>Order #</th>
                <th>Mode</th>
                <th>Settlement Type</th>
                <th style="text-align:right;">Amount</th>
              </tr>
            </thead>
            <tbody>${rowsHtml || '<tr><td colspan="5">No transactions in selected period.</td></tr>'}</tbody>
          </table>
          <div class="summary">
            Total Orders: ${filtered.length} | Gross Collection: ₹${totalRev.toFixed(2)}<br/>
            Easy Split Gross: ₹${splitStats.splitGross.toFixed(2)} | Est. Platform Fee: ₹${splitStats.estimatedPlatformFee.toFixed(2)} | Est. Net Vendor Payout: ₹${splitStats.estimatedNetPayout.toFixed(2)}
          </div>
          <script>window.onload = function() { window.print(); }</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const handlePrintStandee = () => {
    if (!shop) return;
    const activeToken = qrScanToken || shop.qr_scan_token || generateStandeeToken();
    const kioskUrl = `${window.location.origin}/shop/${shop.slug}?scan=${encodeURIComponent(activeToken)}`;
    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=450x450&data=${encodeURIComponent(kioskUrl)}`;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${shop.name} - Counter QR Standee</title>
          <style>
            @page { size: A4 portrait; margin: 0; }
            body {
              font-family: system-ui, -apple-system, sans-serif;
              margin: 0; padding: 40px 20px;
              display: flex; justify-content: center; align-items: center;
              min-height: 100vh; background-color: #f8fafc;
            }
            .card {
              width: 480px; background: white; border: 3px solid #059669;
              border-radius: 28px; padding: 40px 32px; text-align: center;
            }
            .header-tag {
              display: inline-block; background: #ecfdf5; color: #059669;
              font-weight: 800; font-size: 13px; padding: 6px 16px;
              border-radius: 9999px; text-transform: uppercase; margin-bottom: 12px;
            }
            h1 { font-size: 28px; color: #0f172a; margin: 0 0 6px 0; font-weight: 900; }
            p.sub { color: #64748b; font-size: 14px; margin: 0 0 20px 0; }
            .qr-box {
              background: white; padding: 16px; border: 2px dashed #cbd5e1;
              border-radius: 24px; display: inline-block; margin-bottom: 18px;
            }
            .qr-box img { width: 240px; height: 240px; display: block; }
            .pin-badge {
              background: #fef3c7; border: 2px solid #f59e0b; color: #92400e;
              padding: 8px 16px; border-radius: 14px; font-size: 14px;
              font-weight: 900; margin-bottom: 20px;
              display: ${isPinProtected ? 'inline-block' : 'none'};
            }
            .steps {
              background: #f8fafc; border-radius: 16px; padding: 16px;
              text-align: left; font-size: 13px; color: #334155; line-height: 1.8; margin-bottom: 20px;
            }
            .steps strong { color: #059669; }
            .footer { font-size: 11px; color: #94a3b8; font-weight: 600; }
            @media print { body { background: transparent; padding: 0; } }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header-tag">Self-Service Print Station</div>
            <h1>${shop.name}</h1>
            <p class="sub">Scan below to upload and print documents instantly</p>
            <div class="qr-box">
              <img src="${qrImageUrl}" alt="Scan to Print" />
            </div>
            <div class="pin-badge">🔑 Counter Access PIN: ${counterPin}</div>
            <div class="steps">
              <div><strong>1. Scan QR</strong> using phone camera or Google Lens</div>
              ${isPinProtected ? `<div><strong>2. Enter PIN (${counterPin})</strong> to unlock document upload</div>` : ''}
              <div><strong>${isPinProtected ? '3' : '2'}. Select &amp; Upload</strong> documents (${scanSessionMinutes} min session)</div>
              <div><strong>${isPinProtected ? '4' : '3'}. Collect Prints</strong> at this counter</div>
            </div>
            <div class="footer">Powered by RTS Smart Print</div>
          </div>
          <script>window.onload = function() { window.print(); }</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-cyan-50 to-indigo-50 flex items-center justify-center">
        <div className="flex items-center gap-2.5 bg-white px-5 py-3 rounded-2xl shadow-md border border-emerald-200">
          <RefreshCw className="w-5 h-5 animate-spin text-emerald-600" />
          <span className="text-xs font-extrabold text-slate-700">Loading Counter Dashboard...</span>
        </div>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-rose-50 via-slate-50 to-amber-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl border-2 border-rose-200 text-center max-w-sm space-y-3 shadow-xl">
          <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-lg font-black text-slate-900">🚫 Shop Not Found</h2>
          <Link to="/" className="inline-block mt-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-500">
            🏠 Return to Home
          </Link>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-emerald-950 to-indigo-950 flex items-center justify-center p-4">
        <div className="bg-slate-950/90 backdrop-blur border-2 border-emerald-500/40 p-8 rounded-3xl max-w-sm w-full text-center space-y-4 shadow-2xl">
          <div className="w-16 h-16 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto border border-emerald-400/40 shadow-lg">
            <Lock className="w-8 h-8" />
          </div>

          <div>
            <span className="text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              🔐 Shop Owner Portal
            </span>
            <h1 className="text-xl font-black text-white mt-2">{shop.name}</h1>
            <p className="text-xs text-slate-400 mt-0.5">Counter Admin Login</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3 text-left">
            <div>
              <label className="block text-[11px] font-bold text-emerald-300 mb-1">👤 User ID / Shop ID</label>
              <input
                type="text"
                placeholder={shop.admin_username || shop.slug}
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                required
                className="w-full py-2.5 px-3.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-amber-300 mb-1">🔑 6-Digit Admin PIN</label>
              <input
                type="password"
                maxLength={6}
                placeholder="••••••"
                value={loginPin}
                onChange={(e) => setLoginPin(e.target.value)}
                required
                className="w-full py-2.5 px-3 bg-slate-900 border border-slate-700 rounded-xl text-center text-lg font-mono tracking-widest text-emerald-400 outline-none focus:border-emerald-400"
              />
            </div>

            {loginError && <p className="text-xs text-rose-400 font-bold text-center">⚠️ {loginError}</p>}

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black rounded-xl text-xs transition shadow-lg shadow-emerald-600/30"
            >
              🚀 Sign In to Counter
            </button>
          </form>

          <div className="pt-3 border-t border-slate-800 space-y-3">
            <button
              type="button"
              onClick={() => {
                setShowForgotBox(!showForgotBox);
                setForgotStatusMsg(null);
              }}
              className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold transition"
            >
              {showForgotBox ? '✖️ Cancel PIN Reset' : '🔄 Forgot 6-Digit PIN?'}
            </button>

            {showForgotBox && (
              <form onSubmit={handleSendResetPinEmail} className="bg-slate-900/90 border border-cyan-500/30 p-3.5 rounded-2xl space-y-2.5 text-left">
                <label className="block text-[11px] font-bold text-slate-200">
                  📧 Enter User ID / Shop ID to receive a new 6-digit PIN via email:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder={`e.g. ${shop.admin_username || shop.slug}`}
                    value={forgotUserId}
                    onChange={(e) => setForgotUserId(e.target.value)}
                    required
                    className="flex-1 py-2 px-3 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={sendingReset}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition flex items-center gap-1 shrink-0"
                  >
                    <Send className="w-3 h-3" />
                    <span>{sendingReset ? 'Sending...' : 'Send'}</span>
                  </button>
                </div>

                {forgotStatusMsg && (
                  <p className={`text-[11px] font-semibold leading-relaxed ${
                    forgotStatusMsg.type === 'success' ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {forgotStatusMsg.text}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const downloadsUsed = shop.download_count || 0;
  const maxDownloads = shop.max_downloads || 3;
  const isDownloadLocked = !(shop.download_allowed ?? true) || downloadsUsed >= maxDownloads;
  const currentSelectedFaq = SHOP_ADMIN_FAQS.find((f) => f.id === selectedFaqId) || SHOP_ADMIN_FAQS[0];

  const filteredTransactions = getFilteredTransactions();
  const totalPeriodRevenue = filteredTransactions.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const directShopRevenue = filteredTransactions
    .filter((tx) => tx.collection_type !== 'SPLIT_SETTLEMENT')
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const splitBreakdown = calculateSplitFeeBreakdown(filteredTransactions);

  const approvalDateMs = shop.approved_at
    ? new Date(shop.approved_at).getTime()
    : new Date(shop.created_at || Date.now()).getTime();
  const totalMs = Math.max(0, Number(shop.subscription_days || 7)) * 24 * 60 * 60 * 1000;
  const remainingMs = approvalDateMs + totalMs - nowTick;
  const remainingSubscriptionDays = Math.max(0, Math.floor(remainingMs / (1000 * 60 * 60 * 24)));
  const remainingHours = Math.max(0, Math.floor((remainingMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)));
  const isSubscriptionExpired = remainingMs <= 0 || shop.subscription_status === 'suspended';

  const isPlanIdLocked = shop.plan_id_card_allowed === false;
  const isPlanPassportLocked = shop.plan_passport_allowed === false;
  const isPlanHalfA4Locked = shop.plan_half_a4_allowed === false;
  const isPlanScanLocked = shop.plan_scan_pdf_allowed === false;
  const isPlanDuplexLocked = shop.plan_duplex_allowed === false;
  const isPlanSelfPgLocked = shop.plan_self_pg_allowed === false;
  const isPlanPinGateLocked = shop.plan_pin_gate_allowed === false;
  const isPlanDirectPrintLocked = shop.plan_direct_print_allowed === false;
  const isPlanVoiceLocked = shop.plan_voice_alerts_allowed !== true;

  const isEasySplitVerified = splitVendorStatus === 'approved' && Boolean(cashfreeVendorId.trim());
  const canShowAutopayOption = autopayEnabled && shop.autopay_allowed !== false;

  const staffPreviewToken = qrScanToken || shop.qr_scan_token || '';
  const staffKioskHref = staffPreviewToken
    ? `/shop/${shop.slug}?scan=${encodeURIComponent(staffPreviewToken)}`
    : `/shop/${shop.slug}`;

  const activeUpgradePlanObj =
    upgradePlans.find((p) => p.plan_slug === selectedUpgradePlanSlug) || upgradePlans[0];

  // Smart sort: Live physical printers FIRST, then other physical, virtual queues LAST
  const mergedPrinters = Array.from(new Set([...installedPrinters, ...COMMON_PRINTERS])).sort((a, b) => {
    const aVirt = isVirtualPrinterName(a) ? 1 : 0;
    const bVirt = isVirtualPrinterName(b) ? 1 : 0;
    if (aVirt !== bVirt) return aVirt - bVirt;
    const aLive = installedPrinters.includes(a) ? 0 : 1;
    const bLive = installedPrinters.includes(b) ? 0 : 1;
    if (aLive !== bLive) return aLive - bLive;
    return a.localeCompare(b);
  });

  const lastSeenMs = shop.agent_last_seen ? new Date(shop.agent_last_seen).getTime() : 0;
  const isAgentOnline = lastSeenMs > 0 && nowTick - lastSeenMs < 180_000;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-emerald-50/40 to-cyan-50/40 text-slate-800 pb-24">
      <header className="bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 text-white px-4 sm:px-6 py-4 border-b-2 border-emerald-500/40 flex flex-wrap justify-between items-center gap-3 sticky top-0 z-40 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center font-black text-slate-950 text-lg shadow-lg shadow-emerald-500/30">
            ⚡
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`w-2.5 h-2.5 rounded-full ${isSubscriptionExpired ? 'bg-rose-500' : 'bg-emerald-400 animate-pulse'}`}></span>
              <h1 className="font-black text-white text-base sm:text-lg">{shop.name}</h1>
              <span className={`text-[10px] font-mono font-black px-2.5 py-0.5 rounded-full uppercase border shadow-sm ${
                isSubscriptionExpired ? 'bg-rose-100 text-rose-800 border-rose-300' :
                remainingSubscriptionDays <= 7 ? 'bg-amber-100 text-amber-800 border-amber-300' :
                'bg-emerald-100 text-emerald-900 border-emerald-300'
              }`}>
                ⏳ {isSubscriptionExpired ? 'Expired (Kiosk Paused)' : `${remainingSubscriptionDays}d ${remainingHours}h Left`}
              </span>
              {isReconnecting && (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 animate-pulse">
                  Reconnecting...
                </span>
              )}
              {(isSubscriptionExpired || remainingSubscriptionDays <= 7) && (
                <button
                  type="button"
                  onClick={() => setShowUpgradeModal(true)}
                  className="text-[10px] font-black px-3 py-0.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 uppercase shadow transition flex items-center gap-1"
                >
                  <Zap className="w-3 h-3" />
                  <span>🚀 {isSubscriptionExpired ? 'Upgrade Plan' : 'Renew / AutoPay'}</span>
                </button>
              )}
            </div>
            <p className="text-[11px] text-emerald-300/90 font-medium">🖨️ Self-Service Document Print Kiosk</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (isPlanDirectPrintLocked) {
                setShowUpgradeModal(true);
              } else {
                setDirectPrintOpen(true);
              }
            }}
            className={`px-3.5 py-2 rounded-xl text-xs transition flex items-center gap-1.5 shadow ${
              isPlanDirectPrintLocked
                ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 font-bold'
                : 'bg-sky-500 hover:bg-sky-400 text-slate-950 font-black'
            }`}
          >
            {isPlanDirectPrintLocked ? <Lock className="w-3.5 h-3.5" /> : <UploadCloud className="w-3.5 h-3.5" />}
            <span>{isPlanDirectPrintLocked ? 'Direct Print (Premium)' : 'Direct Print Kiosk'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (isPlanDirectPrintLocked) {
                setShowUpgradeModal(true);
              } else {
                setPhotoGridOpen(true);
              }
            }}
            className={`px-3.5 py-2 rounded-xl text-xs transition flex items-center gap-1.5 shadow ${
              isPlanDirectPrintLocked
                ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 font-bold'
                : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black'
            }`}
          >
            {isPlanDirectPrintLocked ? <Lock className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
            <span>{isPlanDirectPrintLocked ? 'Photo Grid (Premium)' : 'Photo Grid (2/4/6/8)'}</span>
          </button>

          <button
            onClick={handlePrintStandee}
            className="px-3.5 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black rounded-xl text-xs transition flex items-center gap-1.5 shadow-lg shadow-emerald-600/30"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>🪧 Print Counter Standee</span>
          </button>
          <a
            href={staffKioskHref}
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 bg-indigo-600/80 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition flex items-center gap-1.5 border border-indigo-400/30 shadow"
          >
            <span>📱 Open Kiosk</span>
            <ExternalLink className="w-3.5 h-3.5 text-cyan-200" />
          </a>
          <button
            onClick={loadShopData}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-emerald-300 rounded-xl transition border border-slate-700"
            title="Refresh Orders"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleLogout}
            className="p-2 bg-rose-950/60 hover:bg-rose-900 border border-rose-700/70 text-rose-300 rounded-xl transition"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {shop.admin_message && (
        <div className="max-w-6xl mx-auto px-4 pt-4">
          <div className="bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border-2 border-amber-400 rounded-2xl p-4 flex items-start gap-3 shadow-md">
            <div className="p-2.5 bg-gradient-to-br from-amber-500 to-orange-500 text-white rounded-xl shrink-0 mt-0.5 shadow">
              <Bell className="w-4 h-4 animate-bounce" />
            </div>
            <div className="flex-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 block">
                📢 Important Notice from RTS Super Admin
              </span>
              <p className="text-xs font-bold text-slate-900 mt-0.5 leading-relaxed">
                {shop.admin_message}
              </p>
            </div>
          </div>
        </div>
      )}

      {shop.targeted_message && (
        <div className="max-w-6xl mx-auto px-4 pt-3">
          <div className="bg-gradient-to-r from-teal-50 via-cyan-50 to-emerald-50 border-2 border-teal-400 rounded-2xl p-4 flex items-start justify-between gap-3 shadow-md">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-gradient-to-br from-teal-600 to-cyan-600 text-white rounded-xl shrink-0 mt-0.5 shadow">
                <MessageCircle className="w-4 h-4 animate-pulse" />
              </div>
              <div className="flex-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-teal-800 block">
                  🎯 Special Update / Instruction for {shop.name} (Code: {shop.pairing_code})
                </span>
                <p className="text-xs font-bold text-slate-900 mt-0.5 leading-relaxed">
                  {shop.targeted_message}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={loadShopData}
              className="p-1.5 bg-teal-100 hover:bg-teal-200 text-teal-800 rounded-lg transition shrink-0"
              title="Refresh Notice"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 pt-6 grid md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          {/* PERMANENT AGENT PAIRING CODE & LIVE HEALTH CARD */}
          <div className="bg-gradient-to-br from-white via-emerald-50/60 to-teal-50/70 rounded-3xl p-5 border-2 border-emerald-200 shadow-md space-y-2.5">
            <span className="text-[10px] font-extrabold uppercase text-emerald-700 tracking-wider block">
              🔑 RTS Print Agent Pairing Code
            </span>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-2xl font-mono font-black text-slate-900 tracking-widest bg-white px-3.5 py-1.5 rounded-xl border-2 border-emerald-300 shadow-inner">
                {shop.pairing_code || '---'}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase shadow-sm ${
                  isSubscriptionExpired ? 'bg-rose-500 text-white' :
                  shop.subscription_status === 'active' ? 'bg-emerald-500 text-white' :
                  'bg-blue-500 text-white'
                }`}>
                  {isSubscriptionExpired ? '⛔ EXPIRED' : `✅ ${shop.subscription_status}`}
                </span>
                <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${
                  isAgentOnline ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-slate-100 text-slate-600 border-slate-300'
                }`}>
                  {isAgentOnline ? '🟢 Agent Online' : '⚪ Agent Offline'}
                </span>
              </div>
            </div>

            {shop.active_agent_device_name && (
              <p className="text-[10px] font-bold text-slate-700 bg-white/80 border border-emerald-200 rounded-xl px-2.5 py-1.5">
                💻 Paired PC: <span className="font-mono text-emerald-800">{shop.active_agent_device_name}</span>
              </p>
            )}

            <button
              type="button"
              disabled={resettingDevice}
              onClick={handleResetPairedDevice}
              className="w-full py-2 px-3 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-bold rounded-xl text-[11px] transition flex items-center justify-center gap-1.5"
            >
              <RefreshCw className={`w-3 h-3 ${resettingDevice ? 'animate-spin' : ''}`} />
              <span>{resettingDevice ? 'Disconnecting...' : 'Disconnect / Reset Paired PC'}</span>
            </button>

            {isSubscriptionExpired && (
              <button
                type="button"
                onClick={() => setShowUpgradeModal(true)}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black rounded-xl text-xs shadow-md transition flex items-center justify-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5 text-amber-300" />
                <span>🚀 Upgrade / Renew Plan Now</span>
              </button>
            )}

            <p className="text-[11px] text-slate-600 leading-relaxed pt-0.5">
              Enter this 6-digit Pairing Code in <strong>RTS Print Agent</strong> on your Windows PC. Never changes on refresh!
            </p>
          </div>

          {/* RTS PRINT AGENT CARD */}
          <div className="bg-gradient-to-br from-white via-blue-50/60 to-indigo-50/70 rounded-3xl p-5 border-2 border-blue-200 shadow-md space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-blue-700 tracking-wider">
                💻 RTS Print Agent (Windows)
              </span>
              {IS_STORE_CERTIFIED ? (
                <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  ✅ Microsoft Store
                </span>
              ) : (
                <span className={`text-[10px] font-mono font-black px-2.5 py-0.5 rounded-full ${
                  isDownloadLocked ? 'bg-rose-100 text-rose-700 border border-rose-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                }`}>
                  {downloadsUsed} / {maxDownloads} Downloads
                </span>
              )}
            </div>

            {IS_STORE_CERTIFIED ? (
              <div className="space-y-2.5">
                <a
                  href={MICROSOFT_STORE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 px-4 rounded-xl bg-slate-950 hover:bg-slate-900 text-white font-black text-xs flex items-center justify-center gap-2.5 transition shadow-md border border-slate-700"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 21 21" fill="none">
                    <rect x="1" y="1" width="9" height="9" fill="#F25022" />
                    <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
                    <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
                    <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
                  </svg>
                  <span>Get it from Microsoft Store</span>
                </a>
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 text-[10px] text-emerald-950 space-y-1 leading-relaxed">
                  <p><strong>1.</strong> Install <strong>RTS Print Agent</strong> from Microsoft Store.</p>
                  <p><strong>2.</strong> Enter Pairing Code <code className="font-mono font-bold">{shop.pairing_code}</code>.</p>
                  <p><strong>3.</strong> Pick your local printer and choose Auto-Pilot or Manual Mode.</p>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleDownloadSetup}
                  disabled={isDownloadLocked || downloading}
                  className={`w-full py-3 px-4 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition shadow-md ${
                    isDownloadLocked
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-600/25'
                  }`}
                >
                  {isDownloadLocked ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>🔒 Download Paused ({downloadsUsed}/{maxDownloads} Used)</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      <span>{downloading ? '⏳ Preparing...' : '⬇️ Download RTS-Print-Setup.exe'}</span>
                    </>
                  )}
                </button>
                {isDownloadLocked && (
                  <div className="pt-2 border-t border-blue-200/60 space-y-2">
                    {shop.download_requested ? (
                      <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-xl text-center">
                        <p className="text-[11px] font-bold text-amber-900">
                          ⏳ Unlock Request Sent (Shop Code: {shop.pairing_code})
                        </p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleRequestDownloadUnlock}
                        disabled={requestingUnlock}
                        className="w-full py-2 px-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold rounded-xl text-[11px]"
                      >
                        {requestingUnlock ? 'Sending Request...' : `🔓 Request Re-Download (Code: ${shop.pairing_code})`}
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* KIOSK SERVICE FEATURE CONTROLS */}
          <div className="bg-gradient-to-br from-white via-purple-50/50 to-pink-50/50 rounded-3xl p-5 border-2 border-purple-200 shadow-md space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-purple-950 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <span>✨ Kiosk Service Modules</span>
              </span>
              <span className="text-[10px] font-bold bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">Show / Hide</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-2.5 bg-white border border-indigo-200 rounded-2xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                  <UserSquare className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800 block">🪪 ID Card Print (2-in-1)</span>
                    {isPlanIdLocked && <span className="text-[9px] font-black text-amber-700">🔒 Upgrade Plan to Unlock</span>}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isPlanIdLocked}
                  onClick={() => setIdCardEnabled(!idCardEnabled)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${
                    isPlanIdLocked ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : idCardEnabled ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isPlanIdLocked ? 'LOCKED' : idCardEnabled ? 'ACTIVE' : 'PAUSED'}
                </button>
              </div>

              <div className="p-2.5 bg-white border border-pink-200 rounded-2xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                  <Camera className="w-4 h-4 text-pink-600 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800 block">📸 Passport Photo (4 &amp; 8 Pics)</span>
                    {isPlanPassportLocked && <span className="text-[9px] font-black text-amber-700">🔒 Upgrade Plan to Unlock</span>}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isPlanPassportLocked}
                  onClick={() => setPassportEnabled(!passportEnabled)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${
                    isPlanPassportLocked ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : passportEnabled ? 'bg-pink-600 text-white shadow-sm' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isPlanPassportLocked ? 'LOCKED' : passportEnabled ? 'ACTIVE' : 'PAUSED'}
                </button>
              </div>

              <div className="p-2.5 bg-white border border-cyan-200 rounded-2xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-cyan-600 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800 block">🖼️ 2 Photos on 1 A4 (Half-A4)</span>
                    {isPlanHalfA4Locked && <span className="text-[9px] font-black text-amber-700">🔒 Upgrade Plan to Unlock</span>}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isPlanHalfA4Locked}
                  onClick={() => setHalfA4Enabled(!halfA4Enabled)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${
                    isPlanHalfA4Locked ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : halfA4Enabled ? 'bg-cyan-600 text-white shadow-sm' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isPlanHalfA4Locked ? 'LOCKED' : halfA4Enabled ? 'ACTIVE' : 'PAUSED'}
                </button>
              </div>

              <div className="p-2.5 bg-white border border-amber-200 rounded-2xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                  <UploadCloud className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800 block">📄 Scan &amp; PDF Tools</span>
                    {isPlanScanLocked && <span className="text-[9px] font-black text-amber-700">🔒 Upgrade Plan to Unlock</span>}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isPlanScanLocked}
                  onClick={() => setScanPdfEnabled(!scanPdfEnabled)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${
                    isPlanScanLocked ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : scanPdfEnabled ? 'bg-amber-600 text-white shadow-sm' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isPlanScanLocked ? 'LOCKED' : scanPdfEnabled ? 'ACTIVE' : 'PAUSED'}
                </button>
              </div>

              <div className="p-2.5 bg-white border border-blue-200 rounded-2xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800 block">🔄 2-Sided Duplex Print</span>
                    {isPlanDuplexLocked && <span className="text-[9px] font-black text-amber-700">🔒 Upgrade Plan to Unlock</span>}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isPlanDuplexLocked}
                  onClick={() => setDuplexSupported(!duplexSupported)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${
                    isPlanDuplexLocked ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : duplexSupported ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isPlanDuplexLocked ? 'LOCKED' : duplexSupported ? 'ACTIVE' : 'PAUSED'}
                </button>
              </div>
            </div>
          </div>

          {/* Configuration Form */}
          <div className="bg-white rounded-3xl p-6 border-2 border-slate-200 shadow-md">
            <h2 className="text-sm font-black text-slate-900 mb-4 flex items-center gap-2">
              <Settings className="w-4 h-4 text-emerald-600" />
              <span>⚙️ Counter Configuration</span>
            </h2>

            <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">🏪 Shop Display Name</label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">📱 Owner Contact Phone</label>
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">📧 Owner Email (Statements)</label>
                  <input type="email" placeholder="shop@gmail.com" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none" />
                </div>
              </div>

              {/* VOICE NOTIFICATIONS (PREMIUM PLAN GATED) */}
              <div className="p-3.5 bg-gradient-to-br from-emerald-50/80 to-teal-50/80 border border-emerald-200 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-extrabold text-emerald-950 flex items-center gap-1.5 text-xs">
                      <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>🔊 Voice Notifications (Shop &amp; Kiosk)</span>
                    </span>
                    <span className="text-[10px] text-emerald-900 block">
                      {isPlanVoiceLocked
                        ? '🔒 Premium Plan feature — contact Super Admin to unlock.'
                        : 'Announces order start through payment confirmation, then print ready.'}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isPlanVoiceLocked}
                    onClick={() => setVoiceAlertsEnabled(!voiceAlertsEnabled)}
                    className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition shrink-0 ${
                      isPlanVoiceLocked
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : voiceAlertsEnabled
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {isPlanVoiceLocked ? 'LOCKED' : voiceAlertsEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                {!isPlanVoiceLocked && (
                  <div className="space-y-1.5 pt-1 border-t border-emerald-200/80">
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={voiceAlertsLang}
                        onChange={(e) => setVoiceAlertsLang(e.target.value === 'ml' ? 'ml' : 'en')}
                        className="px-2.5 py-1.5 rounded-xl border border-emerald-300 bg-white font-bold text-slate-900 text-[11px] outline-none"
                      >
                        <option value="en">English (en-IN)</option>
                        <option value="ml">Malayalam (ml-IN)</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          speakShopVoice(
                            `${shop.name} voice alert test successful.`,
                            `${shop.name} വോയ്സ് അലർട്ട് സജ്ജമാണ്.`,
                            voiceAlertsLang
                          )
                        }
                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-emerald-300 rounded-xl text-[10px] font-black transition shrink-0"
                      >
                        {voicesReady ? '🔊 Test Voice' : '🔊 Test (Default)'}
                      </button>
                    </div>
                    <p className="text-[9px] text-emerald-900/80">
                      Malayalam uses device voice; falls back to chime + English if missing.
                    </p>
                  </div>
                )}
              </div>

              {/* QR-ONLY CONTROLS */}
              <div className="p-3.5 bg-gradient-to-br from-rose-50 to-orange-50/70 border border-rose-200 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-extrabold text-rose-950 flex items-center gap-1.5 text-xs">
                      <ShieldCheck className="w-3.5 h-3.5 text-rose-600" />
                      <span>🛡️ QR-Only Mode (Ban Direct Link)</span>
                    </span>
                    <span className="text-[10px] text-rose-800 block">ON: Only counter QR scan opens kiosk. OFF: Link allowed for 30 min.</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleQrOnlyMode}
                    className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition shrink-0 ${qrOnlyEnabled ? 'bg-rose-600 text-white shadow-sm' : 'bg-emerald-600 text-white shadow-sm'}`}
                  >
                    {qrOnlyEnabled ? 'ON (QR ONLY)' : 'OFF (LINK OPEN)'}
                  </button>
                </div>

                {!qrOnlyEnabled && directLinkUntil && (
                  <p className="text-[10px] font-bold text-amber-900 bg-amber-100/90 border border-amber-300 rounded-xl px-2.5 py-1.5">
                    ⏳ Direct link sharing active until {new Date(directLinkUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.
                  </p>
                )}

                <div className="grid grid-cols-3 gap-2 pt-1 border-t border-rose-200/70">
                  <div>
                    <label className="block text-[10px] font-bold text-rose-950 mb-1">⏱️ Timeout</label>
                    <select value={scanSessionMinutes} onChange={(e) => setScanSessionMinutes(Number(e.target.value))} className="w-full px-2 py-1.5 rounded-xl border border-rose-300 bg-white font-bold text-slate-900 text-[11px] outline-none">
                      <option value={5}>5 Min</option>
                      <option value={10}>10 Min</option>
                      <option value={15}>15 Min</option>
                      <option value={20}>20 Min</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-rose-950 mb-1">📄 Max Pages</label>
                    <input type="number" min={1} max={500} value={maxPagesPerSession} onChange={(e) => setMaxPagesPerSession(Number(e.target.value))} className="w-full px-2 py-1.5 rounded-xl border border-rose-300 bg-white font-mono font-bold text-slate-900 text-center text-[11px] outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-rose-950 mb-1">📑 Max Copies</label>
                    <input type="number" min={1} max={100} value={maxCopiesPerSession} onChange={(e) => setMaxCopiesPerSession(Number(e.target.value))} className="w-full px-2 py-1.5 rounded-xl border border-rose-300 bg-white font-mono font-bold text-slate-900 text-center text-[11px] outline-none" />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-rose-200/70">
                  <span className="text-[10px] font-mono text-slate-600 truncate">Standee Token: {qrScanToken || '---'}</span>
                  <button type="button" disabled={resettingQr} onClick={handleResetStandeeQr} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[10px] font-bold transition shrink-0">
                    {resettingQr ? 'Resetting...' : '🔄 Reset QR'}
                  </button>
                </div>
              </div>

              {/* ADMIN PIN */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5">
                <label className="block font-bold text-slate-800 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                  <span>🔐 Counter Admin PIN (6 Numbers)</span>
                </label>
                <input type="text" maxLength={6} value={adminPin} onChange={(e) => setAdminPin(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-slate-300 font-mono text-center font-bold tracking-widest text-slate-900 bg-white outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>

              {/* PAYMENT CHANNEL SELECTOR */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border-2 border-emerald-200 space-y-2.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-black text-slate-900 text-xs">💳 Active Customer Payment Method</span>
                  <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">1 Active Mode Only</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setActivePaymentChannel('cash')} className={`py-2 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-1 border transition ${activePaymentChannel === 'cash' ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'}`}>
                    <Banknote className="w-4 h-4" />
                    <span>💵 Cash at Counter</span>
                  </button>
                  <button type="button" onClick={() => setActivePaymentChannel('upi_qr')} className={`py-2 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-1 border transition ${activePaymentChannel === 'upi_qr' ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'}`}>
                    <QrCode className="w-4 h-4" />
                    <span>📱 Shop UPI QR</span>
                  </button>
                  <button type="button" disabled={!isEasySplitVerified} onClick={() => isEasySplitVerified && setActivePaymentChannel('easy_split')} className={`py-2 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-1 border transition ${!isEasySplitVerified ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed' : activePaymentChannel === 'easy_split' ? 'bg-teal-600 text-white border-teal-600 shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'}`}>
                    <Building2 className="w-4 h-4" />
                    <span>⚡ Cashfree Easy Split</span>
                    <span className="text-[9px] font-normal">{isEasySplitVerified ? 'Verified • Toggle Anytime' : 'Verify Below First'}</span>
                  </button>
                  <button type="button" disabled={isPlanSelfPgLocked} onClick={() => !isPlanSelfPgLocked && setActivePaymentChannel('own_gateway')} className={`py-2 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-1 border transition ${isPlanSelfPgLocked ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed' : activePaymentChannel === 'own_gateway' ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'}`}>
                    <CreditCard className="w-4 h-4" />
                    <span>🔐 Own Gateway</span>
                    <span className="text-[9px] font-normal">{isPlanSelfPgLocked ? 'Plan Locked' : 'Razorpay / Cashfree'}</span>
                  </button>
                </div>
              </div>

              {/* SHOP UPI */}
              <div className="p-3 bg-gradient-to-br from-emerald-50 to-teal-50/70 border border-emerald-200 rounded-2xl space-y-2.5">
                <div>
                  <label className="block font-bold text-emerald-950 flex items-center gap-1.5 mb-1">
                    <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                    <span>💸 Shop Direct UPI ID (Exact-Amount QR)</span>
                  </label>
                  <input type="text" placeholder="e.g. yourname@okaxis" value={upiId} onChange={(e) => setUpiId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-emerald-300 font-mono text-emerald-950 bg-white font-bold outline-none focus:ring-2 focus:ring-emerald-500" />
                </div>
                <div>
                  <label className="block font-bold text-emerald-950 mb-1">🏦 UPI Registered Banking Name</label>
                  <input type="text" placeholder="e.g. RAJANEESH T / RTS DIGITAL SEVA" value={upiName} onChange={(e) => setUpiName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-emerald-300 text-emerald-950 bg-white font-bold outline-none focus:ring-2 focus:ring-emerald-500" />
                </div>
              </div>

              {/* OWN GATEWAY */}
              {!isPlanSelfPgLocked && activePaymentChannel === 'own_gateway' && (
                <div className="p-3.5 bg-gradient-to-br from-indigo-50 to-purple-50/70 border border-indigo-200 rounded-2xl space-y-2.5">
                  <span className="font-extrabold text-indigo-950 flex items-center gap-1.5 text-xs">
                    <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
                    <span>⚡ Individual Shop Payment Gateway</span>
                  </span>
                  <div>
                    <label className="block text-[11px] font-bold text-indigo-950 mb-1">Select Gateway Provider</label>
                    <select value={gatewayProvider} onChange={(e) => setGatewayProvider(e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-indigo-300 bg-white font-bold text-indigo-950 outline-none">
                      <option value="cashfree">Cashfree Payments</option>
                      <option value="razorpay">Razorpay Payment Gateway</option>
                      <option value="phonepe">PhonePe PG</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-indigo-950 mb-1">
                      {gatewayProvider === 'razorpay' ? 'Razorpay Key ID (e.g. rzp_live_...)' : 'App ID / Merchant Key ID'}
                    </label>
                    <input type="text" value={gatewayKeyId} onChange={(e) => setGatewayKeyId(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-indigo-300 font-mono text-xs bg-white text-slate-900 outline-none" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-indigo-950 mb-1">Secret Key / Salt Key (Locked on Server)</label>
                    <input type="password" placeholder={gatewayKeyId ? '•••••••••••••••• (Saved & Locked)' : 'Enter Secret Key'} value={gatewayKeySecret} onChange={(e) => setGatewayKeySecret(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-indigo-300 font-mono text-xs bg-white text-slate-900 outline-none" />
                  </div>
                </div>
              )}

              {/* DISCLAIMER */}
              <div className="p-3 bg-amber-50/80 border border-amber-300 rounded-2xl space-y-1 text-[10px] text-amber-950">
                <p className="font-extrabold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Payment Gateway, Settlement &amp; Refund Disclaimer</span>
                </p>
                <p className="leading-relaxed">
                  Settlements follow gateway schedules and{' '}
                  <Link to="/vendor-policy" target="_blank" className="underline font-bold text-amber-900">Vendor Policy</Link>.
                </p>
              </div>

              {/* 8 PM STATEMENT */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                    <Mail className="w-3.5 h-3.5 text-emerald-600" />
                    <span>🕗 Daily 8:00 PM Statement Email</span>
                  </span>
                </div>
                <button type="button" onClick={() => setDailyStatementEnabled(!dailyStatementEnabled)} className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${dailyStatementEnabled ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-200 text-slate-600'}`}>
                  {dailyStatementEnabled ? 'ON (8 PM)' : 'OFF'}
                </button>
              </div>

              {/* PIN GATE */}
              <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-2xl space-y-2.5">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                    <span>🔐 Counter PIN Protection</span>
                  </div>
                  <button type="button" disabled={isPlanPinGateLocked} onClick={() => setIsPinProtected(!isPinProtected)} className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${isPlanPinGateLocked ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : isPinProtected ? 'bg-amber-500 text-white shadow-sm' : 'bg-slate-200 text-slate-600'}`}>
                    {isPlanPinGateLocked ? 'LOCKED' : isPinProtected ? 'ENABLED' : 'DISABLED'}
                  </button>
                </div>
                {!isPlanPinGateLocked && isPinProtected && (
                  <input type="text" maxLength={6} value={counterPin} onChange={(e) => setCounterPin(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-amber-300 font-mono font-bold text-amber-950 text-center tracking-widest text-sm bg-white outline-none focus:ring-2 focus:ring-amber-500" />
                )}
              </div>

              {/* AUTO-PILOT / MANUAL */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <span className="font-bold text-slate-800 block text-xs">⚡ Print Execution Mode</span>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setAutoPrintEnabled(true)} className={`py-2 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-1 border transition ${autoPrintEnabled ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'}`}>
                    <Play className="w-3.5 h-3.5" />
                    <span>🤖 Auto-Pilot</span>
                  </button>
                  <button type="button" onClick={() => setAutoPrintEnabled(false)} className={`py-2 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-1 border transition ${!autoPrintEnabled ? 'bg-amber-600 text-white border-amber-600 shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'}`}>
                    <Pause className="w-3.5 h-3.5" />
                    <span>✋ Manual Approval</span>
                  </button>
                </div>
              </div>

              {/* SMART SORTED PRINTER CHECKBOX LIST */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-bold text-slate-800">
                    🖨️ Select Primary A4 Printer
                  </label>
                  {installedPrinters.length > 0 && (
                    <span className="text-[9px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      {installedPrinters.length} Live
                    </span>
                  )}
                </div>

                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {mergedPrinters.map((printerName) => {
                    const isLive = installedPrinters.includes(printerName);
                    const isVirtual = isVirtualPrinterName(printerName);
                    const isSelected = !isCustomPrinter && targetPrinter === printerName;
                    return (
                      <label
                        key={printerName}
                        className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-[11px] cursor-pointer transition ${
                          isSelected
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold'
                            : isVirtual
                            ? 'bg-slate-100/70 border-slate-200 text-slate-500'
                            : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {
                              setIsCustomPrinter(false);
                              setTargetPrinter(printerName);
                            }}
                            className="w-4 h-4 accent-emerald-600 rounded shrink-0"
                          />
                          <span className="truncate">{printerName}</span>
                        </div>
                        <span
                          className={`text-[9px] font-black px-1.5 py-0.5 rounded shrink-0 ${
                            isVirtual
                              ? 'bg-amber-100 text-amber-800'
                              : isLive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {isVirtual ? 'Virtual' : isLive ? '🟢 Live' : 'Driver'}
                        </span>
                      </label>
                    );
                  })}

                  <label
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-[11px] cursor-pointer ${
                      isCustomPrinter
                        ? 'bg-emerald-50 border-emerald-500 font-bold text-emerald-950'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isCustomPrinter}
                      onChange={() => {
                        setIsCustomPrinter(true);
                        setTargetPrinter('');
                      }}
                      className="w-4 h-4 accent-emerald-600 rounded shrink-0"
                    />
                    <span>➕ Other Printer (Type Custom Name)</span>
                  </label>
                </div>

                {isCustomPrinter && (
                  <input
                    type="text"
                    placeholder="Type exact Windows printer name"
                    value={targetPrinter}
                    onChange={(e) => setTargetPrinter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-emerald-400 bg-white outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
                  />
                )}

                <div className="pt-2 border-t border-slate-200">
                  <label className="block font-bold text-slate-700 mb-1">📸 Separate Photo / Color Printer (Optional)</label>
                  <select
                    value={photoPrinter}
                    onChange={(e) => setPhotoPrinter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none font-semibold bg-white text-slate-800"
                  >
                    <option value="">Same as Primary Printer</option>
                    {mergedPrinters.map((printerName) => {
                      const isLive = installedPrinters.includes(printerName);
                      const isVirtual = isVirtualPrinterName(printerName);
                      return (
                        <option key={`photo-${printerName}`} value={printerName}>
                          {isVirtual ? `${printerName} (Virtual)` : isLive ? `🟢 ${printerName}` : printerName}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">🧹 Auto-Delete Files</label>
                <select value={autoDeleteHours} onChange={(e) => setAutoDeleteHours(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none font-bold bg-white">
                  <option value={1}>Auto-delete after 1 Hour</option>
                  <option value={4}>Auto-delete after 4 Hours</option>
                  <option value={12}>Auto-delete after 12 Hours</option>
                  <option value={24}>Auto-delete after 24 Hours</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">📢 Counter Collection Notice</label>
                <input type="text" placeholder="e.g. Collect prints at Counter 1" value={counterNotice} onChange={(e) => setCounterNotice(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none" />
              </div>

              <button type="submit" disabled={saving} className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black rounded-xl transition flex items-center justify-center gap-1.5 mt-2 shadow-lg shadow-emerald-600/25">
                <Save className="w-4 h-4" />
                <span>{saving ? '⏳ Saving...' : saveSuccess ? '✅ Saved Successfully!' : '💾 Save Settings'}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Column */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border-2 border-emerald-200/80 shadow-md overflow-hidden">
            <div className="p-4 bg-gradient-to-r from-emerald-50 via-teal-50/70 to-cyan-50 border-b border-emerald-100 flex flex-wrap justify-between items-center gap-2">
              <div>
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Printer className="w-4 h-4 text-emerald-600" />
                  <span>🖨️ Live Print Queue</span>
                </h2>
                <p className="text-[11px] text-slate-600">Select individual files or click Print Now on the specific file you want to print</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selectedOrderIds.length > 0 && (
                  <button type="button" onClick={handlePrintSelectedOrders} className="text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-full transition flex items-center gap-1.5 shadow-sm">
                    <Check className="w-3.5 h-3.5" />
                    <span>Print Selected ({selectedOrderIds.length})</span>
                  </button>
                )}
                <button type="button" onClick={handleEmergencyStopAllPrints} className="text-xs font-black bg-rose-600 hover:bg-rose-500 text-white px-3.5 py-1.5 rounded-full transition flex items-center gap-1.5 shadow-sm">
                  <Pause className="w-3.5 h-3.5" />
                  <span>🛑 Emergency Stop</span>
                </button>
                <button onClick={loadShopData} className="text-xs font-bold bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-200 px-3 py-1 rounded-full transition flex items-center gap-1 shadow-sm">
                  <RefreshCw className="w-3 h-3 text-emerald-600" />
                  <span>Refresh ({orders.length})</span>
                </button>
              </div>
            </div>

            {orders.length === 0 ? (
              <div className="p-10 text-center text-slate-400 text-xs space-y-1">
                <p className="text-2xl">📭</p>
                <p className="font-bold text-slate-600">No orders placed yet today.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 w-8">Select</th>
                      <th className="py-2.5 px-3">Order #</th>
                      <th className="py-2.5 px-3">Document</th>
                      <th className="py-2.5 px-3">Copies</th>
                      <th className="py-2.5 px-3">Amount</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-4 text-right">Counter Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {orders.map((o) => {
                      const needsApproval =
                        o.status === 'waiting_counter_approval' ||
                        o.status === 'pending' ||
                        o.status === 'held' ||
                        o.status === 'awaiting_payment';
                      const isChecked = selectedOrderIds.includes(o.id);
                      const isCurrentlyApproving = approvingIds.includes(o.id);

                      return (
                        <tr key={o.id} className={needsApproval ? 'bg-amber-50/80 font-semibold' : 'hover:bg-emerald-50/30'}>
                          <td className="py-3 px-3">
                            {needsApproval && (
                              <input type="checkbox" checked={isChecked} onChange={() => toggleSelectOrder(o.id)} className="w-4 h-4 accent-emerald-600 rounded cursor-pointer" />
                            )}
                          </td>
                          <td className="py-3 px-3 font-mono font-black text-slate-900">{o.order_number}</td>
                          <td className="py-3 px-3 truncate max-w-[150px]" title={o.file_name}>{o.file_name}</td>
                          <td className="py-3 px-3 font-bold">{o.copies}</td>
                          <td className="py-3 px-3 font-black text-emerald-800">₹{o.total_amount?.toFixed(2)}</td>
                          <td className="py-3 px-3">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase inline-block ${
                              o.status === 'completed' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                              o.status === 'printing' ? 'bg-blue-100 text-blue-800 animate-pulse border border-blue-200' :
                              o.status === 'cancelled' || o.status === 'rejected' || o.status === 'failed' ? 'bg-rose-100 text-rose-800 border border-rose-300' :
                              o.status === 'waiting_counter_approval' || o.status === 'awaiting_payment' ? 'bg-amber-100 text-amber-900 border border-amber-300' :
                              'bg-slate-100 text-slate-800'
                            }`}>
                              {o.status === 'waiting_counter_approval'
                                ? '⏳ HOLD: NEEDS APPROVAL'
                                : o.status === 'awaiting_payment'
                                ? '⏳ AWAITING PAYMENT'
                                : o.status}
                            </span>
                            {o.error_message && (
                              <span className="block text-[10px] font-bold text-rose-600 mt-1 max-w-[180px] leading-tight">
                                ⚠️ {o.error_message}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {needsApproval ? (
                                <button type="button" disabled={isCurrentlyApproving} onClick={() => handleApproveOrder(o)} className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl font-black text-[11px] flex items-center gap-1 shadow-md">
                                  <Check className="w-3.5 h-3.5" />
                                  <span>{isCurrentlyApproving ? 'Sending...' : '🖨️ Print'}</span>
                                </button>
                              ) : o.status === 'completed' ? (
                                <span className="text-[10px] font-extrabold text-emerald-600 mr-1">✅ Printed</span>
                              ) : o.status === 'paid' || o.status === 'printing' ? (
                                <>
                                  <span className="text-[10px] font-mono font-bold text-blue-600 animate-pulse">⏳ Spooling...</span>
                                  {o.status === 'printing' && (
                                    <button type="button" onClick={() => handleRequeueOrder(o)} className="px-2.5 py-1.5 bg-blue-100 hover:bg-blue-200 text-blue-900 border border-blue-300 rounded-xl font-bold text-[10px]">
                                      ↻ Retry
                                    </button>
                                  )}
                                  <button type="button" onClick={() => handleRejectOrder(o)} className="px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-xl font-bold text-[10px]">
                                    ⏹️ Stop
                                  </button>
                                </>
                              ) : null}

                              <button type="button" onClick={() => handleCancelAndDeleteOrder(o)} className="p-1.5 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-xl transition" title="Delete file permanently">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* CASHFREE EASY SPLIT VENDOR ONBOARDING */}
          <div className="bg-gradient-to-br from-white via-teal-50/50 to-emerald-50/50 rounded-3xl p-5 sm:p-6 border-2 border-teal-200 shadow-md space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-teal-100 pb-3.5">
              <div>
                <h2 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-teal-600" />
                  <span>🏦 Cashfree Easy Split Vendor Onboarding &amp; Payouts</span>
                </h2>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Accept online customer payments without needing your own payment gateway—payouts settle directly to your bank account or UPI ID.
                </p>
              </div>
              <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-full border ${
                isEasySplitVerified ? 'bg-emerald-100 text-emerald-800 border-emerald-300' :
                splitVendorStatus === 'pending' ? 'bg-amber-100 text-amber-800 border-amber-300' :
                splitVendorStatus === 'rejected' ? 'bg-rose-100 text-rose-800 border-rose-300' :
                'bg-slate-100 text-slate-700 border-slate-300'
              }`}>
                {isEasySplitVerified ? `✅ Verified Vendor (${cashfreeVendorId})` : splitVendorStatus === 'pending' ? '⏳ Pending Verification' : '🆕 Not Applied Yet'}
              </span>
            </div>

            {isEasySplitVerified && (
              <div className="p-3.5 rounded-2xl bg-emerald-950 text-white flex flex-wrap items-center justify-between gap-3 shadow">
                <div className="space-y-0.5 text-xs">
                  <p className="font-black text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Cashfree Easy Split Vendor Account Verified!</span>
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Vendor ID: <code className="font-mono font-bold text-amber-300">{cashfreeVendorId}</code> • Switch Easy Split ON or OFF anytime and click <strong>Save Settings</strong>.
                  </p>
                </div>
                <button type="button" onClick={() => setActivePaymentChannel(activePaymentChannel === 'easy_split' ? 'cash' : 'easy_split')} className={`px-4 py-2 rounded-xl font-black text-xs transition ${activePaymentChannel === 'easy_split' ? 'bg-emerald-400 text-slate-950 shadow' : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'}`}>
                  {activePaymentChannel === 'easy_split' ? '✅ Easy Split: ON' : '⏸️ Easy Split: OFF'}
                </button>
              </div>
            )}

            <form onSubmit={handleSubmitVendorOnboarding} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">🏪 Shop / Legal Business Name *</label>
                  <input type="text" required value={shopName} onChange={(e) => setShopName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold outline-none focus:border-teal-600" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">🏢 Business Type *</label>
                  <select value={vendorBusinessType} onChange={(e) => setVendorBusinessType(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold outline-none focus:border-teal-600">
                    <option value="Individual / Sole Proprietorship">Individual / Sole Proprietorship</option>
                    <option value="Partnership Firm">Partnership Firm</option>
                    <option value="LLP">LLP</option>
                    <option value="Private Limited">Private Limited</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">🆔 Preferred Cashfree Vendor ID</label>
                  <input type="text" disabled={isEasySplitVerified} value={isEasySplitVerified ? cashfreeVendorId : preferredVendorId} onChange={(e) => setPreferredVendorId(sanitizeVendorIdInput(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono uppercase outline-none disabled:bg-slate-100" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">⏱️ Preferred Settlement Cycle</label>
                  <select value={preferredSettlementCycle} onChange={(e) => setPreferredSettlementCycle(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold outline-none">
                    <option value="T+1">T+1 Business Day</option>
                    <option value="T+2">T+2 Business Days</option>
                  </select>
                </div>
              </div>

              <div className="p-3.5 bg-white border border-teal-200 rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-teal-950">💸 Settlement Payout Destination *</span>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => setVendorSettlementMethod('bank')} className={`px-3 py-1 rounded-lg font-bold text-[11px] ${vendorSettlementMethod === 'bank' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'}`}>🏦 Bank</button>
                    <button type="button" onClick={() => setVendorSettlementMethod('upi')} className={`px-3 py-1 rounded-lg font-bold text-[11px] ${vendorSettlementMethod === 'upi' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'}`}>📱 UPI</button>
                  </div>
                </div>
                {vendorSettlementMethod === 'bank' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input type="text" placeholder="Account Holder Name" value={bankAccountName} onChange={(e) => setBankAccountName(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs outline-none" />
                    <input type="text" placeholder="Account Number" value={bankAccountNumber} onChange={(e) => setBankAccountNumber(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-mono text-xs outline-none" />
                    <input type="text" maxLength={11} placeholder="IFSC Code" value={bankIfsc} onChange={(e) => setBankIfsc(e.target.value.toUpperCase())} className="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-mono uppercase text-xs outline-none" />
                  </div>
                ) : (
                  <input type="text" placeholder="Verified UPI ID" value={upiId} onChange={(e) => setUpiId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-mono font-bold text-xs outline-none" />
                )}
              </div>

              <div className="p-3.5 bg-slate-900 text-slate-200 rounded-2xl space-y-2 border border-slate-700">
                <button type="button" onClick={() => setShowPolicySummary(!showPolicySummary)} className="text-xs font-black text-emerald-300 inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Vendor Terms &amp; Refund Policy Summary</span>
                  {showPolicySummary ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
                {showPolicySummary && (
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Payouts settle in T+1 to T+2 business days per Cashfree &amp; Vendor Policy. Customer files must be deleted after fulfillment.
                  </p>
                )}
                <label className="flex items-start gap-2.5 pt-1 cursor-pointer text-[11px] text-white font-semibold">
                  <input type="checkbox" required checked={vendorPolicyAccepted} onChange={(e) => setVendorPolicyAccepted(e.target.checked)} className="mt-0.5 w-4 h-4 accent-emerald-500 rounded" />
                  <span>I agree to the <Link to="/vendor-policy" target="_blank" className="text-emerald-300 underline font-bold">Vendor Terms, Settlement &amp; Refund Policy</Link>.</span>
                </label>
              </div>

              <button type="submit" disabled={submittingVendorApplication || !vendorPolicyAccepted} className="w-full py-3 bg-gradient-to-r from-teal-600 to-emerald-600 disabled:bg-slate-300 text-white font-black rounded-xl transition flex items-center justify-center gap-2 shadow-md">
                <CheckCircle2 className="w-4 h-4" />
                <span>{submittingVendorApplication ? '⏳ Submitting...' : '🚀 Submit Easy Split Onboarding'}</span>
              </button>
            </form>
          </div>

          {/* DYNAMIC PAGE RATE */}
          <div className="bg-gradient-to-br from-white via-amber-50/40 to-emerald-50/40 rounded-3xl p-5 border-2 border-amber-200/80 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-600" />
                <span>💰 Dynamic Page Rate</span>
              </h2>
              <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">⚡ Auto-saves</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {pricing.map((rule) => (
                <div key={rule.id} className={`p-3 rounded-2xl border shadow-sm space-y-1.5 ${rule.is_color ? 'bg-gradient-to-br from-pink-50/70 to-amber-50/70 border-pink-200' : 'bg-white border-slate-200'}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold text-slate-800">{rule.is_color ? '🌈' : '⬛'} {rule.paper_size} {rule.is_color ? 'Color' : 'B&amp;W'}</span>
                    {savedRuleId === rule.id && <span className="text-[9px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">✓ Saved</span>}
                  </div>
                  <span className="text-[10px] text-slate-500 block">{rule.is_double_sided ? '🔄 Double-sided' : '📄 Single-sided'}</span>
                  <div className="flex items-center gap-1 pt-1">
                    <span className="text-xs font-black text-emerald-700">₹</span>
                    <input key={`${rule.id}-${rule.price_per_page}`} type="number" step="0.5" defaultValue={rule.price_per_page} onBlur={(e) => handleUpdatePrice(rule.id, parseFloat(e.target.value))} className="w-20 px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs font-black text-slate-900" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 30-DAY LEDGER */}
          <div className="bg-white rounded-3xl p-5 border-2 border-teal-200/80 shadow-md space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>📊 Print Earnings &amp; Easy Split Settlement Ledger</span>
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" onClick={handlePrintStatementReport} className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-[11px]">🖨️ Print / PDF</button>
                <button type="button" disabled={sendingStatementEmail} onClick={() => handleSendStatementEmail(false)} className="px-3 py-1.5 bg-emerald-600 text-white font-bold rounded-xl text-[11px]">📧 Email</button>
                <button type="button" onClick={handleShareStatementWhatsApp} className="px-3 py-1.5 bg-emerald-500 text-slate-950 font-black rounded-xl text-[11px]">💬 WhatsApp</button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {(['today', '7days', '30days', 'custom'] as const).map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => setStatementRange(range)}
                  className={`px-2.5 py-1 rounded-lg font-bold ${
                    statementRange === range ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {range === 'today' ? 'Today' : range === '7days' ? '7 Days' : range === '30days' ? '30 Days' : 'Custom'}
                </button>
              ))}
              {statementRange === 'custom' && (
                <>
                  <input type="date" value={customStartDate} onChange={(e) => setCustomStartDate(e.target.value)} className="px-2 py-1 border rounded-lg text-[11px]" />
                  <input type="date" value={customEndDate} onChange={(e) => setCustomEndDate(e.target.value)} className="px-2 py-1 border rounded-lg text-[11px]" />
                </>
              )}
              <select
                value={statementChannelFilter}
                onChange={(e) => setStatementChannelFilter(e.target.value as any)}
                className="ml-auto px-2.5 py-1 border rounded-lg font-bold text-slate-700 bg-white"
              >
                <option value="ALL">All Channels</option>
                <option value="DIRECT_SHOP">Direct Shop</option>
                <option value="EASY_SPLIT">Easy Split</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div className="bg-emerald-50 border border-emerald-300 p-3 rounded-2xl">
                <span className="text-[10px] font-black uppercase text-emerald-800 block">💰 Gross Collection</span>
                <span className="text-lg font-black font-mono text-emerald-950">₹{totalPeriodRevenue.toFixed(2)}</span>
              </div>
              <div className="bg-blue-50 border border-blue-200 p-3 rounded-2xl">
                <span className="text-[10px] font-black uppercase text-blue-800 block">🏦 Direct Shop</span>
                <span className="text-lg font-black font-mono text-slate-900">₹{directShopRevenue.toFixed(2)}</span>
              </div>
              <div className="bg-amber-50 border border-amber-200 p-3 rounded-2xl">
                <span className="text-[10px] font-black uppercase text-amber-800 block">🧾 Est. Platform Fee</span>
                <span className="text-lg font-black font-mono text-amber-950">₹{splitBreakdown.estimatedPlatformFee.toFixed(2)}</span>
              </div>
              <div className="bg-teal-50 border border-teal-300 p-3 rounded-2xl">
                <span className="text-[10px] font-black uppercase text-teal-800 block">⚡ Est. Net Split Payout</span>
                <span className="text-lg font-black font-mono text-teal-950">₹{splitBreakdown.estimatedNetPayout.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* SAVE SETTINGS CONFIRMATION / ERROR POPUP */}
      {savePopup && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className={`bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border-2 ${
            savePopup.type === 'success' ? 'border-emerald-300' : 'border-rose-300'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  savePopup.type === 'success' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}>
                  {savePopup.type === 'success' ? <CheckCircle2 className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
                </div>
                <h3 className="text-base font-black text-slate-900">{savePopup.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSavePopup(null)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {savePopup.type === 'success' ? (
              <ul className="space-y-1.5 bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-xs text-emerald-950">
                {savePopup.changes.map((line, i) => (
                  <li key={i} className="flex items-start gap-2 font-semibold">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 text-xs text-rose-900 font-semibold leading-relaxed">
                {savePopup.errorMessage}
              </div>
            )}

            <button
              type="button"
              onClick={() => setSavePopup(null)}
              className={`w-full py-2.5 rounded-xl font-black text-xs text-white transition ${
                savePopup.type === 'success' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'
              }`}
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* DIRECT PRINT KIOSK MODAL (PREMIUM STAFF PC UPLOAD) */}
      {directPrintOpen && !isPlanDirectPrintLocked && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border-2 border-sky-300">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <UploadCloud className="w-5 h-5 text-sky-600" />
                  <span>Direct Print Kiosk (Counter PC)</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Upload walk-in files straight into <strong>RTS Print Agent</strong> without customer QR payment.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDirectPrintOpen(false)}
                className="p-1.5 rounded-xl bg-slate-100 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <PrintStudioEngine
              mode="counter_direct"
              shop={shop}
              pricingRules={pricing}
              onClose={() => setDirectPrintOpen(false)}
              onUpgradeRequired={() => {
                setDirectPrintOpen(false);
                setShowUpgradeModal(true);
              }}
              onJobQueued={async (orderNumber, count) => {
                await loadShopData();
                alert(`✅ Sent ${count} file(s) to Live Print Queue (${orderNumber})!`);
              }}
            />
          </div>
        </div>
      )}

      {/* MULTI-PHOTO A4 GRID MODAL (2, 4, 6, 8, CUSTOM) */}
      <VendorPhotoGridModal
        open={photoGridOpen && !isPlanDirectPrintLocked}
        onClose={() => setPhotoGridOpen(false)}
        shop={{ id: shop.id, name: shop.name }}
        onJobQueued={async (orderNumber, count) => {
          await loadShopData();
          alert(`✅ Sent ${count} photo(s) as A4 grid to Live Print Queue (${orderNumber})!`);
        }}
      />

      {/* UPGRADE / AUTOPAY MODAL */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border-2 border-emerald-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900">🚀 Upgrade / Renew {shop.name}</h3>
              <button type="button" onClick={() => setShowUpgradeModal(false)} className="p-1.5 rounded-xl bg-slate-100 text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <select value={selectedUpgradePlanSlug} onChange={(e) => setSelectedUpgradePlanSlug(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border-2 border-emerald-500/50 bg-slate-50 font-extrabold text-xs text-slate-900">
              {upgradePlans.map((plan) => (
                <option key={plan.plan_slug} value={plan.plan_slug}>
                  {plan.name} — ₹{plan.offer_price} / {plan.billing_period} ({plan.days} Days)
                </option>
              ))}
            </select>

            {canShowAutopayOption && (
              <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-black text-sky-950">🔁 Cashfree UPI AutoPay Mandate</span>
                  <button
                    type="button"
                    onClick={() => setUseAutopayInUpgrade(!useAutopayInUpgrade)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black ${
                      useAutopayInUpgrade ? 'bg-sky-600 text-white' : 'bg-white text-slate-700 border border-slate-300'
                    }`}
                  >
                    {useAutopayInUpgrade ? 'AutoPay ON' : 'One-Time Only'}
                  </button>
                </div>
                {useAutopayInUpgrade && (
                  <>
                    <p className="text-[10px] text-sky-900 leading-relaxed">
                      RBI e-Mandate disclosure: One-time mandate approval in your UPI app; debits up to ₹15,000 require no repeat PIN; 24-hour pre-debit alert before each charge; pause or revoke anytime in your UPI app.
                    </p>
                    <label className="flex items-start gap-2 text-[11px] font-bold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rbiMandateAccepted}
                        onChange={(e) => setRbiMandateAccepted(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-sky-600"
                      />
                      <span>I accept the RBI e-Mandate terms for monthly AutoPay.</span>
                    </label>
                  </>
                )}
              </div>
            )}

            <div className="flex gap-2">
              <button type="button" onClick={() => setShowUpgradeModal(false)} className="w-1/3 py-3 rounded-xl border border-slate-200 font-bold text-xs text-slate-600">Cancel</button>
              <button type="button" disabled={upgradingSubscription} onClick={handleProceedUpgradePayment} className="w-2/3 py-3 bg-emerald-600 text-white font-black rounded-xl text-xs">
                {upgradingSubscription
                  ? '⏳ Opening...'
                  : canShowAutopayOption && useAutopayInUpgrade
                  ? `🔁 Enable AutoPay (₹${activeUpgradePlanObj?.offer_price || 199}) →`
                  : `💳 Pay ₹${activeUpgradePlanObj?.offer_price || 199} →`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUPPORT WIDGET */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
        {supportOpen && (
          <div className="w-[360px] max-w-[calc(100vw-24px)] bg-white text-slate-800 rounded-3xl shadow-2xl border border-slate-200 overflow-hidden mb-3 flex flex-col">
            <div className="bg-gradient-to-r from-[#0b3b42] to-[#0b5c58] text-white px-4 py-3.5 flex items-center justify-between">
              <h4 className="font-extrabold text-xs sm:text-sm text-white">RTS Shop Admin Support</h4>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => setFaqLang(faqLang === 'en' ? 'ml' : 'en')} className="px-2 py-1 rounded-lg bg-white/15 text-[10px] font-bold text-emerald-200 flex items-center gap-1">
                  <Languages className="w-3 h-3" />
                  <span>{faqLang === 'en' ? 'മലയാളം' : 'EN'}</span>
                </button>
                <button type="button" onClick={() => setSupportOpen(false)} className="p-1 text-slate-300 hover:text-white"><X className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="grid grid-cols-2 bg-slate-100 p-1 border-b border-slate-200 text-xs font-extrabold">
              <button type="button" onClick={() => setSupportTab('faq')} className={`py-2 rounded-xl flex items-center justify-center gap-1.5 ${supportTab === 'faq' ? 'bg-white text-[#0b3b42] shadow-sm' : 'text-slate-500'}`}>
                <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>📖 12 Help FAQs</span>
              </button>
              <button type="button" onClick={() => setSupportTab('livechat')} className={`py-2 rounded-xl flex items-center justify-center gap-1.5 ${supportTab === 'livechat' ? 'bg-[#0b5c58] text-white shadow-sm' : 'text-slate-500'}`}>
                <MessageCircle className="w-3.5 h-3.5" />
                <span>💬 Live Chat</span>
              </button>
            </div>
            {supportTab === 'faq' ? (
              <div className="p-3.5 max-h-[340px] overflow-y-auto space-y-2.5 bg-slate-50 text-xs">
                <div className="bg-white border-2 border-emerald-500/40 rounded-2xl p-3 space-y-1">
                  <span className="text-[10px] font-black uppercase text-emerald-700 block">{faqLang === 'en' ? currentSelectedFaq.qEn : currentSelectedFaq.qMl}</span>
                  <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">{faqLang === 'en' ? currentSelectedFaq.aEn : currentSelectedFaq.aMl}</p>
                </div>
                {SHOP_ADMIN_FAQS.map((item) => (
                  <button key={item.id} type="button" onClick={() => setSelectedFaqId(item.id)} className={`w-full text-left px-3 py-2 rounded-xl font-bold text-[11px] border ${item.id === selectedFaqId ? 'bg-[#0b5c58] text-white border-[#0b5c58]' : 'bg-white text-slate-800 border-slate-200'}`}>
                    {faqLang === 'en' ? item.qEn : item.qMl}
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-3.5 bg-slate-50 space-y-2.5 text-xs">
                {!shopChatSessionId ? (
                  <button type="button" disabled={startingShopChat} onClick={handleStartShopLiveChat} className="w-full py-2.5 bg-[#0b4b54] text-white font-extrabold text-xs rounded-xl">
                    {startingShopChat ? 'Connecting...' : 'Start Live Chat with Super Admin →'}
                  </button>
                ) : (
                  <>
                    <div className="max-h-[260px] overflow-y-auto space-y-2 pr-1">
                      {shopChatMessages.map((m) => (
                        <div
                          key={m.id}
                          className={`p-2.5 rounded-2xl text-[11px] leading-relaxed ${
                            m.sender === 'user'
                              ? 'bg-emerald-600 text-white ml-8'
                              : 'bg-white border border-slate-200 text-slate-800 mr-8'
                          }`}
                        >
                          <p>{m.text}</p>
                          {m.time && <span className="text-[9px] opacity-75 block mt-1">{m.time}</span>}
                        </div>
                      ))}
                    </div>
                    <form onSubmit={handleSendShopLiveMessage} className="flex gap-2">
                      <input type="text" placeholder="Type message..." value={shopChatInput} onChange={(e) => setShopChatInput(e.target.value)} className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-full" />
                      <button type="submit" disabled={sendingShopChat} className="px-4 py-2 bg-[#0b5c58] text-white font-bold text-xs rounded-full">Send</button>
                    </form>
                  </>
                )}
                <div ref={shopChatEndRef} />
              </div>
            )}
          </div>
        )}
        <button type="button" onClick={() => setSupportOpen(!supportOpen)} className="px-4 py-3 rounded-full bg-gradient-to-r from-emerald-600 to-teal-700 text-white font-extrabold text-xs shadow-xl flex items-center gap-2">
          <MessageCircle className="w-4 h-4" />
          <span>💬 Shop Help &amp; Super Admin Chat</span>
        </button>
      </div>
    </div>
  );
}
// ======================== END OF PART 2 OF 2 ========================
