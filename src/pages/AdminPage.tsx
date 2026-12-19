import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { DEFAULT_SHOP_SLUG } from '@/lib/pricing';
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
  Scissors,
  Layers,
  Camera,
  UserSquare,
  UploadCloud,
  Sparkles,
  ShieldCheck,
  Zap,
  Image as ImageIcon,
  FileText,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertTriangle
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
  // Gateway, Split & 8 PM Statement Fields
  gateway_enabled?: boolean;
  gateway_provider?: string | null;
  gateway_key_id?: string | null;
  gateway_key_secret?: string | null;
  split_payment_enabled?: boolean;
  bank_account_name?: string | null;
  bank_account_number?: string | null;
  bank_ifsc?: string | null;
  daily_statement_enabled?: boolean;
  // Cashfree Easy Split Vendor Onboarding Fields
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
  // Duplex & ID Card 2-in-1 / Passport Custom Rate Fields
  duplex_supported?: boolean;
  id_card_bw_price?: number | null;
  id_card_color_price?: number | null;
  passport_bw_price?: number | null;
  passport_color_price?: number | null;
  // Kiosk Feature Controls (Shop Admin & Super Admin Plan Locks)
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
  // QR-Only Anti-Fraud Session Controls
  qr_only_enabled?: boolean;
  scan_session_minutes?: number | null;
  qr_scan_token?: string | null;
  direct_link_until?: string | null;
  max_pages_per_session?: number | null;
  max_copies_per_session?: number | null;
}

interface OrderRow {
  id: string;
  order_number: string;
  file_name: string;
  file_url?: string;
  total_amount: number;
  status: string;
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

const AGENT_DOWNLOAD_URL = "https://github.com/RTS-DIGITAL/rts-smart-print-live/releases/download/v1.0.0/RTS-Print-Setup.exe";
const MICROSOFT_STORE_URL = "https://apps.microsoft.com/detail/9P2C1QTM2853";
const IS_STORE_CERTIFIED = true;
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbytAx6dxUypNjcrwCHWh537MguDjcvVYqdduYfe4k9_d3-x_HW8xPwc3vxt2NxTpNs/exec";
const RAZORPAY_JS_URL = "https://checkout.razorpay.com/v1/checkout.js";
const CASHFREE_JS_URL = "https://sdk.cashfree.com/js/v3/cashfree.js";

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

const COMMON_PRINTERS = [
  "Microsoft Print to PDF",
  "Canon LBP2900",
  "Brother DCP-T730DW Printer",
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
  "POS-80-Printer"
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
  const [downloading, setDownloading] = useState(false);
  const [requestingUnlock, setRequestingUnlock] = useState(false);

  // Expired Shop Subscription Upgrade Modal States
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

  // Authentication & Automated Forgot Password State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginId, setLoginId] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState('');

  const [showForgotBox, setShowForgotBox] = useState(false);
  const [forgotUserId, setForgotUserId] = useState('');
  const [sendingReset, setSendingReset] = useState(false);
  const [forgotStatusMsg, setForgotStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form State
  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [upiId, setUpiId] = useState('');
  const [upiName, setUpiName] = useState('');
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

  // Single Active Payment Channel ('cash' | 'upi_qr' | 'easy_split' | 'own_gateway')
  const [activePaymentChannel, setActivePaymentChannel] = useState<ActivePaymentChannel>('cash');

  // Self Payment Gateway (Razorpay / Cashfree / PhonePe)
  const [gatewayProvider, setGatewayProvider] = useState('cashfree');
  const [gatewayKeyId, setGatewayKeyId] = useState('');
  const [gatewayKeySecret, setGatewayKeySecret] = useState('');

  // Cashfree Easy Split Vendor Onboarding & Verification States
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
  const [uploadingVendorDocs, setUploadingVendorDocs] = useState(false);
  const [vendorPolicyAccepted, setVendorPolicyAccepted] = useState(false);
  const [vendorPolicyAcceptedAt, setVendorPolicyAcceptedAt] = useState<string | null>(null);
  const [showPolicySummary, setShowPolicySummary] = useState(false);
  const [submittingVendorApplication, setSubmittingVendorApplication] = useState(false);

  const [dailyStatementEnabled, setDailyStatementEnabled] = useState(true);

  // QR-Only Anti-Fraud Session States
  const [qrOnlyEnabled, setQrOnlyEnabled] = useState(false);
  const [scanSessionMinutes, setScanSessionMinutes] = useState<number>(10);
  const [qrScanToken, setQrScanToken] = useState<string>('');
  const [directLinkUntil, setDirectLinkUntil] = useState<string | null>(null);
  const [maxPagesPerSession, setMaxPagesPerSession] = useState<number>(50);
  const [maxCopiesPerSession, setMaxCopiesPerSession] = useState<number>(10);
  const [resettingQr, setResettingQr] = useState(false);

  // Kiosk Service Toggles (ID Card, Passport Photo, 2 Photos / 1 A4, Scan & PDF Tools)
  const [idCardEnabled, setIdCardEnabled] = useState(true);
  const [passportEnabled, setPassportEnabled] = useState(true);
  const [halfA4Enabled, setHalfA4Enabled] = useState(true);
  const [scanPdfEnabled, setScanPdfEnabled] = useState(true);

  // Duplex, ID Card 2-in-1 & Passport Photo Custom Pricing States
  const [duplexSupported, setDuplexSupported] = useState(true);
  const [idCardBwPrice, setIdCardBwPrice] = useState<number>(5);
  const [idCardColorPrice, setIdCardColorPrice] = useState<number>(15);
  const [passportBwPrice, setPassportBwPrice] = useState<number>(20);
  const [passportColorPrice, setPassportColorPrice] = useState<number>(40);

  // 1-Month Statement & Transaction Ledger States
  const [transactions, setTransactions] = useState<TransactionLedgerRow[]>([]);
  const [statementRange, setStatementRange] = useState<'today' | '7days' | '30days' | 'custom'>('today');
  const [statementChannelFilter, setStatementChannelFilter] = useState<'ALL' | 'EASY_SPLIT' | 'DIRECT_SHOP'>('ALL');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [sendingStatementEmail, setSendingStatementEmail] = useState(false);

  // Shop Admin Floating Help & Live Support Chat States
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

  const loadShopData = async () => {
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

      const savedPrinter = shopRes.target_printer_name || 'Microsoft Print to PDF';
      setTargetPrinter(savedPrinter);
      setIsCustomPrinter(Boolean(savedPrinter && !COMMON_PRINTERS.includes(savedPrinter)));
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

      if (ordersRes) setOrders(ordersRes);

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
        .select('chat_timeout_minutes')
        .eq('id', 1)
        .maybeSingle();

      if (announceData?.chat_timeout_minutes) {
        setChatTimeoutMinutes(Number(announceData.chat_timeout_minutes));
      }
    } catch (err) {
      console.error('Failed to load shop admin:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShopData();
  }, [activeSlug]);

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
        () => loadShopData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [shop?.id]);

  useEffect(() => {
    if (!shop || !dailyStatementEnabled || !shop.owner_email) return;

    const checkEightPmDigest = () => {
      const now = new Date();
      const todayKey = `rts_8pm_statement_${shop.id}_${now.toISOString().slice(0, 10)}`;
      if (now.getHours() >= 20 && !localStorage.getItem(todayKey)) {
        localStorage.setItem(todayKey, 'sent');
        handleSendStatementEmail(true);
      }
    };

    const digestInterval = setInterval(checkEightPmDigest, 60000);
    return () => clearInterval(digestInterval);
  }, [shop, dailyStatementEnabled, transactions]);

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

  // Optional Supporting Document Upload for Cashfree Easy Split Vendor Verification
  const handleUploadVendorDocs = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!shop || !e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    setUploadingVendorDocs(true);

    try {
      const uploadedPaths: string[] = [...vendorDocUrls];
      for (const file of files) {
        if (file.size > 5 * 1024 * 1024) {
          alert(`File "${file.name}" exceeds 5 MB limit and was skipped.`);
          continue;
        }
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `${shop.id}/${Date.now()}_${safeName}`;
        const { error: upErr } = await supabase.storage
          .from('vendor-kyc-docs')
          .upload(storagePath, file, { upsert: true });

        if (upErr) throw upErr;
        uploadedPaths.push(storagePath);
      }
      setVendorDocUrls(uploadedPaths);
    } catch (err: any) {
      alert('Document upload failed: ' + (err?.message || 'Check storage bucket permissions.'));
    } finally {
      setUploadingVendorDocs(false);
      e.target.value = '';
    }
  };

  // Submit Cashfree Easy Split Vendor Onboarding / Bank Change Re-Verification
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

      // Send email alert to Super Admin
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

  // Upgrade / Renew Subscription Payment Handler (Only for Expired Shops)
  const handleProceedUpgradePayment = async () => {
    if (!shop) return;
    const chosenPlan =
      upgradePlans.find((p) => p.plan_slug === selectedUpgradePlanSlug) || upgradePlans[0];
    if (!chosenPlan) return;

    setUpgradingSubscription(true);
    try {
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

      const activateShopAfterUpgrade = async (paymentRef: string) => {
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
            is_accepting_orders: true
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
              plan_pin_gate_allowed: true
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
              selectedPlan: `${chosenPlan.name} (RENEWED: ${paymentRef})`
            })
          });
        }

        setShowUpgradeModal(false);
        await loadShopData();
        alert(
          `🎉 Subscription Activated!\n\nYour shop "${shop.name}" is now ACTIVE for ${chosenPlan.days} days (${chosenPlan.name}).`
        );
      };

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

  const handleToggleQrOnlyMode = () => {
    const nextQrOnly = !qrOnlyEnabled;
    setQrOnlyEnabled(nextQrOnly);
    if (!nextQrOnly) {
      setDirectLinkUntil(new Date(Date.now() + 30 * 60 * 1000).toISOString());
    } else {
      setDirectLinkUntil(null);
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

      alert('✅ New QR Token generated and all previous scan sessions revoked! Click "Print Counter Standee" to print the new QR.');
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
        .update({
          download_requested: true
        })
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
      alert('Easy Split can be turned ON only after Super Admin approves your vendor onboarding and links your Cashfree Vendor ID.');
      return;
    }

    if (effectiveUpiQr && !upiId.trim()) {
      alert('Please enter your Shop UPI ID to activate Shop Direct UPI QR payment.');
      return;
    }

    if (effectiveSelfPg && !gatewayKeyId.trim()) {
      alert('Please enter your Individual Payment Gateway Key ID / App ID.');
      return;
    }

    setSaving(true);
    try {
      const cleanAdminPin = adminPin.trim() || '123456';
      const trimmedSecret = gatewayKeySecret.trim();

      const { error: secretSaveErr } = await supabase.functions.invoke('shop-gateway-checkout', {
        body: {
          action: 'save_shop_secrets',
          shopId: shop.id,
          adminPin: cleanAdminPin,
          gatewayKeySecret: effectiveSelfPg ? (trimmedSecret || undefined) : '',
          counterPin: counterPin.trim() || '1234',
        },
      });

      const effectiveDuplex = shop.plan_duplex_allowed === false ? false : duplexSupported;
      const effectivePinGate = shop.plan_pin_gate_allowed === false ? false : isPinProtected;

      const corePayload: Record<string, any> = {
        name: shopName,
        phone: phone,
        owner_email: ownerEmail,
        upi_id: upiId.trim(),
        upi_name: upiName.trim(),
        target_printer_name: targetPrinter.trim() || 'Microsoft Print to PDF',
        counter_notice: counterNotice,
        is_accepting_orders: isAccepting,
        require_payment: activePaymentChannel !== 'cash',
        is_pin_protected: effectivePinGate,
        counter_pin: counterPin,
        admin_pin: cleanAdminPin,
        auto_print_enabled: autoPrintEnabled,
        auto_delete_hours: autoDeleteHours,
        gateway_enabled: effectiveSelfPg,
        gateway_provider: effectiveSelfPg ? gatewayProvider : null,
        gateway_key_id: effectiveSelfPg ? (gatewayKeyId.trim() || null) : null,
        gateway_key_secret: effectiveSelfPg ? (secretSaveErr ? (trimmedSecret || null) : null) : null,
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
            photo_printer_name: photoPrinter.trim() || null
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
      loadShopData();
    } catch (err: any) {
      alert('Failed to save settings: ' + err.message);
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

      if (shop) {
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
      // 1. Mark cancelled first so the Windows Print Agent stops immediately
      await supabase
        .from('print_orders')
        .update({ status: 'cancelled' })
        .eq('id', orderRow.id);

      // 2. Remove the PDF from storage
      if (orderRow.file_url) {
        await supabase.storage.from('print-files').remove([orderRow.file_url]);
      }

      // 3. Delete the row from print_orders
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

  const handleUpdateCustomServiceRate = async (
    field: 'id_card_bw_price' | 'id_card_color_price' | 'passport_bw_price' | 'passport_color_price',
    newRate: number
  ) => {
    if (!shop || isNaN(newRate)) return;
    try {
      await supabase.from('shops').update({ [field]: newRate }).eq('id', shop.id);
      loadShopData();
    } catch {
      // Ignore if optional column not created yet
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

      if (statementRange === 'today') {
        return txTime >= startOfToday;
      }
      if (statementRange === '7days') {
        return txTime >= now.getTime() - 7 * 24 * 60 * 60 * 1000;
      }
      if (statementRange === '30days') {
        return txTime >= now.getTime() - 30 * 24 * 60 * 60 * 1000;
      }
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
              <div><strong>${isPinProtected ? '3' : '2'}. Select & Upload</strong> documents (${scanSessionMinutes} min session)</div>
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
  const elapsedSubscriptionDays = Math.floor((Date.now() - approvalDateMs) / (1000 * 60 * 60 * 24));
  const remainingSubscriptionDays = Math.max(0, (shop.subscription_days || 7) - elapsedSubscriptionDays);
  const isSubscriptionExpired = remainingSubscriptionDays <= 0 || shop.subscription_status === 'suspended';

  const isPlanIdLocked = shop.plan_id_card_allowed === false;
  const isPlanPassportLocked = shop.plan_passport_allowed === false;
  const isPlanHalfA4Locked = shop.plan_half_a4_allowed === false;
  const isPlanScanLocked = shop.plan_scan_pdf_allowed === false;
  const isPlanDuplexLocked = shop.plan_duplex_allowed === false;
  const isPlanSelfPgLocked = shop.plan_self_pg_allowed === false;
  const isPlanPinGateLocked = shop.plan_pin_gate_allowed === false;

  const isEasySplitVerified = splitVendorStatus === 'approved' && Boolean(cashfreeVendorId.trim());

  const staffPreviewToken = qrScanToken || shop.qr_scan_token || '';
  const staffKioskHref = staffPreviewToken
    ? `/shop/${shop.slug}?scan=${encodeURIComponent(staffPreviewToken)}`
    : `/shop/${shop.slug}`;

  const activeUpgradePlanObj =
    upgradePlans.find((p) => p.plan_slug === selectedUpgradePlanSlug) || upgradePlans[0];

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
                remainingSubscriptionDays <= 2 ? 'bg-amber-100 text-amber-800 border-amber-300' :
                'bg-emerald-100 text-emerald-900 border-emerald-300'
              }`}>
                ⏳ {isSubscriptionExpired ? 'Expired (Kiosk Paused)' : `${remainingSubscriptionDays} Days Left`}
              </span>
              {isSubscriptionExpired && (
                <button
                  type="button"
                  onClick={() => setShowUpgradeModal(true)}
                  className="text-[10px] font-black px-3 py-0.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 uppercase shadow transition flex items-center gap-1"
                >
                  <Zap className="w-3 h-3" />
                  <span>🚀 Upgrade Plan</span>
                </button>
              )}
            </div>
            <p className="text-[11px] text-emerald-300/90 font-medium">🖨️ Self-Service Document Print Kiosk</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

      {/* SUPER ADMIN IMPORTANT UPDATE / MESSAGE BANNER */}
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

      {/* TARGETED PARTICULAR SHOP HIDDEN TICKER BOX */}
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
          {/* PERMANENT AGENT PAIRING CODE CARD */}
          <div className="bg-gradient-to-br from-white via-emerald-50/60 to-teal-50/70 rounded-3xl p-5 border-2 border-emerald-200 shadow-md space-y-2.5">
            <span className="text-[10px] font-extrabold uppercase text-emerald-700 tracking-wider block">
              🔑 RTS Print Agent Pairing Code
            </span>
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xl font-mono font-black text-slate-900 tracking-widest bg-white px-3.5 py-1.5 rounded-xl border-2 border-emerald-300 shadow-inner">
                {shop.pairing_code || '---'}
              </span>
              <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase shadow-sm ${
                isSubscriptionExpired
                  ? 'bg-rose-500 text-white'
                  : shop.subscription_status === 'active'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-blue-500 text-white'
              }`}>
                {isSubscriptionExpired ? '⛔ EXPIRED' : `✅ ${shop.subscription_status}`}
              </span>
            </div>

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

          {/* RTS PRINT AGENT (MICROSOFT STORE & WINDOWS SETUP) CARD */}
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

                <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-[11px] text-amber-950 leading-relaxed">
                  <p className="font-extrabold">💡 First-time install note:</p>
                  <p>
                    If Windows shows <strong>"Windows protected your PC"</strong>, click{' '}
                    <span className="underline font-bold">More info</span> →{' '}
                    <strong>Run anyway</strong> to start the installer.
                  </p>
                </div>

                {isDownloadLocked && (
                  <div className="pt-2 border-t border-blue-200/60 space-y-2">
                    {shop.download_requested ? (
                      <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-xl text-center">
                        <p className="text-[11px] font-bold text-amber-900">
                          ⏳ Unlock Request Sent (Shop Code: {shop.pairing_code})
                        </p>
                        <p className="text-[10px] text-amber-700 mt-0.5">
                          Waiting for Super Admin approval to re-enable download.
                        </p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleRequestDownloadUnlock}
                        disabled={requestingUnlock}
                        className="w-full py-2 px-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white font-bold rounded-xl text-[11px] transition flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <Send className="w-3 h-3" />
                        <span>
                          {requestingUnlock
                            ? 'Sending Request...'
                            : `🔓 Request Re-Download (Code: ${shop.pairing_code})`}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                <p className="text-[10px] text-slate-500 leading-tight">
                  Maximum {maxDownloads} downloads allowed per shop for security. Request admin unlock if reinstalling on a new PC.
                </p>
              </>
            )}
          </div>

          {/* KIOSK SERVICE FEATURE CONTROLS (SHOP ADMIN & PLAN LOCKS) */}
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
                    {isPlanIdLocked && (
                      <span className="text-[9px] font-black text-amber-700">🔒 Upgrade Plan to Unlock</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isPlanIdLocked}
                  onClick={() => setIdCardEnabled(!idCardEnabled)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${
                    isPlanIdLocked
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : idCardEnabled
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isPlanIdLocked ? 'LOCKED' : idCardEnabled ? 'ACTIVE' : 'PAUSED'}
                </button>
              </div>

              <div className="p-2.5 bg-white border border-pink-200 rounded-2xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                  <Camera className="w-4 h-4 text-pink-600 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800 block">📸 Passport Photo (4 & 8 Pics)</span>
                    {isPlanPassportLocked && (
                      <span className="text-[9px] font-black text-amber-700">🔒 Upgrade Plan to Unlock</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isPlanPassportLocked}
                  onClick={() => setPassportEnabled(!passportEnabled)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${
                    isPlanPassportLocked
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : passportEnabled
                      ? 'bg-pink-600 text-white shadow-sm'
                      : 'bg-slate-200 text-slate-600'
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
                    {isPlanHalfA4Locked && (
                      <span className="text-[9px] font-black text-amber-700">🔒 Upgrade Plan to Unlock</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isPlanHalfA4Locked}
                  onClick={() => setHalfA4Enabled(!halfA4Enabled)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${
                    isPlanHalfA4Locked
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : halfA4Enabled
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isPlanHalfA4Locked ? 'LOCKED' : halfA4Enabled ? 'ACTIVE' : 'PAUSED'}
                </button>
              </div>

              <div className="p-2.5 bg-white border border-amber-200 rounded-2xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                  <UploadCloud className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800 block">📄 Scan & PDF Tools</span>
                    {isPlanScanLocked && (
                      <span className="text-[9px] font-black text-amber-700">🔒 Upgrade Plan to Unlock</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isPlanScanLocked}
                  onClick={() => setScanPdfEnabled(!scanPdfEnabled)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${
                    isPlanScanLocked
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : scanPdfEnabled
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-slate-200 text-slate-600'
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
                    {isPlanDuplexLocked && (
                      <span className="text-[9px] font-black text-amber-700">🔒 Upgrade Plan to Unlock</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isPlanDuplexLocked}
                  onClick={() => setDuplexSupported(!duplexSupported)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${
                    isPlanDuplexLocked
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : duplexSupported
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isPlanDuplexLocked ? 'LOCKED' : duplexSupported ? 'ACTIVE' : 'PAUSED'}
                </button>
              </div>
            </div>

            <p className="text-[10px] text-purple-900/80 leading-tight font-medium">
              💡 Click <strong>Save Settings</strong> below after toggling services to update your customer kiosk immediately.
            </p>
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
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">📧 Owner Email (Statements)</label>
                  <input
                    type="email"
                    placeholder="shop@gmail.com"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                  />
                </div>
              </div>

              {/* QR-ONLY KIOSK SECURITY & AUTO-CLOSE SESSION CONTROLS */}
              <div className="p-3.5 bg-gradient-to-br from-rose-50 to-orange-50/70 border border-rose-200 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-extrabold text-rose-950 flex items-center gap-1.5 text-xs">
                      <ShieldCheck className="w-3.5 h-3.5 text-rose-600" />
                      <span>🛡️ QR-Only Mode (Ban Direct Link)</span>
                    </span>
                    <span className="text-[10px] text-rose-800 block">
                      ON: Only counter QR scan opens kiosk. OFF: Link allowed for 30 min.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleQrOnlyMode}
                    className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition shrink-0 ${
                      qrOnlyEnabled
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'bg-emerald-600 text-white shadow-sm'
                    }`}
                  >
                    {qrOnlyEnabled ? 'ON (QR ONLY)' : 'OFF (LINK OPEN)'}
                  </button>
                </div>

                {!qrOnlyEnabled && directLinkUntil && (
                  <p className="text-[10px] font-bold text-amber-900 bg-amber-100/90 border border-amber-300 rounded-xl px-2.5 py-1.5">
                    ⏳ Direct link sharing is temporarily active until{' '}
                    {new Date(directLinkUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}, then auto-locks back to QR-Only.
                  </p>
                )}

                <div className="grid grid-cols-3 gap-2 pt-1 border-t border-rose-200/70">
                  <div>
                    <label className="block text-[10px] font-bold text-rose-950 mb-1">
                      ⏱️ Timeout
                    </label>
                    <select
                      value={scanSessionMinutes}
                      onChange={(e) => setScanSessionMinutes(Number(e.target.value))}
                      className="w-full px-2 py-1.5 rounded-xl border border-rose-300 bg-white font-bold text-slate-900 text-[11px] outline-none"
                    >
                      <option value={5}>5 Min</option>
                      <option value={10}>10 Min</option>
                      <option value={15}>15 Min</option>
                      <option value={20}>20 Min</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-rose-950 mb-1">
                      📄 Max Pages
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={maxPagesPerSession}
                      onChange={(e) => setMaxPagesPerSession(Number(e.target.value))}
                      className="w-full px-2 py-1.5 rounded-xl border border-rose-300 bg-white font-mono font-bold text-slate-900 text-center text-[11px] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-rose-950 mb-1">
                      📑 Max Copies
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={maxCopiesPerSession}
                      onChange={(e) => setMaxCopiesPerSession(Number(e.target.value))}
                      className="w-full px-2 py-1.5 rounded-xl border border-rose-300 bg-white font-mono font-bold text-slate-900 text-center text-[11px] outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-rose-200/70">
                  <span className="text-[10px] font-mono text-slate-600 truncate">
                    Standee Token: {qrScanToken || '---'}
                  </span>
                  <button
                    type="button"
                    disabled={resettingQr}
                    onClick={handleResetStandeeQr}
                    className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[10px] font-bold transition shrink-0"
                  >
                    {resettingQr ? 'Resetting...' : '🔄 Reset QR'}
                  </button>
                </div>

                <p className="text-[10px] text-rose-800 leading-tight">
                  Tip: If someone posts a photo of your counter QR online, keep <strong>Manual Approval</strong> ON so you check each order before printing.
                </p>
              </div>

              {/* 6-DIGIT ADMIN PIN FIELD */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5">
                <label className="block font-bold text-slate-800 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                  <span>🔐 Counter Admin PIN (6 Numbers)</span>
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={adminPin}
                  onChange={(e) => setAdminPin(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 font-mono text-center font-bold tracking-widest text-slate-900 bg-white outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-[10px] text-slate-500">
                  Password to log in to this shop admin panel. You can change this anytime and click Save Settings.
                </p>
              </div>

              {/* SINGLE ACTIVE CUSTOMER PAYMENT CHANNEL SELECTOR */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border-2 border-emerald-200 space-y-2.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-black text-slate-900 text-xs">💳 Active Customer Payment Method</span>
                  <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    1 Active Mode Only
                  </span>
                </div>
                <p className="text-[10px] text-slate-600 leading-tight">
                  Only <strong>one</strong> payment option is active on your customer kiosk at a time when you click Save Settings.
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setActivePaymentChannel('cash')}
                    className={`py-2 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-1 border transition ${
                      activePaymentChannel === 'cash'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Banknote className="w-4 h-4" />
                    <span>💵 Cash at Counter</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActivePaymentChannel('upi_qr')}
                    className={`py-2 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-1 border transition ${
                      activePaymentChannel === 'upi_qr'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <QrCode className="w-4 h-4" />
                    <span>📱 Shop UPI QR</span>
                  </button>

                  <button
                    type="button"
                    disabled={!isEasySplitVerified}
                    onClick={() => isEasySplitVerified && setActivePaymentChannel('easy_split')}
                    className={`py-2 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-1 border transition ${
                      !isEasySplitVerified
                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                        : activePaymentChannel === 'easy_split'
                        ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>⚡ Cashfree Easy Split</span>
                    <span className="text-[9px] font-normal">
                      {isEasySplitVerified ? 'Verified • Toggle Anytime' : 'Verify Below First'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={isPlanSelfPgLocked}
                    onClick={() => !isPlanSelfPgLocked && setActivePaymentChannel('own_gateway')}
                    className={`py-2 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-1 border transition ${
                      isPlanSelfPgLocked
                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                        : activePaymentChannel === 'own_gateway'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>🔐 Own Gateway</span>
                    <span className="text-[9px] font-normal">
                      {isPlanSelfPgLocked ? 'Plan Locked' : 'Razorpay / Cashfree'}
                    </span>
                  </button>
                </div>
              </div>

              {/* SHOP DIRECT UPI ID + REGISTERED BANKING NAME (Exact-Amount QR Display) */}
              <div className="p-3 bg-gradient-to-br from-emerald-50 to-teal-50/70 border border-emerald-200 rounded-2xl space-y-2.5">
                <div>
                  <label className="block font-bold text-emerald-950 flex items-center gap-1.5 mb-1">
                    <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                    <span>💸 Shop Direct UPI ID (Exact-Amount QR)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. yourname@okaxis, shop@okhdfcbank"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-emerald-300 font-mono text-emerald-950 bg-white font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-emerald-950 mb-1">
                    🏦 UPI Registered Banking Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. RAJANEESH T / RTS DIGITAL SEVA"
                    value={upiName}
                    onChange={(e) => setUpiName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-emerald-300 text-emerald-950 bg-white font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <p className="text-[10px] text-emerald-800 leading-tight">
                  When <strong>Shop UPI QR</strong> is active above, customers see a scannable QR code for the exact payable order amount (no raw UPI link).
                </p>
              </div>

              {/* INDIVIDUAL SHOP PAYMENT GATEWAY BOX (ONLY WHEN 'own_gateway' SELECTED) */}
              {!isPlanSelfPgLocked && activePaymentChannel === 'own_gateway' && (
                <div className="p-3.5 bg-gradient-to-br from-indigo-50 to-purple-50/70 border border-indigo-200 rounded-2xl space-y-2.5">
                  <span className="font-extrabold text-indigo-950 flex items-center gap-1.5 text-xs">
                    <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
                    <span>⚡ Individual Shop Payment Gateway</span>
                  </span>

                  <div>
                    <label className="block text-[11px] font-bold text-indigo-950 mb-1">Select Gateway Provider</label>
                    <select
                      value={gatewayProvider}
                      onChange={(e) => setGatewayProvider(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-indigo-300 bg-white font-bold text-indigo-950 outline-none"
                    >
                      <option value="cashfree">Cashfree Payments</option>
                      <option value="razorpay">Razorpay Payment Gateway</option>
                      <option value="phonepe">PhonePe PG</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-indigo-950 mb-1">
                      {gatewayProvider === 'razorpay' ? 'Razorpay Key ID (e.g. rzp_live_...)' : 'App ID / Merchant Key ID'}
                    </label>
                    <input
                      type="text"
                      placeholder={gatewayProvider === 'razorpay' ? 'rzp_live_xxxxxxxxxxxx' : 'Enter API Key / App ID'}
                      value={gatewayKeyId}
                      onChange={(e) => setGatewayKeyId(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-indigo-300 font-mono text-xs bg-white text-slate-900 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-indigo-950 mb-1">
                      Secret Key / Salt Key (Stored Privately on Server)
                    </label>
                    <input
                      type="password"
                      placeholder={gatewayKeyId ? '•••••••••••••••• (Saved Privately)' : 'Enter Secret Key'}
                      value={gatewayKeySecret}
                      onChange={(e) => setGatewayKeySecret(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-indigo-300 font-mono text-xs bg-white text-slate-900 outline-none"
                    />
                  </div>

                  <p className="text-[10px] text-indigo-800 leading-tight">
                    ✅ Customer payments settle directly through your {gatewayProvider.toUpperCase()} account. Only this single gateway runs when saved.
                  </p>
                </div>
              )}

              {/* PAYMENT GATEWAY, SETTLEMENT & REFUND DISCLAIMER */}
              <div className="p-3 bg-amber-50/80 border border-amber-300 rounded-2xl space-y-1 text-[10px] text-amber-950">
                <p className="font-extrabold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Payment Gateway, Settlement &amp; Refund Disclaimer</span>
                </p>
                <p className="leading-relaxed">
                  Gateway availability, UPI/QR clearing, and bank payouts follow the active payment gateway&apos;s settlement schedule (including T+1/T+2 cycles or deferred holds during verification/disputes). Tax/GST compliance remains the shop&apos;s responsibility, and refunds/chargebacks follow gateway and{' '}
                  <Link to="/vendor-policy" target="_blank" className="underline font-bold text-amber-900">
                    Vendor Policy
                  </Link>{' '}
                  rules.
                </p>
              </div>

              {/* DAILY 8:00 PM CONSOLIDATED EMAIL STATEMENT TOGGLE */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                    <Mail className="w-3.5 h-3.5 text-emerald-600" />
                    <span>🕗 Daily 8:00 PM Statement Email</span>
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    Sends 1 consolidated summary email daily at 8 PM
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDailyStatementEnabled(!dailyStatementEnabled)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${
                    dailyStatementEnabled ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {dailyStatementEnabled ? 'ON (8 PM)' : 'OFF'}
                </button>
              </div>

              {/* PRINTER DOUBLE-SIDED (DUPLEX) CAPABILITY TOGGLE */}
              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="font-bold text-blue-950 flex items-center gap-1.5 text-xs">
                    <Layers className="w-3.5 h-3.5 text-blue-600" />
                    <span>🔄 Printer Supports Double-Sided (Duplex)</span>
                  </span>
                  <span className="text-[10px] text-blue-700 block">
                    {isPlanDuplexLocked
                      ? '🔒 Locked by Super Admin Plan'
                      : 'Shows 1-Sided / 2-Sided & Front+Back A4 option on Kiosk'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isPlanDuplexLocked}
                  onClick={() => setDuplexSupported(!duplexSupported)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${
                    isPlanDuplexLocked
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : duplexSupported
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isPlanDuplexLocked ? 'LOCKED' : duplexSupported ? 'YES (ON)' : 'NO (1-SIDE ONLY)'}
                </button>
              </div>

              {/* ANTI-SPAM PIN GATE */}
              <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-2xl space-y-2.5">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-slate-900">
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                      <span>🔐 Counter PIN Protection</span>
                    </div>
                    {isPlanPinGateLocked && (
                      <span className="text-[9px] font-black text-amber-800 block">
                        🔒 Locked by Super Admin Plan
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={isPlanPinGateLocked}
                    onClick={() => setIsPinProtected(!isPinProtected)}
                    className={`px-2.5 py-1 rounded-xl text-[10px] font-black transition ${
                      isPlanPinGateLocked
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : isPinProtected
                        ? 'bg-amber-500 text-white shadow-sm'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {isPlanPinGateLocked ? 'LOCKED' : isPinProtected ? 'ENABLED' : 'DISABLED'}
                  </button>
                </div>

                {!isPlanPinGateLocked && isPinProtected && (
                  <div className="pt-1">
                    <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                      Set 4-Digit Access PIN:
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={counterPin}
                      onChange={(e) => setCounterPin(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-amber-300 font-mono font-bold text-amber-950 text-center tracking-widest text-sm bg-white outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                )}
              </div>

              {/* PRINT EXECUTION MODE */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <span className="font-bold text-slate-800 block text-xs">⚡ Print Execution Mode</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAutoPrintEnabled(true)}
                    className={`py-2 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-1 border transition ${
                      autoPrintEnabled 
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' 
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>🤖 Auto-Pilot</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAutoPrintEnabled(false)}
                    className={`py-2 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-1 border transition ${
                      !autoPrintEnabled 
                        ? 'bg-amber-600 text-white border-amber-600 shadow-sm' 
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>✋ Manual Approval</span>
                  </button>
                </div>
              </div>

              {/* TARGET COUNTER PRINTER + OPTIONAL PHOTO PRINTER */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-700 mb-1">🖨️ Primary A4 Document Printer</label>
                <select
                  value={isCustomPrinter ? 'CUSTOM' : targetPrinter}
                  onChange={(e) => {
                    if (e.target.value === 'CUSTOM') {
                      setIsCustomPrinter(true);
                      setTargetPrinter('');
                    } else {
                      setIsCustomPrinter(false);
                      setTargetPrinter(e.target.value);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none font-bold bg-white"
                >
                  {COMMON_PRINTERS.map((printerName) => (
                    <option key={printerName} value={printerName}>
                      {printerName}
                    </option>
                  ))}
                  <option value="CUSTOM">➕ Other Printer (Type Custom Name)</option>
                </select>

                {isCustomPrinter && (
                  <input
                    type="text"
                    placeholder="Type exact Windows printer name (e.g. Canon LBP2900)"
                    value={targetPrinter}
                    onChange={(e) => setTargetPrinter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-emerald-400 bg-emerald-50/30 outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
                  />
                )}

                <div className="pt-1">
                  <label className="block font-bold text-slate-700 mb-1">
                    📸 Separate Photo / Color Printer (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Leave empty to use Primary Printer"
                    value={photoPrinter}
                    onChange={(e) => setPhotoPrinter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">🧹 Auto-Delete Files</label>
                <select
                  value={autoDeleteHours}
                  onChange={(e) => setAutoDeleteHours(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none font-bold bg-white"
                >
                  <option value={1}>Auto-delete after 1 Hour</option>
                  <option value={4}>Auto-delete after 4 Hours</option>
                  <option value={12}>Auto-delete after 12 Hours</option>
                  <option value={24}>Auto-delete after 24 Hours</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">📢 Counter Collection Notice</label>
                <input
                  type="text"
                  placeholder="e.g. Collect prints at Counter 1"
                  value={counterNotice}
                  onChange={(e) => setCounterNotice(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black rounded-xl transition flex items-center justify-center gap-1.5 mt-2 shadow-lg shadow-emerald-600/25"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? '⏳ Saving...' : saveSuccess ? '✅ Saved Successfully!' : '💾 Save Settings'}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Live Queue, Cashfree Easy Split Vendor Onboarding, Dynamic Page Rate & 1-Month Statement Ledger */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border-2 border-emerald-200/80 shadow-md overflow-hidden">
            <div className="p-4 bg-gradient-to-r from-emerald-50 via-teal-50/70 to-cyan-50 border-b border-emerald-100 flex flex-wrap justify-between items-center gap-2">
              <div>
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Printer className="w-4 h-4 text-emerald-600" />
                  <span>🖨️ Live Print Queue</span>
                </h2>
                <p className="text-[11px] text-slate-600">
                  Select individual files or click Print Now on the specific file you want to print
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selectedOrderIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handlePrintSelectedOrders}
                    className="text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-full transition flex items-center gap-1.5 shadow-sm"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Print Selected ({selectedOrderIds.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleEmergencyStopAllPrints}
                  className="text-xs font-black bg-rose-600 hover:bg-rose-500 text-white px-3.5 py-1.5 rounded-full transition flex items-center gap-1.5 shadow-sm"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>🛑 Emergency Stop</span>
                </button>
                <button
                  onClick={loadShopData}
                  className="text-xs font-bold bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-200 px-3 py-1 rounded-full transition flex items-center gap-1 shadow-sm"
                >
                  <RefreshCw className="w-3 h-3 text-emerald-600" />
                  <span>Refresh ({orders.length})</span>
                </button>
              </div>
            </div>

            {orders.length === 0 ? (
              <div className="p-10 text-center text-slate-400 text-xs space-y-1">
                <p className="text-2xl">📭</p>
                <p className="font-bold text-slate-600">No orders placed yet today.</p>
                <p className="text-[11px]">New customer prints will appear here automatically.</p>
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
                        <tr
                          key={o.id}
                          className={needsApproval ? 'bg-amber-50/80 font-semibold' : 'hover:bg-emerald-50/30'}
                        >
                          <td className="py-3 px-3">
                            {needsApproval && (
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleSelectOrder(o.id)}
                                className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                              />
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
                              o.status === 'cancelled' ? 'bg-rose-100 text-rose-800 border border-rose-300' :
                              o.status === 'rejected' ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                              o.status === 'waiting_counter_approval' || o.status === 'awaiting_payment' ? 'bg-amber-100 text-amber-900 border border-amber-300' :
                              'bg-slate-100 text-slate-800'
                            }`}>
                              {o.status === 'waiting_counter_approval'
                                ? '⏳ HOLD: NEEDS APPROVAL'
                                : o.status === 'awaiting_payment'
                                ? '⏳ AWAITING PAYMENT'
                                : o.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {needsApproval ? (
                                <button
                                  type="button"
                                  disabled={isCurrentlyApproving}
                                  onClick={() => handleApproveOrder(o)}
                                  className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:bg-slate-300 text-white rounded-xl font-black text-[11px] transition flex items-center gap-1 shadow-md shadow-emerald-600/30"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>{isCurrentlyApproving ? 'Sending...' : '🖨️ Print'}</span>
                                </button>
                              ) : o.status === 'completed' ? (
                                <span className="text-[10px] font-extrabold text-emerald-600 mr-1">✅ Printed</span>
                              ) : o.status === 'paid' || o.status === 'printing' ? (
                                <>
                                  <span className="text-[10px] font-mono font-bold text-blue-600 animate-pulse">
                                    ⏳ Spooling...
                                  </span>
                                  {o.status === 'printing' && (
                                    <button
                                      type="button"
                                      onClick={() => handleRequeueOrder(o)}
                                      className="px-2.5 py-1.5 bg-blue-100 hover:bg-blue-200 text-blue-900 border border-blue-300 rounded-xl font-bold text-[10px] transition"
                                      title="Reset stuck job back to paid so RTS Print Agent retries it"
                                    >
                                      ↻ Retry
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleRejectOrder(o)}
                                    className="px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-xl font-bold text-[10px] transition"
                                    title="Stop / Cancel this print job"
                                  >
                                    ⏹️ Stop
                                  </button>
                                </>
                              ) : null}

                              <button
                                type="button"
                                onClick={() => handleCancelAndDeleteOrder(o)}
                                className="p-1.5 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-xl transition"
                                title="Delete file permanently"
                              >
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

          {/* CASHFREE EASY SPLIT VENDOR ONBOARDING & VERIFICATION CARD */}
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
                isEasySplitVerified
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : splitVendorStatus === 'pending'
                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                  : splitVendorStatus === 'rejected'
                  ? 'bg-rose-100 text-rose-800 border-rose-300'
                  : 'bg-slate-100 text-slate-700 border-slate-300'
              }`}>
                {isEasySplitVerified
                  ? `✅ Verified Vendor (${cashfreeVendorId})`
                  : splitVendorStatus === 'pending'
                  ? '⏳ Pending Super Admin Verification'
                  : splitVendorStatus === 'rejected'
                  ? '⚠️ Action Needed — Resubmit'
                  : '🆕 Not Applied Yet'}
              </span>
            </div>

            <div className="grid sm:grid-cols-3 gap-2.5 text-[11px]">
              <div className="bg-white border border-teal-200/80 rounded-2xl p-3 space-y-1">
                <p className="font-black text-teal-900">🚀 No Gateway Needed</p>
                <p className="text-slate-600 leading-snug">
                  No Razorpay/Cashfree merchant account or website needed. Customers pay online and your share routes automatically.
                </p>
              </div>
              <div className="bg-white border border-emerald-200/80 rounded-2xl p-3 space-y-1">
                <p className="font-black text-emerald-900">⏱️ T+1 to T+2 Settlement</p>
                <p className="text-slate-600 leading-snug">
                  Payouts settle to your bank/UPI within T+1 to T+2 business days after order completion, with clear statements.
                </p>
              </div>
              <div className="bg-white border border-indigo-200/80 rounded-2xl p-3 space-y-1">
                <p className="font-black text-indigo-900">🔒 Your Details Stay Safe</p>
                <p className="text-slate-600 leading-snug">
                  Bank/UPI details and optional KYC documents are stored privately for payout verification only—never shared publicly.
                </p>
              </div>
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

                <button
                  type="button"
                  onClick={() =>
                    setActivePaymentChannel(
                      activePaymentChannel === 'easy_split' ? 'cash' : 'easy_split'
                    )
                  }
                  className={`px-4 py-2 rounded-xl font-black text-xs transition ${
                    activePaymentChannel === 'easy_split'
                      ? 'bg-emerald-400 text-slate-950 shadow'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                  }`}
                >
                  {activePaymentChannel === 'easy_split'
                    ? '✅ Easy Split: ON (Click Save Settings)'
                    : '⏸️ Easy Split: OFF (Click to Turn ON)'}
                </button>
              </div>
            )}

            <form onSubmit={handleSubmitVendorOnboarding} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">🏪 Shop / Legal Business Name *</label>
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold outline-none focus:border-teal-600"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">🏢 Business Type *</label>
                  <select
                    value={vendorBusinessType}
                    onChange={(e) => setVendorBusinessType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold outline-none focus:border-teal-600"
                  >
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
                  <input
                    type="text"
                    disabled={isEasySplitVerified}
                    placeholder={`e.g. RTS_SHOP_${shop.pairing_code || '001'}`}
                    value={isEasySplitVerified ? cashfreeVendorId : preferredVendorId}
                    onChange={(e) => setPreferredVendorId(sanitizeVendorIdInput(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono uppercase outline-none focus:border-teal-600 disabled:bg-slate-100 disabled:text-slate-600"
                  />
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Letters, numbers, and underscores only (no spaces).
                  </span>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">⏱️ Preferred Settlement Cycle</label>
                  <select
                    value={preferredSettlementCycle}
                    onChange={(e) => setPreferredSettlementCycle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold outline-none focus:border-teal-600"
                  >
                    <option value="T+1">T+1 Business Day (Next Working Day)</option>
                    <option value="T+2">T+2 Business Days (Standard Buffer)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">🪪 Business / Owner PAN (Optional)</label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="e.g. ABCDE1234F"
                    value={vendorPan}
                    onChange={(e) => setVendorPan(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono uppercase outline-none focus:border-teal-600"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">🧾 GSTIN (Optional — if registered)</label>
                  <input
                    type="text"
                    maxLength={15}
                    placeholder="Leave blank if unregistered"
                    value={vendorGstin}
                    onChange={(e) => setVendorGstin(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono uppercase outline-none focus:border-teal-600"
                  />
                </div>
              </div>

              <div className="p-3.5 bg-white border border-teal-200 rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-teal-950">💸 Settlement Payout Destination *</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setVendorSettlementMethod('bank')}
                      className={`px-3 py-1 rounded-lg font-bold text-[11px] transition ${
                        vendorSettlementMethod === 'bank'
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      🏦 Bank Account (NEFT/IMPS)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVendorSettlementMethod('upi')}
                      className={`px-3 py-1 rounded-lg font-bold text-[11px] transition ${
                        vendorSettlementMethod === 'upi'
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      📱 Verified UPI ID
                    </button>
                  </div>
                </div>

                {isEasySplitVerified && (
                  <p className="text-[10px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5">
                    ℹ️ Need to switch your payout bank account later? Update the details below and submit—Super Admin will update Cashfree and re-verify your payout destination.
                  </p>
                )}

                {vendorSettlementMethod === 'bank' ? (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Account Holder Name (As per Bank Passbook) *</label>
                      <input
                        type="text"
                        placeholder="Exact bank account holder name"
                        value={bankAccountName}
                        onChange={(e) => setBankAccountName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-semibold outline-none focus:border-teal-600"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Bank Account Number *</label>
                        <input
                          type="text"
                          placeholder="Enter account number"
                          value={bankAccountNumber}
                          onChange={(e) => setBankAccountNumber(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-mono outline-none focus:border-teal-600"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">IFSC Code *</label>
                        <input
                          type="text"
                          maxLength={11}
                          placeholder="e.g. SBIN0001234"
                          value={bankIfsc}
                          onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-mono uppercase outline-none focus:border-teal-600"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Verified Settlement UPI ID *</label>
                    <input
                      type="text"
                      placeholder="e.g. yourshop@okaxis"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-mono font-bold outline-none focus:border-teal-600"
                    />
                  </div>
                )}
              </div>

              <div className="p-3.5 bg-white border border-slate-200 rounded-2xl space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-800 block">
                      📎 Upload Supporting Documents (Optional)
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Cancelled cheque / passbook front page, PAN, or Shop License (PDF, JPG, PNG • Max 5 MB). Stored privately for verification only.
                    </span>
                  </div>

                  <label className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-[11px] cursor-pointer inline-flex items-center gap-1.5 transition shrink-0">
                    <UploadCloud className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{uploadingVendorDocs ? 'Uploading...' : 'Choose File(s)'}</span>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png"
                      disabled={uploadingVendorDocs}
                      onChange={handleUploadVendorDocs}
                      className="hidden"
                    />
                  </label>
                </div>

                {vendorDocUrls.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {vendorDocUrls.map((docPath, idx) => {
                      const fileName = docPath.split('/').pop() || `Document ${idx + 1}`;
                      return (
                        <span
                          key={docPath}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-900"
                        >
                          <FileText className="w-3 h-3 text-emerald-600" />
                          <span className="truncate max-w-[160px]">{fileName}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setVendorDocUrls((prev) => prev.filter((item) => item !== docPath))
                            }
                            className="text-rose-600 hover:text-rose-800 font-black"
                            title="Remove attachment"
                          >
                            ×
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="p-3.5 bg-slate-900 text-slate-200 rounded-2xl space-y-2.5 border border-slate-700">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPolicySummary(!showPolicySummary)}
                    className="text-xs font-black text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>RTS Print Online — Vendor Terms, Settlement &amp; Refund Policy Summary</span>
                    {showPolicySummary ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <Link
                    to="/vendor-policy"
                    target="_blank"
                    className="text-[11px] font-bold text-cyan-300 hover:underline inline-flex items-center gap-1"
                  >
                    <span>Open Full /vendor-policy</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>

                {showPolicySummary && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 space-y-1.5 leading-relaxed">
                    <p>
                      <strong>1. Onboarding &amp; Accuracy:</strong> No own payment gateway needed. You are responsible for accurate bank/UPI details.
                    </p>
                    <p>
                      <strong>2. Split Settlement (T+1 to T+2):</strong> Customer payments divide into Vendor Share and Platform Fee, settling in T+1 to T+2 business days after completion. Settlements may be deferred if printing is incomplete or under quality/dispute review.
                    </p>
                    <p>
                      <strong>3. Customer Privacy:</strong> Downloaded customer files and misprints must be deleted/shredded after fulfillment and never stored or shared.
                    </p>
                    <p>
                      <strong>4. Refunds &amp; Chargebacks:</strong> Cancellations before printing reverse the split to ₹0. Refunds/reprints caused by Vendor print errors or non-delivery are deducted from your unsettled split balance. Proof of print/pickup must be provided within 24 hours during disputes.
                    </p>
                    <p>
                      <strong>5. Taxes:</strong> Each Vendor is independently responsible for declaring income and applicable GST/tax compliance.
                    </p>
                  </div>
                )}

                <label className="flex items-start gap-2.5 pt-1 cursor-pointer text-[11px] text-white font-semibold">
                  <input
                    type="checkbox"
                    required
                    checked={vendorPolicyAccepted}
                    onChange={(e) => setVendorPolicyAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-emerald-500 rounded shrink-0 cursor-pointer"
                  />
                  <span>
                    I confirm that my bank/UPI details are accurate and I agree to the{' '}
                    <Link
                      to="/vendor-policy"
                      target="_blank"
                      className="text-emerald-300 underline font-bold"
                    >
                      RTS Print Online Vendor Terms, Settlement &amp; Refund Policy
                    </Link>
                    .
                    {vendorPolicyAcceptedAt && (
                      <span className="block text-[10px] text-emerald-400 font-mono mt-0.5">
                        ✓ Accepted on {new Date(vendorPolicyAcceptedAt).toLocaleString('en-IN')}
                      </span>
                    )}
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submittingVendorApplication || !vendorPolicyAccepted}
                className="w-full py-3 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 disabled:bg-slate-300 disabled:text-slate-500 text-white font-black rounded-xl transition flex items-center justify-center gap-2 shadow-md"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {submittingVendorApplication
                    ? '⏳ Submitting Vendor Onboarding...'
                    : splitVendorStatus === 'pending'
                    ? '🔄 Update Easy Split Application Details'
                    : isEasySplitVerified
                    ? '💾 Save & Re-Verify Updated Bank / UPI Details'
                    : '🚀 Submit Easy Split Onboarding for Verification'}
                </span>
              </button>
            </form>
          </div>

          {/* Pricing Rules + ID Card 2-in-1 & Passport Photo Custom Rates */}
          <div className="bg-gradient-to-br from-white via-amber-50/40 to-emerald-50/40 rounded-3xl p-5 border-2 border-amber-200/80 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-600" />
                <span>💰 Dynamic Page Rate</span>
              </h2>
              <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">⚡ Auto-saves when you change a rate</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 pt-1">
              {pricing.map((rule) => (
                <div
                  key={rule.id}
                  className={`p-3 rounded-2xl border shadow-sm space-y-1.5 ${
                    rule.is_color
                      ? 'bg-gradient-to-br from-pink-50/70 to-amber-50/70 border-pink-200'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold text-slate-800 block">
                      {rule.is_color ? '🌈' : '⬛'} {rule.paper_size} {rule.is_color ? 'Color' : 'B&W'}
                    </span>
                    {savedRuleId === rule.id && (
                      <span className="text-[9px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                        ✓ Saved
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 block font-medium">
                    {rule.is_double_sided ? '🔄 Double-sided' : '📄 Single-sided'}
                  </span>
                  <div className="flex items-center gap-1 pt-1">
                    <span className="text-xs font-black text-emerald-700">₹</span>
                    <input
                      key={`${rule.id}-${rule.price_per_page}`}
                      type="number"
                      step="0.5"
                      defaultValue={rule.price_per_page}
                      onBlur={(e) => handleUpdatePrice(rule.id, parseFloat(e.target.value))}
                      className="w-20 px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs font-black text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-amber-200/70 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-black text-indigo-950 flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5 text-indigo-600" />
                  <span>🪪 ID Card (2-in-1) & 📸 Passport Photo (8 Pics) Sheet Rates</span>
                </span>
                <span className="text-[10px] font-extrabold bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full border border-indigo-200">
                  Per A4 Sheet Rate
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-3 rounded-2xl border border-indigo-200 flex items-center justify-between shadow-sm">
                  <div>
                    <span className="text-[11px] font-extrabold text-indigo-950 block">
                      🪪 ID Print 2-in-1 (B&W)
                    </span>
                    <span className="text-[10px] text-indigo-700 block">
                      Front + Back on 1 A4
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-black text-indigo-900">₹</span>
                    <input
                      type="number"
                      step="0.5"
                      value={idCardBwPrice}
                      onChange={(e) => setIdCardBwPrice(parseFloat(e.target.value) || 0)}
                      onBlur={(e) => handleUpdateCustomServiceRate('id_card_bw_price', parseFloat(e.target.value))}
                      className="w-16 px-2 py-1 bg-white border border-indigo-300 rounded-lg text-xs font-black text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-3 rounded-2xl border border-indigo-200 flex items-center justify-between shadow-sm">
                  <div>
                    <span className="text-[11px] font-extrabold text-indigo-950 block">
                      🌈 ID Print 2-in-1 (Color)
                    </span>
                    <span className="text-[10px] text-indigo-700 block">
                      Front + Back on 1 A4
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-black text-indigo-900">₹</span>
                    <input
                      type="number"
                      step="0.5"
                      value={idCardColorPrice}
                      onChange={(e) => setIdCardColorPrice(parseFloat(e.target.value) || 0)}
                      onBlur={(e) => handleUpdateCustomServiceRate('id_card_color_price', parseFloat(e.target.value))}
                      className="w-16 px-2 py-1 bg-white border border-indigo-300 rounded-lg text-xs font-black text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="bg-gradient-to-r from-pink-50 to-rose-50 p-3 rounded-2xl border border-pink-200 flex items-center justify-between shadow-sm">
                  <div>
                    <span className="text-[11px] font-extrabold text-pink-950 block">
                      📸 Passport 8 Pics (B&W)
                    </span>
                    <span className="text-[10px] text-pink-700 block">
                      8 Photos on 1 A4 Sheet
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-black text-pink-900">₹</span>
                    <input
                      type="number"
                      step="0.5"
                      value={passportBwPrice}
                      onChange={(e) => setPassportBwPrice(parseFloat(e.target.value) || 0)}
                      onBlur={(e) => handleUpdateCustomServiceRate('passport_bw_price', parseFloat(e.target.value))}
                      className="w-16 px-2 py-1 bg-white border border-pink-300 rounded-lg text-xs font-black text-slate-900 outline-none focus:ring-2 focus:ring-pink-500"
                    />
                  </div>
                </div>

                <div className="bg-gradient-to-r from-pink-50 to-amber-50 p-3 rounded-2xl border border-pink-200 flex items-center justify-between shadow-sm">
                  <div>
                    <span className="text-[11px] font-extrabold text-pink-950 block">
                      🌈 Passport 8 Pics (Color)
                    </span>
                    <span className="text-[10px] text-pink-700 block">
                      8 Photos on 1 A4 Sheet
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-black text-pink-900">₹</span>
                    <input
                      type="number"
                      step="0.5"
                      value={passportColorPrice}
                      onChange={(e) => setPassportColorPrice(parseFloat(e.target.value) || 0)}
                      onBlur={(e) => handleUpdateCustomServiceRate('passport_color_price', parseFloat(e.target.value))}
                      className="w-16 px-2 py-1 bg-white border border-pink-300 rounded-lg text-xs font-black text-slate-900 outline-none focus:ring-2 focus:ring-pink-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 1-MONTH TRANSACTION & VENDOR SETTLEMENT LEDGER */}
          <div className="bg-white rounded-3xl p-5 border-2 border-teal-200/80 shadow-md space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>📊 Print Earnings &amp; Easy Split Settlement Ledger</span>
                </h2>
                <p className="text-[11px] text-slate-500">
                  30-day accounting record • Consolidated email sent daily at 8:00 PM
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrintStatementReport}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-[11px] transition flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>🖨️ Print / PDF</span>
                </button>
                <button
                  type="button"
                  disabled={sendingStatementEmail}
                  onClick={() => handleSendStatementEmail(false)}
                  className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl text-[11px] transition flex items-center gap-1 shadow-sm"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{sendingStatementEmail ? 'Emailing...' : '📧 Email'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareStatementWhatsApp}
                  className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-[11px] transition flex items-center gap-1 shadow-sm"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>💬 WhatsApp</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5 text-xs">
                {[
                  { id: 'today', label: '📅 Today' },
                  { id: '7days', label: '📆 Last 7 Days' },
                  { id: '30days', label: '🗓️ Last 30 Days' },
                  { id: 'custom', label: '🔍 Custom' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatementRange(tab.id as any)}
                    className={`px-3 py-1.5 rounded-xl font-bold text-[11px] transition ${
                      statementRange === tab.id
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1 text-xs">
                {[
                  { id: 'ALL', label: 'All Channels' },
                  { id: 'EASY_SPLIT', label: '⚡ Easy Split Only' },
                  { id: 'DIRECT_SHOP', label: '🏦 Direct Shop Only' }
                ].map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setStatementChannelFilter(ch.id as any)}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[10px] transition ${
                      statementChannelFilter === ch.id
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            </div>

            {statementRange === 'custom' && (
              <div className="flex items-center gap-1.5 text-xs">
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="px-2 py-1 border border-slate-200 rounded-lg text-[11px]"
                />
                <span className="text-slate-400">to</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="px-2 py-1 border border-slate-200 rounded-lg text-[11px]"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div className="bg-gradient-to-br from-emerald-50 to-green-100/70 border border-emerald-300 p-3 rounded-2xl shadow-sm">
                <span className="text-[10px] font-black uppercase text-emerald-800 block">💰 Gross Collection</span>
                <span className="text-lg font-black font-mono text-emerald-950">₹{totalPeriodRevenue.toFixed(2)}</span>
                <span className="text-[10px] font-bold text-emerald-700 block">{filteredTransactions.length} Orders</span>
              </div>

              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 p-3 rounded-2xl shadow-sm">
                <span className="text-[10px] font-black uppercase text-blue-800 block">🏦 Direct Shop</span>
                <span className="text-lg font-black font-mono text-slate-900">₹{directShopRevenue.toFixed(2)}</span>
                <span className="text-[10px] font-bold text-blue-700 block">UPI QR / Cash / Own PG</span>
              </div>

              <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 p-3 rounded-2xl shadow-sm">
                <span className="text-[10px] font-black uppercase text-amber-800 block">🧾 Est. Platform Fee</span>
                <span className="text-lg font-black font-mono text-amber-950">₹{splitBreakdown.estimatedPlatformFee.toFixed(2)}</span>
                <span className="text-[10px] font-bold text-amber-700 block">
                  {Number(shop.split_commission_percent || 0)}% + ₹{Number(shop.split_fixed_fee || 0)}
                </span>
              </div>

              <div className="bg-gradient-to-br from-teal-50 to-cyan-50 border border-teal-300 p-3 rounded-2xl shadow-sm">
                <span className="text-[10px] font-black uppercase text-teal-800 block">⚡ Est. Net Split Payout</span>
                <span className="text-lg font-black font-mono text-teal-950">₹{splitBreakdown.estimatedNetPayout.toFixed(2)}</span>
                <span className="text-[10px] font-bold text-teal-700 block">
                  Gross: ₹{splitBreakdown.splitGross.toFixed(2)}
                </span>
              </div>
            </div>

            <p className="text-[10px] text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 leading-relaxed">
              ℹ️ Recorded amounts reflect logged orders over the last 30 days. Actual bank credit timing (typically T+1 to T+2 business days, or deferred holds during verification/disputes) follows Cashfree and banking rails under the{' '}
              <Link to="/vendor-policy" target="_blank" className="underline font-bold text-teal-700">
                Vendor Policy
              </Link>
              .
            </p>

            <div className="overflow-x-auto max-h-60 border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Date &amp; Time</th>
                    <th className="py-2 px-3">Order #</th>
                    <th className="py-2 px-3">Mode</th>
                    <th className="py-2 px-3">Channel</th>
                    <th className="py-2 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400 text-xs">
                        No transactions recorded in this date range.
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/80">
                        <td className="py-2 px-3 text-[11px] text-slate-500">
                          {new Date(tx.created_at).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>
                        <td className="py-2 px-3 font-mono font-bold text-slate-900">{tx.order_number}</td>
                        <td className="py-2 px-3">
                          <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[10px]">
                            {tx.payment_mode}
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            tx.collection_type === 'SPLIT_SETTLEMENT'
                              ? 'bg-teal-100 text-teal-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {tx.collection_type === 'SPLIT_SETTLEMENT' ? 'Easy Split' : 'Direct Shop'}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-black text-emerald-800">
                          ₹{Number(tx.amount || 0).toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      {/* EXPIRED SHOP SUBSCRIPTION UPGRADE MODAL */}
      {showUpgradeModal && isSubscriptionExpired && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border-2 border-emerald-200 my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-rose-600 block">
                  ⛔ Subscription Expired • Kiosk Paused
                </span>
                <h3 className="text-base font-black text-slate-900">
                  🚀 Upgrade / Renew {shop.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowUpgradeModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                📦 Select Subscription Plan:
              </label>
              <select
                value={selectedUpgradePlanSlug}
                onChange={(e) => setSelectedUpgradePlanSlug(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-emerald-500/50 bg-slate-50 font-extrabold text-xs text-slate-900 outline-none focus:border-emerald-600"
              >
                {upgradePlans.map((plan) => (
                  <option key={plan.plan_slug} value={plan.plan_slug}>
                    {plan.name} — ₹{plan.offer_price} / {plan.billing_period} ({plan.days} Days)
                  </option>
                ))}
              </select>
            </div>

            {activeUpgradePlanObj && (
              <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white rounded-2xl p-4 space-y-3 border border-emerald-500/30">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-black text-base text-white">{activeUpgradePlanObj.name}</h4>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-2xl font-black font-mono text-emerald-400">
                        ₹{activeUpgradePlanObj.offer_price}
                      </span>
                      {activeUpgradePlanObj.original_price > activeUpgradePlanObj.offer_price && (
                        <span className="text-xs text-slate-400 line-through font-mono">
                          ₹{activeUpgradePlanObj.original_price}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-300">
                        / {activeUpgradePlanObj.billing_period} ({activeUpgradePlanObj.days} Days)
                      </span>
                    </div>
                  </div>
                  <span className="text-[9px] font-black uppercase px-2.5 py-1 rounded-full bg-amber-400 text-slate-950">
                    {activeUpgradePlanObj.badge_text}
                  </span>
                </div>

                <ul className="space-y-1.5 text-xs text-slate-200 pt-2 border-t border-slate-800">
                  {activeUpgradePlanObj.features.map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowUpgradeModal(false)}
                className="w-1/3 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 font-bold text-xs text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={upgradingSubscription}
                onClick={handleProceedUpgradePayment}
                className="w-2/3 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:bg-slate-300 text-white font-black rounded-xl text-xs shadow-lg transition flex items-center justify-center gap-1.5"
              >
                <CreditCard className="w-4 h-4" />
                <span>
                  {upgradingSubscription
                    ? '⏳ Opening Payment Gateway...'
                    : `💳 Continue to Payment (₹${activeUpgradePlanObj?.offer_price || 199}) →`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING SHOP ADMIN HELP & LIVE SUPPORT WIDGET */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
        {supportOpen && (
          <div className="w-[360px] sm:w-[400px] max-w-[calc(100vw-24px)] bg-white text-slate-800 rounded-3xl shadow-2xl border border-slate-200 overflow-hidden mb-3 flex flex-col">
            <div className="bg-gradient-to-r from-[#0b3b42] to-[#0b5c58] text-white px-4 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center font-black text-emerald-300 text-base">
                  ⚡
                </div>
                <div>
                  <h4 className="font-extrabold text-xs sm:text-sm text-white leading-tight">
                    RTS Shop Admin Support
                  </h4>
                  <span className="text-[10px] text-emerald-300 font-semibold flex items-center gap-1 mt-0.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    {shop.name} (Code: {shop.pairing_code})
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFaqLang(faqLang === 'en' ? 'ml' : 'en')}
                  className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10px] font-bold text-emerald-200 flex items-center gap-1 border border-white/15"
                >
                  <Languages className="w-3 h-3" />
                  <span>{faqLang === 'en' ? 'മലയാളം' : 'EN'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSupportOpen(false)}
                  className="p-1 text-slate-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 bg-slate-100 p-1 border-b border-slate-200 text-xs font-extrabold">
              <button
                type="button"
                onClick={() => setSupportTab('faq')}
                className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
                  supportTab === 'faq'
                    ? 'bg-white text-[#0b3b42] shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>📖 12 Help FAQs</span>
              </button>
              <button
                type="button"
                onClick={() => setSupportTab('livechat')}
                className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
                  supportTab === 'livechat'
                    ? 'bg-[#0b5c58] text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>💬 Live Chat (Super Admin)</span>
              </button>
            </div>

            {supportTab === 'faq' ? (
              <div className="p-3.5 max-h-[380px] overflow-y-auto space-y-3 bg-slate-50 text-xs">
                <div className="bg-white border-2 border-emerald-500/40 rounded-2xl p-3.5 shadow-sm space-y-1.5">
                  <span className="text-[10px] font-black uppercase text-emerald-700 block">
                    {faqLang === 'en' ? currentSelectedFaq.qEn : currentSelectedFaq.qMl}
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                    {faqLang === 'en' ? currentSelectedFaq.aEn : currentSelectedFaq.aMl}
                  </p>
                </div>

                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 pt-1">
                  {faqLang === 'en' ? 'Tap any question below:' : 'ചുവടെയുള്ള ഏത് ചോദ്യവും തിരഞ്ഞെടുക്കാം:'}
                </p>

                <div className="space-y-1.5">
                  {SHOP_ADMIN_FAQS.map((item) => {
                    const isSelected = item.id === selectedFaqId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedFaqId(item.id)}
                        className={`w-full text-left px-3 py-2 rounded-xl font-bold text-[11px] transition border ${
                          isSelected
                            ? 'bg-[#0b5c58] text-white border-[#0b5c58]'
                            : 'bg-white hover:bg-emerald-50 text-slate-800 border-slate-200'
                        }`}
                      >
                        {faqLang === 'en' ? item.qEn : item.qMl}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-[10px] text-slate-500">Need direct assistance?</span>
                  <button
                    type="button"
                    onClick={() => setSupportTab('livechat')}
                    className="text-[11px] font-extrabold text-teal-700 hover:underline flex items-center gap-1"
                  >
                    <span>Chat Live with Super Admin →</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col">
                <div className="p-3.5 max-h-64 overflow-y-auto space-y-2.5 bg-slate-50 text-xs">
                  {!shopChatSessionId ? (
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 text-center space-y-2">
                      <p className="font-bold text-slate-800">
                        👋 {faqLang === 'en' ? 'Direct Super Admin Support' : 'സൂപ്പർ അഡ്മിൻ ലൈവ് ചാറ്റ്'}
                      </p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        {faqLang === 'en'
                          ? `Click below to start a live chat for ${shop.name} (Code: ${shop.pairing_code}). Super Admin will be notified immediately.`
                          : `${shop.name} (Code: ${shop.pairing_code}) കടയുടെ പേരിൽ സൂപ്പർ അഡ്മിനുമായി തത്സമയം ചാറ്റ് ചെയ്യാൻ താഴെ ക്ലിക്ക് ചെയ്യുക.`}
                      </p>
                    </div>
                  ) : (
                    shopChatMessages.map((msg) => (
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
                              👨‍💻 RTS Super Admin Reply
                            </span>
                          )}
                          <p className="whitespace-pre-line">{msg.text}</p>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={shopChatEndRef} />
                </div>

                {!shopChatSessionId ? (
                  <div className="p-3.5 bg-white border-t border-slate-200 space-y-2">
                    <div className="text-[11px] bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-600 space-y-0.5">
                      <div><strong>Shop:</strong> {shop.name} (Code: <code>{shop.pairing_code}</code>)</div>
                      <div><strong>Phone:</strong> {shop.phone || 'N/A'} • <strong>Email:</strong> {shop.owner_email || 'N/A'}</div>
                    </div>
                    <button
                      type="button"
                      disabled={startingShopChat}
                      onClick={handleStartShopLiveChat}
                      className="w-full py-2.5 bg-[#0b4b54] hover:bg-[#093b42] text-white font-extrabold text-xs rounded-xl transition shadow flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>
                        {startingShopChat
                          ? 'Connecting to Super Admin...'
                          : 'Start Live Chat with Super Admin →'}
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="bg-white border-t border-slate-200">
                    <form
                      onSubmit={handleSendShopLiveMessage}
                      className="p-2.5 flex items-center gap-2"
                    >
                      <input
                        type="text"
                        placeholder="Type message to Super Admin..."
                        value={shopChatInput}
                        onChange={(e) => setShopChatInput(e.target.value)}
                        className="flex-1 px-3.5 py-2 text-xs border border-slate-300 rounded-full outline-none focus:border-teal-700 text-slate-800"
                      />
                      <button
                        type="submit"
                        disabled={sendingShopChat}
                        className="px-4 py-2 bg-[#0b5c58] hover:bg-teal-700 text-white font-bold text-xs rounded-full transition shrink-0"
                      >
                        Send →
                      </button>
                    </form>
                    <div className="px-3.5 pb-2 flex items-center justify-between text-[10px] text-slate-400">
                      <span>Auto-refreshes after {chatTimeoutMinutes} min</span>
                      <button
                        type="button"
                        onClick={resetShopChatToFresh}
                        className="text-teal-700 hover:underline font-bold"
                      >
                        Reset Chat
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setSupportOpen(!supportOpen)}
          className="px-4 py-3 rounded-full bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-extrabold text-xs shadow-xl flex items-center gap-2 border border-emerald-400/40"
        >
          <MessageCircle className="w-4 h-4" />
          <span>💬 Shop Help & Super Admin Chat</span>
        </button>
      </div>
    </div>
  );
}
