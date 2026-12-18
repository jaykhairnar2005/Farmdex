import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Store, Handshake, Truck, CheckCircle2, ChevronRight, DollarSign, ArrowRight
} from 'lucide-react';
import { Card, CardHeader, CardBody, StatCard, StatusBadge, ButtonLink } from '../ui';
import ProduceCard from '../ProduceCard';
import {
  fetchMyOffersApi, fetchMyOrdersApi, fetchCropListingsApi
} from '../../services/api';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import { DEFAULT_FARM_HERO_IMAGE } from '../../utils/cropImages';

export default function BuyerDashboard({ user }) {
  const { t, i18n } = useTranslation();
  const lng = i18n.language;
  const [loading, setLoading] = useState(true);
  const [offers, setOffers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [featuredCrops, setFeaturedCrops] = useState([]);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [offersRes, ordersRes, cropsRes] = await Promise.allSettled([
          fetchMyOffersApi({ limit: 6 }),
          fetchMyOrdersApi({ limit: 6 }),
          fetchCropListingsApi({ limit: 4, sort: 'latest' }),
        ]);

        if (offersRes.status === 'fulfilled' && offersRes.value?.success) {
          setOffers(offersRes.value.data || []);
        }
        if (ordersRes.status === 'fulfilled' && ordersRes.value?.success) {
          setOrders(ordersRes.value.data || []);
        }
        if (cropsRes.status === 'fulfilled' && cropsRes.value?.success) {
          setFeaturedCrops(cropsRes.value.data || []);
        }
      } catch (err) {
        console.error('Error loading buyer dashboard:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const totalSpent = orders.reduce((sum, ord) => sum + (parseFloat(ord.totalAmount) || 0), 0);
  const activeOffers = offers.filter((o) => o.status === 'PENDING' || o.status === 'COUNTERED');
  const acceptedOffers = offers.filter((o) => o.status === 'ACCEPTED');
  const inTransitOrders = orders.filter((o) => ['CONFIRMED', 'SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(o.status));

  return (
    <div className="space-y-7 fade-in">
      {/* Executive Welcome Banner */}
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
              {t('buyerDash.badge', 'Wholesale Buyer Procurement Desk')}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-heading">
              {t('home.welcomeBack', { name: user?.name?.split(' ')[0] || 'Buyer' })}
            </h1>
            <p className="text-brand-100/90 text-sm sm:text-base leading-relaxed">
              {t('buyerDash.subtitle', 'Source verified harvests directly from farmers with zero broker fees, protected escrow payments, and live carrier tracking.')}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full sm:w-auto">
            <ButtonLink
              to="/marketplace"
              variant="lime"
              size="lg"
              icon={<Store className="w-4.5 h-4.5" />}
              className="w-full sm:w-auto justify-center"
            >
              {t('buyerDash.browseBtn', 'Browse Marketplace')}
            </ButtonLink>
            <ButtonLink
              to="/orders"
              variant="secondary"
              size="lg"
              icon={<Truck className="w-4.5 h-4.5 text-lime-400" />}
              className="bg-white/12 hover:bg-white/20 text-white border-white/25 backdrop-blur-xs w-full sm:w-auto justify-center"
            >
              {t('buyerDash.trackBtn', 'Track Deliveries')}
            </ButtonLink>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label={t('buyerDash.totalSpend', 'Total Procurement Spend')}
          value={loading ? '—' : formatCurrency(totalSpent, lng)}
          icon={<DollarSign className="text-brand-700 dark:text-lime-400" />}
          tone="brand"
          hint={t('buyerDash.settledHint', 'Total recorded order value')}
        />
        <StatCard
          label={t('buyerDash.activeBids', 'Active Bids & Negotiations')}
          value={loading ? '—' : formatNumber(activeOffers.length, lng)}
          icon={<Handshake className="text-warning" />}
          tone="warning"
          trend={!loading && acceptedOffers.length > 0 ? { value: t('buyerDash.acceptedBadge', { count: acceptedOffers.length, defaultValue: `${acceptedOffers.length} Accepted` }), positive: true } : undefined}
          hint={t('buyerDash.offersPlacedHint', 'Offers placed on crops')}
        />
        <StatCard
          label={t('buyerDash.inTransit', 'Consignments in Transit')}
          value={loading ? '—' : formatNumber(inTransitOrders.length, lng)}
          icon={<Truck className="text-info" />}
          tone="info"
          hint={t('buyerDash.inTransitHint', 'Carrier dispatch active')}
        />
        <StatCard
          label={t('buyerDash.delivered', 'Delivered Orders')}
          value={loading ? '—' : formatNumber(orders.filter((o) => o.status === 'DELIVERED').length, lng)}
          icon={<CheckCircle2 className="text-lime-700 dark:text-lime-400" />}
          tone="lime"
          hint={t('buyerDash.deliveredHint', 'Verified delivery receipt')}
        />
      </div>

      {/* Accepted Offer Action Banner */}
      {acceptedOffers.length > 0 && (
        <div className="p-4 sm:p-5 rounded-xl bg-lime-50 dark:bg-lime-950/35 border border-lime-300/70 dark:border-lime-700/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-lime-500 text-brand-950 flex items-center justify-center font-bold shrink-0">
              <Handshake className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-ink">
                {acceptedOffers.length > 1
                  ? t('buyerDash.acceptedBannerMany', { count: acceptedOffers.length })
                  : t('buyerDash.acceptedBannerOne', { count: acceptedOffers.length })}
              </h3>
              <p className="text-xs text-ink-muted">
                {t('buyerDash.acceptedBannerSub', 'The farmer accepted your trade terms. Complete checkout to secure stock with escrow protection.')}
              </p>
            </div>
          </div>
          <ButtonLink to="/offers" variant="lime" size="sm" iconEnd={<ArrowRight className="w-4 h-4" />} className="w-full sm:w-auto justify-center">
            {t('buyerDash.proceedCheckout', 'Proceed to Checkout')}
          </ButtonLink>
        </div>
      )}

      {/* Two Column Section: Active Offers / Bids & Consignments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
        {/* Left: Active Offers / Bidding */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                <Handshake className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-ink">{t('buyerDash.myOffersTitle', 'My Trade Offers & Bids')}</h2>
                <p className="text-xs text-ink-muted">{t('buyerDash.myOffersSub', 'Active price negotiations with farmers')}</p>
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
                <p className="font-medium">{t('buyerDash.noOffersPlaced', 'No active offers placed')}</p>
                <Link to="/marketplace" className="inline-block mt-2 text-xs font-bold text-brand-800 hover:underline">
                  {t('buyerDash.browseToPlaceOffers', 'Browse Produce to Place Offers →')}
                </Link>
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
                      <span>{t('farmerDash.qtyLabel', 'Quantity:')} <strong className="text-ink font-medium">{formatNumber(offer.quantity, lng)} {offer.listing?.unit || 'Qtl'}</strong></span>
                      <span>•</span>
                      <span>{t('buyerDash.offeredPriceLabel', 'Offered Price:')} <strong className="text-brand-800 dark:text-lime-400 font-bold">{formatCurrency(offer.offeredPrice, lng)}</strong></span>
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    <Link
                      to="/offers"
                      className="px-3 py-1.5 text-xs font-semibold bg-brand-800 hover:bg-brand-900 text-white rounded-lg transition-colors shadow-xs"
                    >
                      {offer.status === 'ACCEPTED' ? t('buyerDash.checkoutBtn', 'Checkout') : t('buyerDash.viewBtn', 'View')}
                    </Link>
                  </div>
                </div>
              ))
            )}
          </CardBody>
        </Card>

        {/* Right: Active Consignment Deliveries */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-800 dark:text-blue-300 flex items-center justify-center">
                <Truck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-ink">{t('buyerDash.consignmentsTitle', 'Active Consignments')}</h2>
                <p className="text-xs text-ink-muted">{t('buyerDash.consignmentsSub', 'Live 4-stage logistics tracking')}</p>
              </div>
            </div>
            <Link to="/orders" className="text-xs font-semibold text-brand-800 dark:text-lime-400 hover:underline flex items-center gap-1">
              {t('buyerDash.allOrders', { count: orders.length, defaultValue: `All Orders (${orders.length})` })} <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </CardHeader>
          <CardBody className="divide-y divide-line p-0">
            {orders.length === 0 ? (
              <div className="p-8 text-center text-ink-muted text-sm space-y-2">
                <Truck className="w-8 h-8 mx-auto text-ink-subtle opacity-50" />
                <p className="font-medium">{t('buyerDash.noOrdersYet', 'No consignment orders yet')}</p>
                <p className="text-xs text-ink-subtle">{t('buyerDash.noOrdersSub', 'Check out an accepted offer to initiate farm-gate dispatch.')}</p>
              </div>
            ) : (
              orders.slice(0, 4).map((ord) => (
                <div key={ord.id} className="p-4 flex items-center justify-between gap-4 hover:bg-surface-muted/40 transition-colors">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-brand-800 dark:text-lime-400">
                        #{ord.id.slice(-6).toUpperCase()}
                      </span>
                      <StatusBadge type="order" status={ord.status} size="sm" />
                    </div>
                    <div className="text-xs text-ink-muted truncate">
                      {t('buyerDash.farmerLabel', 'Farmer:')} <strong className="text-ink font-medium">{ord.farmer?.name || t('buyerDash.verifiedProducer', 'Verified Producer')}</strong>
                    </div>
                    <div className="text-xs font-bold text-ink">
                      {formatCurrency(ord.totalAmount, lng)}
                    </div>
                  </div>
                  <Link
                    to="/orders"
                    className="text-xs font-semibold text-brand-800 hover:text-brand-900 dark:text-lime-400 hover:underline shrink-0"
                  >
                    {t('buyerDash.trackStatus', 'Track Status →')}
                  </Link>
                </div>
              ))
            )}
          </CardBody>
        </Card>
      </div>

      {/* Featured Produce Directly From Farmers */}
      {featuredCrops.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-ink">{t('buyerDash.featuredTitle', 'Featured Produce Directly From Farmers')}</h2>
              <p className="text-xs text-ink-muted">{t('buyerDash.featuredSub', 'Fresh harvests available for direct wholesale offer placement')}</p>
            </div>
            <Link to="/marketplace" className="text-xs font-semibold text-brand-800 dark:text-lime-400 hover:underline flex items-center gap-1">
              {t('buyerDash.exploreAll', 'Explore All')} <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredCrops.map((crop) => (
              <ProduceCard key={crop.id} item={crop} compact />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

