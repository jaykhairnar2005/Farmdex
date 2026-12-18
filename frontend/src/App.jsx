import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Sprout, ArrowRight, Handshake, Shield, Truck, Package,
  ShoppingBag, Tractor, Layers, ShieldCheck, Store, MapPin, Sparkles, CheckCircle2,
} from 'lucide-react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ToastProvider, BlurText, AnimatedContent, Magnet } from './components/ui';
import { useAuth } from './hooks/useAuth';
import { fetchCropListingsApi, fetchCategoriesApi } from './services/api';
import { formatCurrency, formatNumber, translateCategory } from './utils/formatters';
import { LANGUAGES } from './i18n/languages';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Farms from './pages/Farms';
import Marketplace from './pages/Marketplace';
import CropDetail from './pages/CropDetail';
import MyListings from './pages/MyListings';
import OffersDashboard from './pages/OffersDashboard';
import Orders from './pages/Orders';
import Messages from './pages/Messages';
import AdminDashboard from './pages/AdminDashboard';
import { ProtectedRoute } from './routes/ProtectedRoute';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AppLayout from './layouts/AppLayout';
import FarmerDashboard from './components/dashboard/FarmerDashboard';
import BuyerDashboard from './components/dashboard/BuyerDashboard';
import ProduceCard from './components/ProduceCard';
import { getCropImageUrl, handleImageFallback, CATEGORY_IMAGE_MAP, DEFAULT_FARM_HERO_IMAGE } from './utils/cropImages';

/* ─── Route gate ───────────────────────────────────────────── */
function HomeDashboard() {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <LandingPage />;
  if (user?.role === 'FARMER') return <AppLayout width="wide"><FarmerDashboard user={user} /></AppLayout>;
  if (user?.role === 'BUYER') return <AppLayout width="wide"><BuyerDashboard user={user} /></AppLayout>;
  return <AuthenticatedHome />;
}

/* ═══════════════════════════════════════════════════════════════
   LANDING PAGE  — public homepage with real photography
═══════════════════════════════════════════════════════════════ */
function LandingPage() {
  const { t, i18n } = useTranslation();
  const lng = i18n.language;
  const [featured, setFeatured] = useState([]);
  const [totalLots, setTotalLots] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loadingMarket, setLoadingMarket] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      setLoadingMarket(true);
      const [listRes, catRes] = await Promise.allSettled([
        fetchCropListingsApi({ limit: 6, sort: 'latest' }),
        fetchCategoriesApi(),
      ]);
      if (listRes.status === 'fulfilled' && listRes.value?.success) {
        const items = listRes.value.data || [];
        setFeatured(items);
        setTotalLots(typeof listRes.value.total === 'number' ? listRes.value.total : items.length);
      }
      if (catRes.status === 'fulfilled' && catRes.value?.success) {
        setCategories(catRes.value.data || []);
      }
      setLoadingMarket(false);
    }
    load();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/marketplace${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''}`);
  };

  /* Category → cover image */
  const catImage = (name) => {
    const key = Object.keys(CATEGORY_IMAGE_MAP).find((k) => name?.toLowerCase().includes(k));
    return key ? CATEGORY_IMAGE_MAP[key] : CATEGORY_IMAGE_MAP['fruits & vegetables'];
  };

  const quickTags = ['Indrayani Rice', 'Nashik Red Onions', 'Organic Wheat', 'Soybean', 'Cotton'];

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <Navbar />

      {/* ── Hero Section ───────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-brand-950 py-16 sm:py-24 lg:py-28 text-white" aria-label="Hero">
        {/* Genuine Indian Agricultural Field Photography */}
        <div
          className="absolute inset-0 bg-center bg-cover opacity-35 filter brightness-75"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=2000&q=85')`,
          }}
          role="presentation"
          aria-hidden="true"
        />
        {/* Deep forest scrim for text readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-950 via-brand-950/75 to-brand-950/40" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950/95 via-brand-950/70 to-transparent" aria-hidden="true" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Storytelling, Headline & Search */}
            <div className="lg:col-span-7 space-y-6">
              {/* Honest Mandi Identity Eyebrow */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-lime-400/15 border border-lime-400/35 text-lime-300 text-xs font-semibold tracking-wide max-w-full">
                <span className="w-1.5 h-1.5 rounded-full bg-lime-400 shrink-0" />
                <span className="truncate sm:whitespace-normal">
                  {t('landing.liveBadgeHonest', 'DIRECT FARM-TO-BUYER MANDI EXCHANGE • ZERO BROKERAGE')}
                </span>
              </div>

              {/* Headline with selective React Bits BlurText reveal */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-white font-heading">
                <BlurText text={t('landing.heroLine1', 'Fair Prices for Farmers.')} delay={45} />
                <br />
                <span className="text-lime-400">
                  <BlurText text={t('landing.heroLine2', 'Fresh Produce for Buyers.')} delay={55} />
                </span>
              </h1>

              {/* Subtitle */}
              <p className="text-sm sm:text-base lg:text-lg text-brand-100/90 leading-relaxed max-w-2xl font-normal">
                {t('landing.heroDesc', 'Discover quality agricultural harvests, negotiate real-time trade offers, and track consignments with verified escrow protection.')}
              </p>

              {/* Search Bar */}
              <form onSubmit={handleSearch} className="max-w-xl w-full">
                <div className="flex flex-col sm:flex-row gap-2 p-1.5 rounded-xl bg-white/10 border border-white/25 backdrop-blur-md">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t('home.searchPlaceholder', 'Search crops, vegetables, grains, or state...')}
                    aria-label={t('common.search', 'Search')}
                    className="w-full h-11 px-3.5 bg-transparent text-white placeholder:text-white/65 text-base sm:text-sm focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-11 px-6 bg-lime-500 hover:bg-lime-400 text-brand-950 font-bold rounded-lg transition-colors text-sm shrink-0 flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer w-full sm:w-auto"
                  >
                    {t('common.search', 'Search')} <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>

              {/* Quick Tags */}
              <div className="flex items-center gap-2 flex-wrap text-xs text-brand-100/80">
                <span className="font-semibold text-white">{t('landing.popular', 'Popular:')}</span>
                {quickTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => navigate(`/marketplace?q=${encodeURIComponent(tag)}`)}
                    className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 border border-white/15 text-white/95 transition-colors cursor-pointer text-xs"
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {/* Primary Call-to-actions with subtle Magnet */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1 w-full sm:w-auto">
                <Magnet className="w-full sm:w-auto">
                  <Link
                    to="/marketplace"
                    className="inline-flex items-center justify-center gap-2 h-11 sm:h-12 px-6 bg-lime-500 hover:bg-lime-400 text-brand-950 font-bold text-sm rounded-lg transition-colors active:scale-[0.98] w-full sm:w-auto text-center"
                  >
                    <Store className="w-4 h-4" />
                    {t('home.browseMarketplace', 'Browse Marketplace')}
                  </Link>
                </Magnet>
                <Magnet className="w-full sm:w-auto">
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2 h-11 sm:h-12 px-6 bg-white/12 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold rounded-lg backdrop-blur-xs transition-colors active:scale-[0.98] w-full sm:w-auto text-center"
                  >
                    <Sprout className="w-4 h-4 text-lime-400" />
                    {t('home.listYourHarvest', 'List Your Harvest')}
                  </Link>
                </Magnet>
              </div>
            </div>

            {/* Right Column: Live Exchange Snapshot (Strictly Real API Listings) */}
            <div className="lg:col-span-5 hidden lg:block">
              <div className="p-5 rounded-xl bg-brand-900/75 border border-white/15 backdrop-blur-md space-y-4 text-white">
                <div className="flex items-center justify-between border-b border-white/15 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-lime-400" />
                    <span className="font-bold text-xs uppercase tracking-wider text-lime-300">
                      {t('landing.liveTradingDesk', 'Live Mandi Board')}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-white/75">
                    {totalLots !== null
                      ? t('marketplace.lotsCount', { count: formatNumber(totalLots, lng), defaultValue: `${formatNumber(totalLots, lng)} Active Lots` })
                      : t('common.loading', 'Syncing...')}
                  </span>
                </div>

                {loadingMarket ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((k) => (
                      <div key={k} className="p-3.5 rounded-lg bg-white/8 border border-white/10 space-y-2 animate-pulse">
                        <div className="h-3.5 w-1/2 bg-white/15 rounded" />
                        <div className="h-3 w-3/4 bg-white/10 rounded" />
                      </div>
                    ))}
                  </div>
                ) : featured.length > 0 ? (
                  <div className="space-y-2.5">
                    {featured.slice(0, 3).map((lot) => (
                      <Link
                        key={lot.id}
                        to={`/crops/${lot.id}`}
                        className="block p-3.5 rounded-lg bg-white/8 hover:bg-white/14 border border-white/10 hover:border-lime-400/40 transition-colors space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-white truncate">{lot.cropName}</span>
                          <span className="text-lime-400 font-mono font-bold tabular shrink-0">
                            {formatCurrency(lot.pricePerUnit, lng)} / {lot.unit}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-white/75">
                          <span className="flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-lime-400 shrink-0" />
                            <span className="truncate">{lot.location || lot.farm?.district || 'India'}</span>
                          </span>
                          <span className="text-emerald-300 font-medium tabular shrink-0">
                            {formatNumber(lot.quantity, lng)} {lot.unit}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-lg bg-white/8 border border-white/10 text-xs text-white/80 space-y-2">
                    <p className="font-semibold text-white">{t('landing.directTradeReady', 'Direct Farm-Gate Trading')}</p>
                    <p className="leading-relaxed text-white/75">
                      {t('landing.directTradeSub', 'Browse open harvests across Indian districts, submit offers, and settle securely.')}
                    </p>
                  </div>
                )}

                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-brand-100/80">
                  <span>{t('landing.escrowFooter', 'Escrow-backed trade settlements via Razorpay')}</span>
                  <Link to="/marketplace" className="text-lime-300 hover:text-lime-200 font-semibold shrink-0 ml-2">
                    {t('common.viewAll', 'View all')} &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Verified Platform Metrics Bar (100% Real Counts & Architecture Facts) ── */}
      <section className="bg-surface border-y border-line py-6 sm:py-7 relative z-10" aria-label="Platform Statistics">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 text-center divide-y lg:divide-y-0 lg:divide-x divide-line/60">
            <div className="space-y-0.5 p-2">
              <div className="text-2xl sm:text-3xl font-extrabold text-brand-800 dark:text-lime-400 tracking-tight tabular font-heading">
                {totalLots !== null ? formatNumber(totalLots, lng) : '—'}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-ink">{t('landing.statActiveLots', 'Active Harvest Lots')}</div>
              <div className="text-[11px] text-ink-subtle">{t('landing.statActiveLotsSub', 'Live produce on exchange')}</div>
            </div>
            <div className="space-y-0.5 p-2">
              <div className="text-2xl sm:text-3xl font-extrabold text-brand-800 dark:text-lime-400 tracking-tight tabular font-heading">
                {categories.length > 0 ? formatNumber(categories.length, lng) : '—'}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-ink">{t('landing.statSectors', 'Commodity Sectors')}</div>
              <div className="text-[11px] text-ink-subtle">{t('landing.statSectorsSub', 'Grains, pulses, spices & fresh crops')}</div>
            </div>
            <div className="space-y-0.5 p-2">
              <div className="text-2xl sm:text-3xl font-extrabold text-brand-800 dark:text-lime-400 tracking-tight tabular font-heading">0%</div>
              <div className="text-xs sm:text-sm font-semibold text-ink">{t('landing.stat1Title', 'Direct Farmer Realization')}</div>
              <div className="text-[11px] text-ink-subtle">{t('landing.stat1Sub', 'Zero brokerage deduction')}</div>
            </div>
            <div className="space-y-0.5 p-2">
              <div className="text-2xl sm:text-3xl font-extrabold text-brand-800 dark:text-lime-400 tracking-tight tabular font-heading">
                {formatNumber(LANGUAGES.length, lng)}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-ink">{t('landing.statLanguages', 'Indian Languages')}</div>
              <div className="text-[11px] text-ink-subtle">{t('landing.statLanguagesSub', 'Regional farmer accessibility')}</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Categories ─────────────────────────────────────────── */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <AnimatedContent>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-brand-50 text-brand-800 dark:bg-brand-950/60 dark:text-lime-400 mb-2.5 border border-brand-200/70 dark:border-brand-800">
                  <Layers className="w-3.5 h-3.5" /> {t('landing.catBadge', 'Mandi Commodity Sectors')}
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight font-heading">
                  {t('home.categoriesTitle', 'Browse by harvest category')}
                </h2>
                <p className="text-sm text-ink-muted mt-1 max-w-xl">
                  {t('landing.catDesc', 'Direct farm gate procurement across major Indian staples, cash crops, and horticulture.')}
                </p>
              </div>
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-800 dark:text-lime-400 hover:underline group shrink-0"
              >
                {t('landing.allCategories', 'All Categories')} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {categories.slice(0, 6).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/marketplace?categoryId=${cat.id}`}
                  className="group relative rounded-xl overflow-hidden aspect-[4/3] bg-surface-muted border border-line shadow-card hover:shadow-card-hover transition-all duration-200 card-lift"
                >
                  <img
                    src={catImage(cat.name)}
                    alt={translateCategory(cat.name, t)}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-950/90 via-brand-950/40 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3 flex flex-col justify-end">
                    <span className="text-xs sm:text-sm font-bold text-white font-heading group-hover:text-lime-300 transition-colors">
                      {translateCategory(cat.name, t)}
                    </span>
                    <span className="text-[10px] text-white/75 font-medium flex items-center gap-1 mt-0.5">
                      {t('landing.viewHarvests', 'View harvests')} <ArrowRight className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </AnimatedContent>
        </section>
      )}

      {/* ── Featured produce ───────────────────────────────────── */}
      {featured.length > 0 && (
        <section className="bg-surface-muted/45 border-y border-line py-14 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <AnimatedContent>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-lime-100/80 dark:bg-lime-950/60 text-lime-800 dark:text-lime-300 mb-2.5 border border-lime-300/60 dark:border-lime-700/60">
                    <Sparkles className="w-3.5 h-3.5" /> {t('landing.featBadge', 'Verified Fresh Harvests')}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight font-heading">
                    {t('home.featuredTitle', 'Featured produce')}
                  </h2>
                  <p className="text-sm text-ink-muted mt-1 max-w-xl">
                    {t('landing.featDesc', 'Live crop lots ready for immediate farm-gate dispatch or structured price negotiation.')}
                  </p>
                </div>
                <Link
                  to="/marketplace"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface border border-line text-xs font-semibold text-ink hover:text-brand-800 dark:hover:text-lime-400 hover:border-brand-300 dark:hover:border-brand-700 transition-colors shadow-xs shrink-0 self-start sm:self-auto"
                >
                  {t('home.viewAllProduce', 'View all produce')} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {featured.map((item) => (
                  <ProduceCard key={item.id} item={item} />
                ))}
              </div>
            </AnimatedContent>
          </div>
        </section>
      )}

      {/* ── How it works ──────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <AnimatedContent>
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-brand-50 text-brand-800 dark:bg-brand-950/60 dark:text-lime-400 mb-2.5 border border-brand-200/60 dark:border-brand-800">
              {t('landing.howBadge', 'Transparent Agritech Protocol')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight font-heading">
              {t('landing.howTitle', 'How FarmDex Works')}
            </h2>
            <p className="text-sm text-ink-muted mt-2">
              {t('landing.howDesc', 'A frictionless marketplace bridging farmers and commercial procurers with dynamic bidding and tracked logistics.')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                n: '01',
                icon: Tractor,
                title: t('home.features.directTitle', 'Direct Farmer Sourcing'),
                desc: t('home.features.directDesc', 'Connect directly with verified farmers. Eliminating brokers ensures better realization for producers and fresher crops for buyers.')
              },
              {
                n: '02',
                icon: Handshake,
                title: t('home.features.negotiationTitle', 'Dynamic Price Negotiation'),
                desc: t('home.features.negotiationDesc', 'Place formal offers, receive counter-offers, and agree upon mandi-rate settlements with transparent terms.')
              },
              {
                n: '03',
                icon: ShieldCheck,
                title: t('home.features.settlementTitle', 'Protected Payments'),
                desc: t('home.features.settlementDesc', 'Secure test payments with instant receipt generation, verified consignments, and transparent settlement.')
              },
              {
                n: '04',
                icon: Truck,
                title: t('home.features.trackingTitle', 'Carrier Dispatch Tracking'),
                desc: t('home.features.trackingDesc', 'Real-time 4-stage tracking from farm gate dispatch to final destination delivery with waybill logging.')
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.n}
                  className="bg-surface rounded-xl p-5 border border-line shadow-card flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-10 h-10 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-800 dark:text-lime-400 flex items-center justify-center border border-brand-200/60 dark:border-brand-800">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-2xl font-extrabold text-ink-subtle/35 font-mono select-none">
                        {step.n}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-ink mb-1.5 font-heading">{step.title}</h3>
                    <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">{step.desc}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-line/70 flex items-center text-xs font-semibold text-brand-800 dark:text-lime-400">
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-lime-600 dark:text-lime-400 shrink-0" /> {t('landing.farmDexVerified', 'FarmDex Trade Protocol')}
                  </div>
                </div>
              );
            })}
          </div>
        </AnimatedContent>
      </section>

      {/* ── Dual Persona CTA Band ─────────────────────────────────── */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-16">
        <AnimatedContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Farmer Card with genuine agricultural photography tint */}
            <div className="relative rounded-xl p-7 sm:p-9 bg-brand-900 text-white overflow-hidden border border-brand-800 flex flex-col justify-between">
              <div
                className="absolute inset-0 bg-center bg-cover opacity-20"
                style={{ backgroundImage: `url('${DEFAULT_FARM_HERO_IMAGE}')` }}
                aria-hidden="true"
              />
              <div className="relative z-10">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-lime-400/15 text-lime-300 border border-lime-400/30 mb-4">
                  <Sprout className="w-3.5 h-3.5" /> {t('landing.farmerBandBadge', 'For Agricultural Producers')}
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold tracking-tight font-heading mb-3 text-white">
                  {t('landing.farmerBandTitle', 'List Your Harvest & Sell at Better Margins')}
                </h3>
                <p className="text-sm text-brand-100/90 leading-relaxed mb-5">
                  {t('landing.farmerBandDesc', 'Receive direct procurement offers from institutional buyers and regional mandi traders with zero intermediary cuts.')}
                </p>
                <div className="space-y-2 mb-7 text-xs text-white/85">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0" />
                    <span>{t('landing.farmerBandPt1', 'Real-time counter offers and price control')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0" />
                    <span>{t('landing.farmerBandPt2', 'Verified carrier dispatch and receipt confirmation')}</span>
                  </div>
                </div>
              </div>
              <div className="relative z-10 pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 h-11 px-6 bg-lime-500 hover:bg-lime-400 text-brand-950 font-bold text-sm rounded-lg transition-colors active:scale-[0.98] w-full sm:w-auto"
                >
                  {t('landing.farmerBandCta', 'Join as a Farmer')} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Buyer Card */}
            <div className="relative rounded-xl p-7 sm:p-9 bg-surface text-ink overflow-hidden shadow-card border border-line flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-brand-50 text-brand-800 dark:bg-brand-950/60 dark:text-lime-400 border border-brand-200/70 dark:border-brand-800 mb-4">
                  <Store className="w-3.5 h-3.5" /> {t('landing.buyerBandBadge', 'For Wholesale Buyers & Mandis')}
                </span>
                <h3 className="text-2xl sm:text-3xl font-bold tracking-tight font-heading mb-3">
                  {t('landing.buyerBandTitle', 'Bulk Agri Sourcing with Guaranteed Provenance')}
                </h3>
                <p className="text-sm text-ink-muted leading-relaxed mb-5">
                  {t('landing.buyerBandDesc', 'Source directly from certified farms across India. Compare mandi pricing, negotiate bulk lots, and track live carrier dispatches.')}
                </p>
                <div className="space-y-2 mb-7 text-xs text-ink-muted">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-lime-600 dark:text-lime-400 shrink-0" />
                    <span>{t('landing.buyerBandPt1', 'Transparent grade certificates and harvest dates')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-lime-600 dark:text-lime-400 shrink-0" />
                    <span>{t('landing.buyerBandPt2', 'Standardized trade agreements and waybill documentation')}</span>
                  </div>
                </div>
              </div>
              <div className="pt-2">
                <Link
                  to="/marketplace"
                  className="inline-flex items-center justify-center gap-2 h-11 px-6 bg-brand-800 hover:bg-brand-900 text-white font-semibold text-sm rounded-lg transition-colors active:scale-[0.98] w-full sm:w-auto"
                >
                  {t('landing.buyerBandCta', 'Browse Available Lots')} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </AnimatedContent>
      </section>

      <div className="pb-16 lg:pb-0">
        <Footer />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   AUTHENTICATED HOME — role-aware product home (not a dev dashboard)
═══════════════════════════════════════════════════════════════ */
function AuthenticatedHome() {
  const { t } = useTranslation();
  const { user } = useAuth();

  const farmerLinks = [
    { to: '/my-listings', label: t('nav.myProduce', 'My Produce'), icon: Sprout, desc: t('myListings.subtitle', 'Manage your listed harvests, adjust pricing, and track remaining quantities.') },
    { to: '/farms',       label: t('nav.myFarms', 'My Farms'),   icon: Tractor, desc: t('farms.subtitle', 'Manage the agricultural land, soil types, and acreage where your produce is cultivated.') },
    { to: '/offers',      label: t('nav.offers', 'Offers'), icon: Handshake, desc: t('offers.subtitleFarmer', 'Review incoming buyer offers, send counter-proposals, and finalize agricultural trade agreements.') },
    { to: '/orders',      label: t('nav.orders', 'Orders'),      icon: Truck, desc: t('orders.subtitle', 'Track purchase orders, confirm settlements, and follow real-time carrier dispatch updates.') },
  ];
  const buyerLinks = [
    { to: '/marketplace', label: t('footer.browseProduce', 'Browse produce'), icon: Store, desc: t('marketplace.subtitle', 'Crops listed directly by registered farmers. Compare prices, negotiate offers, and track consignments in real time.') },
    { to: '/offers',      label: t('nav.myOffers', 'My Offers'),     icon: Handshake, desc: t('offers.subtitleBuyer', 'Track your price offers, review farmer counter-proposals, and complete consignment checkout.') },
    { to: '/orders',      label: t('nav.orders', 'Orders'),     icon: Package, desc: t('orders.subtitle', 'Track purchase orders, confirm settlements, and follow real-time carrier dispatch updates.') },
    { to: '/messages',    label: t('nav.messages', 'Messages'),       icon: ShoppingBag, desc: t('messages.subtitle', 'Direct negotiation with farmers and verified buyers') },
  ];
  const adminLinks = [
    { to: '/admin',       label: t('nav.adminPanel', 'Admin Panel'), icon: ShieldCheck, desc: t('admin.subtitle', 'Platform oversight, user verification, listing moderation, and dispute resolution') },
    { to: '/marketplace', label: t('nav.marketplace', 'Marketplace'),     icon: Store, desc: t('marketplace.subtitle', 'Browse fresh produce directly from farmers') },
  ];

  const links =
    user?.role === 'FARMER' ? farmerLinks :
    user?.role === 'ADMIN'  ? adminLinks  : buyerLinks;

  const roleLabel =
    user?.role === 'FARMER' ? t('home.farmerDashboardSub', 'Manage your farm operations, inventory, and trade negotiations') :
    user?.role === 'ADMIN'  ? t('home.adminDashboardSub', 'Platform governance, user verification, and dispute resolution') :
    t('home.buyerDashboardSub', 'Browse fresh produce, negotiate deals, and track your consignments');

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <Navbar />
      <main className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-24 lg:pb-10 flex-1 space-y-8 fade-in">
        {/* Welcome */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
            {t('home.welcomeBack', { name: user?.name?.split(' ')[0] || 'User' })}
          </h1>
          <p className="text-sm text-ink-muted mt-1">{roleLabel}</p>
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                className="group bg-surface border border-line rounded-2xl p-5 card-lift shadow-card"
              >
                <div className="w-9 h-9 bg-brand-50 dark:bg-brand-950/60 text-brand-800 dark:text-lime-400 border border-brand-200/50 dark:border-brand-800 rounded-xl flex items-center justify-center mb-3 group-hover:bg-brand-100 dark:group-hover:bg-brand-900 transition-colors">
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <h3 className="font-semibold text-ink text-sm">{link.label}</h3>
                <p className="text-xs text-ink-muted mt-1 line-clamp-2">{link.desc}</p>
              </Link>
            );
          })}
        </div>

        {/* Role-specific CTA panel */}
        {user?.role === 'FARMER' && (
          <div className="bg-brand-50 dark:bg-brand-950/50 border border-brand-100 dark:border-brand-800 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-ink">{t('myListings.listNew', 'List New Harvest')}</h3>
              <p className="text-sm text-ink-muted mt-0.5">
                {t('myListings.emptyDesc', 'List your first agricultural harvest to start receiving trade offers from wholesale buyers.')}
              </p>
            </div>
            <Link
              to="/my-listings"
              className="shrink-0 inline-flex items-center gap-2 h-10 px-5 bg-brand-800 hover:bg-brand-900 text-white text-sm font-medium rounded-xl transition-all active:scale-[0.98]"
            >
              <Sprout className="w-4 h-4" /> {t('myListings.listNew', 'List New Harvest')}
            </Link>
          </div>
        )}
        {user?.role === 'BUYER' && (
          <div className="bg-brand-50 dark:bg-brand-950/50 border border-brand-100 dark:border-brand-800 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-ink">{t('marketplace.title', 'Browse fresh produce')}</h3>
              <p className="text-sm text-ink-muted mt-0.5">
                {t('marketplace.subtitle', 'Crops listed directly by registered farmers. Compare prices, negotiate offers, and track consignments in real time.')}
              </p>
            </div>
            <Link
              to="/marketplace"
              className="shrink-0 inline-flex items-center gap-2 h-10 px-5 bg-brand-800 hover:bg-brand-900 text-white text-sm font-medium rounded-xl transition-all active:scale-[0.98]"
            >
              <Store className="w-4 h-4" /> {t('home.browseMarketplace', 'Browse marketplace')}
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}

/* ─── Router ────────────────────────────────────────────────── */
export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <SocketProvider>
            <ToastProvider>
              <Routes>
                <Route path="/" element={<HomeDashboard />} />
                <Route path="/marketplace" element={<Marketplace />} />
                <Route path="/crops/:id" element={<CropDetail />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/farms"
                  element={
                    <ProtectedRoute allowedRoles={['FARMER']}>
                      <Farms />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-listings"
                  element={
                    <ProtectedRoute allowedRoles={['FARMER']}>
                      <MyListings />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/offers"
                  element={
                    <ProtectedRoute>
                      <OffersDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <ProtectedRoute>
                      <Orders />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/messages"
                  element={
                    <ProtectedRoute>
                      <Messages />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </ToastProvider>
          </SocketProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
