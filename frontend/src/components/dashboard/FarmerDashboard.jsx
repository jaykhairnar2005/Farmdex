import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Sprout, Tractor, Handshake, Truck, TrendingUp, ArrowUpRight,
  Package, Calendar, CheckCircle2, Clock, MapPin, ChevronRight,
  DollarSign, Sparkles, AlertCircle, ShoppingBag
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';
import { Card, CardHeader, CardBody, StatCard, StatusBadge, ButtonLink } from '../ui';
import {
  fetchMyCropListingsApi, fetchFarmerOffersApi, fetchFarmerOrdersApi
} from '../../services/api';
import { formatCurrency, formatNumber, formatDate } from '../../utils/formatters';
import { getCropImageUrl, handleImageFallback, DEFAULT_FARM_HERO_IMAGE } from '../../utils/cropImages';

export default function FarmerDashboard({ user }) {
  const { t, i18n } = useTranslation();
  const lng = i18n.language;
  const [loading, setLoading] = useState(true);
  const [listings, setListings] = useState([]);
  const [offers, setOffers] = useState([]);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [listingsRes, offersRes, ordersRes] = await Promise.allSettled([
          fetchMyCropListingsApi({ limit: 6 }),
          fetchFarmerOffersApi({ limit: 5 }),
          fetchFarmerOrdersApi({ limit: 5 }),
        ]);

        if (listingsRes.status === 'fulfilled' && listingsRes.value?.success) {
          setListings(listingsRes.value.data || []);
        }
        if (offersRes.status === 'fulfilled' && offersRes.value?.success) {
          setOffers(offersRes.value.data || []);
        }
        if (ordersRes.status === 'fulfilled' && ordersRes.value?.success) {
          setOrders(ordersRes.value.data || []);
        }
      } catch (err) {
        console.error('Error loading farmer dashboard:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Compute metrics from real API data
  const totalRevenue = orders.reduce((sum, ord) => sum + (parseFloat(ord.totalAmount) || 0), 0);
  const pendingOffers = offers.filter((o) => o.status === 'PENDING' || o.status === 'COUNTERED');
  const activeListings = listings.filter((l) => l.status === 'ACTIVE');
  const inTransitOrders = orders.filter((o) => ['CONFIRMED', 'SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(o.status));

  // Real order settlement chart grouped chronologically from verified API orders
  const chartData = React.useMemo(() => {
    if (!orders || orders.length === 0) return [];
    const grouped = new Map();
    const sorted = [...orders].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    for (const ord of sorted) {
      const label = formatDate(ord.createdAt, lng, { day: 'numeric', month: 'short' }) || '—';
      const prev = grouped.get(label) || { date: label, revenue: 0, count: 0 };
      grouped.set(label, {
        date: label,
        revenue: Math.round((prev.revenue + (parseFloat(ord.totalAmount) || 0)) * 100) / 100,
        count: prev.count + 1,
      });
    }
    return Array.from(grouped.values());
  }, [orders, lng]);

  return (
    <div className="space-y-7 fade-in">
      {/* Executive Welcome & Trade Station */}
      <div className="relative overflow-hidden rounded-xl bg-brand-900 text-white p-6 sm:p-8 border border-brand-800 shadow-card">
        <div
          className="absolute inset-0 bg-center bg-cover opacity-15"
          style={{ backgroundImage: `url('${DEFAULT_FARM_HERO_IMAGE}')` }}
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md bg-lime-400/15 border border-lime-400/30 text-lime-300 text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-lime-400" />
              {t('farmerDash.badge', 'Farmer Trade Station')}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-heading">
              {t('home.welcomeBack', { name: user?.name?.split(' ')[0] || 'Farmer' })}
            </h1>
            <p className="text-brand-100/90 text-sm sm:text-base leading-relaxed">
              {t('farmerDash.subtitle', 'Monitor your crop inventory, review wholesale trade offers, and track outgoing carrier consignments in real time.')}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full sm:w-auto">
            <ButtonLink
              to="/my-listings"
              variant="lime"
              size="lg"
              icon={<Sprout className="w-4.5 h-4.5" />}
              className="w-full sm:w-auto justify-center"
            >
              {t('myListings.listNew', 'List Harvest')}
            </ButtonLink>
            <ButtonLink
              to="/farms"
              variant="secondary"
              size="lg"
              icon={<Tractor className="w-4.5 h-4.5 text-lime-400" />}
              className="bg-white/12 hover:bg-white/20 text-white border-white/25 backdrop-blur-xs w-full sm:w-auto justify-center"
            >
              {t('nav.myFarms', 'My Farms')}
            </ButtonLink>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid (Strictly Verified Live Metrics) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label={t('farmerDash.totalRevenue', 'Total Realized Revenue')}
          value={loading ? '—' : formatCurrency(totalRevenue, lng)}
          icon={<DollarSign className="text-brand-700 dark:text-lime-400" />}
          tone="brand"
          hint={t('farmerDash.revenueHint', 'From recorded buyer orders')}
        />
        <StatCard
          label={t('farmerDash.activeListings', 'Active Crop Listings')}
          value={loading ? '—' : formatNumber(activeListings.length, lng)}
          icon={<Sprout className="text-lime-700 dark:text-lime-400" />}
          tone="lime"
          trend={!loading ? { value: t('farmerDash.totalBadge', { count: listings.length, defaultValue: `${listings.length} Total` }), positive: true } : undefined}
          hint={t('farmerDash.listingsHint', 'Live on wholesale marketplace')}
        />
        <StatCard
          label={t('farmerDash.offersToReview', 'Offers To Review')}
          value={loading ? '—' : formatNumber(pendingOffers.length, lng)}
          icon={<Handshake className="text-warning" />}
          tone="warning"
          hint={t('farmerDash.offersHint', 'Actionable buyer price proposals')}
        />
        <StatCard
          label={t('farmerDash.inTransit', 'Consignments in Transit')}
          value={loading ? '—' : formatNumber(inTransitOrders.length, lng)}
          icon={<Truck className="text-info" />}
          tone="info"
          hint={t('farmerDash.inTransitHint', 'Carrier dispatch active')}
        />
      </div>

      {/* Revenue Analytics Chart Section (Real Orders Only) */}
      <Card className="overflow-hidden">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-950/70 text-brand-800 dark:text-lime-400 border border-brand-200/60 dark:border-brand-800 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ink font-heading">{t('farmerDash.chartTitle', 'Recorded Order Revenue')}</h2>
              <p className="text-xs text-ink-muted">{t('farmerDash.chartSubtitle', 'Chronological settlement totals from your verified orders')}</p>
            </div>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-brand-50 dark:bg-brand-950/60 text-brand-800 dark:text-lime-400 border border-brand-200/70 dark:border-brand-800 shrink-0">
            {t('farmerDash.ordersCountBadge', { count: orders.length, defaultValue: `${orders.length} Orders` })}
          </span>
        </CardHeader>
        <CardBody className="pt-2">
          {chartData.length === 0 ? (
            <div className="h-44 sm:h-56 flex flex-col items-center justify-center text-center text-ink-muted space-y-2 border border-dashed border-line rounded-xl bg-surface-muted/40 p-6">
              <TrendingUp className="w-7 h-7 text-ink-subtle opacity-60" />
              <p className="text-sm font-semibold text-ink">{t('farmerDash.noChartDataTitle', 'No order settlement history yet')}</p>
              <p className="text-xs text-ink-subtle max-w-md">
                {t('farmerDash.noChartDataDesc', 'Your settlement chart updates automatically as buyers accept terms and confirm crop orders.')}
              </p>
            </div>
          ) : (
            <div className="h-52 sm:h-68 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="farmRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#19563D" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#19563D" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-line" vertical={false} />
                  <XAxis dataKey="date" stroke="currentColor" className="text-xs text-ink-subtle" tickLine={false} />
                  <YAxis stroke="currentColor" className="text-xs text-ink-subtle" tickLine={false} tickFormatter={(val) => `₹${val >= 1000 ? `${Math.round(val / 1000)}k` : val}`} />
                  <Tooltip
                    formatter={(value) => [formatCurrency(value, lng), t('farmerDash.revenueLabel', 'Realized Revenue')]}
                    contentStyle={{
                      backgroundColor: 'var(--color-surface)',
                      borderColor: 'var(--color-line)',
                      borderRadius: '10px',
                      boxShadow: 'var(--shadow-popover)',
                      color: 'var(--color-ink)',
                      fontSize: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#206E4E" strokeWidth={2.5} fillOpacity={1} fill="url(#farmRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Two Column Grid: Pending Offers & Active Harvests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
        {/* Left: Actionable Trade Offers */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                <Handshake className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-ink">{t('farmerDash.actionableOffers', 'Actionable Trade Offers')}</h2>
                <p className="text-xs text-ink-muted">{t('farmerDash.actionableOffersSub', 'Wholesale buyers awaiting your confirmation')}</p>
              </div>
            </div>
            <Link to="/offers" className="text-xs font-semibold text-brand-800 dark:text-lime-400 hover:underline flex items-center gap-1">
              {t('common.viewAllCount', { count: offers.length, defaultValue: `View All (${offers.length})` })} <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </CardHeader>
          <CardBody className="divide-y divide-line p-0">
            {offers.length === 0 ? (
              <div className="p-8 text-center text-ink-muted text-sm space-y-2">
                <Handshake className="w-8 h-8 mx-auto text-ink-subtle opacity-50" />
                <p className="font-medium">{t('farmerDash.noPendingOffers', 'No pending offers right now')}</p>
                <p className="text-xs text-ink-subtle">{t('farmerDash.noPendingOffersSub', 'When wholesale buyers place bids on your crops, they appear here.')}</p>
              </div>
            ) : (
              offers.slice(0, 4).map((offer) => (
                <div key={offer.id} className="p-4.5 flex items-center justify-between gap-4 hover:bg-surface-muted/40 transition-colors">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-ink truncate">{offer.listing?.cropName || t('orders.produceBatch', 'Crop Harvest')}</span>
                      <StatusBadge type="offer" status={offer.status} size="sm" />
                    </div>
                    <div className="flex items-center gap-3 text-xs text-ink-muted">
                      <span>{t('farmerDash.buyerLabel', 'Buyer:')} <strong className="text-ink font-medium">{offer.buyer?.name || t('farmerDash.wholesaleBuyer', 'Verified Buyer')}</strong></span>
                      <span>•</span>
                      <span>{t('farmerDash.qtyLabel', 'Qty:')} <strong className="text-ink font-medium">{formatNumber(offer.quantity, lng)} {offer.listing?.unit || 'Qtl'}</strong></span>
                    </div>
                    <div className="text-xs font-bold text-brand-800 dark:text-lime-400">
                      {t('farmerDash.offeredLabel', 'Offered:')} {formatCurrency(offer.offeredPrice, lng)}/{offer.listing?.unit || t('common.unit', 'unit')}
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    <Link
                      to="/offers"
                      className="px-3 py-1.5 text-xs font-semibold bg-brand-800 hover:bg-brand-900 text-white rounded-lg transition-colors shadow-xs"
                    >
                      {t('farmerDash.reviewBtn', 'Review')}
                    </Link>
                  </div>
                </div>
              ))
            )}
          </CardBody>
        </Card>

        {/* Right: Active Crop Inventory */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-lime-50 dark:bg-lime-950 text-lime-800 dark:text-lime-300 flex items-center justify-center">
                <Sprout className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-ink">{t('farmerDash.inventoryTitle', 'My Crop Inventory')}</h2>
                <p className="text-xs text-ink-muted">{t('farmerDash.inventorySub', 'Available stock listed on wholesale exchange')}</p>
              </div>
            </div>
            <Link to="/my-listings" className="text-xs font-semibold text-brand-800 dark:text-lime-400 hover:underline flex items-center gap-1">
              {t('common.manageCount', { count: listings.length, defaultValue: `Manage (${listings.length})` })} <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </CardHeader>
          <CardBody className="divide-y divide-line p-0">
            {listings.length === 0 ? (
              <div className="p-8 text-center text-ink-muted text-sm space-y-2">
                <Sprout className="w-8 h-8 mx-auto text-ink-subtle opacity-50" />
                <p className="font-medium">{t('farmerDash.noCropsListed', 'No crops listed yet')}</p>
                <Link to="/my-listings" className="inline-block mt-2 text-xs font-bold text-brand-800 hover:underline">
                  {t('farmerDash.addFirstHarvest', '+ Add Your First Harvest')}
                </Link>
              </div>
            ) : (
              listings.slice(0, 4).map((crop) => {
                const primaryImage = crop.productImages?.[0]?.imageUrl;
                const displayImg = getCropImageUrl(crop.cropName, crop.category?.name, primaryImage);
                return (
                  <div key={crop.id} className="p-4 flex items-center gap-3.5 hover:bg-surface-muted/40 transition-colors">
                    <img
                      src={displayImg}
                      alt={crop.cropName}
                      onError={(e) => handleImageFallback(e, crop.cropName, crop.category?.name)}
                      className="w-12 h-12 rounded-xl object-cover border border-line shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-sm text-ink truncate">{crop.cropName}</h3>
                        <StatusBadge type="listing" status={crop.status} size="sm" />
                      </div>
                      <div className="flex items-center justify-between text-xs text-ink-muted mt-1">
                        <span>{formatNumber(crop.quantity, lng)} {crop.unit} {t('common.available', 'available')}</span>
                        <span className="font-bold text-brand-800 dark:text-lime-400">{formatCurrency(crop.pricePerUnit, lng)}/{crop.unit}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </CardBody>
        </Card>
      </div>

      {/* Recent Orders Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-800 dark:text-blue-300 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ink">{t('farmerDash.recentOrdersTitle', 'Recent Consignment Orders')}</h2>
              <p className="text-xs text-ink-muted">{t('farmerDash.recentOrdersSub', 'Confirmed purchase orders and carrier dispatch milestones')}</p>
            </div>
          </div>
          <Link to="/orders" className="text-xs font-semibold text-brand-800 dark:text-lime-400 hover:underline flex items-center gap-1">
            {t('farmerDash.viewAllOrders', { count: orders.length, defaultValue: `View All Orders (${orders.length})` })} <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </CardHeader>
        <CardBody className="p-0">
          {orders.length === 0 ? (
            <div className="p-8 text-center text-ink-muted text-sm space-y-1">
              <Package className="w-8 h-8 mx-auto text-ink-subtle opacity-50" />
              <p className="font-medium">{t('farmerDash.noOrdersYet', 'No orders received yet')}</p>
              <p className="text-xs text-ink-subtle">{t('farmerDash.noOrdersSub', 'When an accepted trade offer is checked out by a buyer, your order manifests here.')}</p>
            </div>
          ) : (
            <>
              {/* Mobile Card Stack (< md) */}
              <div className="divide-y divide-line block md:hidden">
                {orders.slice(0, 5).map((order) => (
                  <div key={order.id} className="p-4 space-y-2.5 hover:bg-surface-muted/30 transition-colors">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-brand-800 dark:text-lime-400 bg-brand-50 dark:bg-brand-900/40 px-2 py-0.5 rounded border border-brand-200/50">
                        #{order.id.slice(-6).toUpperCase()}
                      </span>
                      <StatusBadge type="order" status={order.status} size="sm" />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink font-semibold">{order.buyer?.name || t('farmerDash.wholesaleBuyer', 'Wholesale Buyer')}</span>
                      <span className="font-mono font-extrabold text-brand-800 dark:text-lime-400 text-sm">
                        {formatCurrency(order.totalAmount, lng)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-line/50 text-[11px]">
                      <span className="text-ink-subtle">{formatDate(order.createdAt, lng)}</span>
                      <Link
                        to="/orders"
                        className="font-bold text-brand-800 dark:text-lime-400 hover:underline flex items-center gap-0.5"
                      >
                        {t('farmerDash.trackDispatch', 'Track Dispatch →')}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-surface-muted/60 text-ink-muted border-b border-line text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3 font-semibold">{t('farmerDash.colOrderId', 'Order ID')}</th>
                      <th className="px-5 py-3 font-semibold">{t('farmerDash.colBuyer', 'Buyer')}</th>
                      <th className="px-5 py-3 font-semibold">{t('farmerDash.colSettlement', 'Total Settlement')}</th>
                      <th className="px-5 py-3 font-semibold">{t('farmerDash.colStatus', 'Status')}</th>
                      <th className="px-5 py-3 font-semibold">{t('farmerDash.colDate', 'Date')}</th>
                      <th className="px-5 py-3 font-semibold text-right">{t('farmerDash.colAction', 'Action')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {orders.slice(0, 5).map((order) => (
                      <tr key={order.id} className="hover:bg-surface-muted/30 transition-colors">
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-brand-800 dark:text-brand-300">
                          #{order.id.slice(-6).toUpperCase()}
                        </td>
                        <td className="px-5 py-3.5 font-medium text-ink">
                          {order.buyer?.name || t('farmerDash.wholesaleBuyer', 'Wholesale Buyer')}
                        </td>
                        <td className="px-5 py-3.5 font-bold text-ink">
                          {formatCurrency(order.totalAmount, lng)}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge type="order" status={order.status} size="sm" />
                        </td>
                        <td className="px-5 py-3.5 text-ink-subtle text-xs">
                          {formatDate(order.createdAt, lng)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link
                            to="/orders"
                            className="text-xs font-semibold text-brand-800 hover:text-brand-900 dark:text-lime-400 hover:underline"
                          >
                            {t('farmerDash.trackDispatch', 'Track Dispatch →')}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

