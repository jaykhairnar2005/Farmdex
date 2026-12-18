import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Calendar, Leaf, ShieldCheck, ArrowRight, User } from 'lucide-react';
import { getCropImageUrl, handleImageFallback } from '../utils/cropImages';
import { formatCurrency, formatNumber, formatDate, translateCategory } from '../utils/formatters';

/**
 * Shared ProduceCard across Homepage, Marketplace, and Dashboards.
 * Displays only verified API fields: price, quantity, harvest date, location,
 * quality grade, and farmer verification status (no fabricated badges).
 */
export default function ProduceCard({ item, compact = false }) {
  const { t, i18n } = useTranslation();
  const lng = i18n.language;

  const primaryImage = item.productImages?.[0]?.imageUrl;
  const displayImg = getCropImageUrl(item.cropName, item.category?.name, primaryImage);
  const farmer = item.farmerProfile;
  const farmerUser = farmer?.user;
  const isVerifiedFarmer = farmer?.verificationStatus === 'VERIFIED';

  const locationLabel =
    item.location ||
    [item.farm?.district || farmer?.district, item.farm?.state || farmer?.state]
      .filter(Boolean)
      .join(', ') ||
    t('cropDetail.indiaOrigin', 'India');

  const sellerName =
    farmerUser?.name ||
    farmer?.farmName ||
    item.farm?.name ||
    t('marketplace.farmProducer', 'Registered Producer');

  return (
    <Link
      to={`/crops/${item.id}`}
      className="group bg-surface border border-line rounded-xl overflow-hidden shadow-card hover:border-brand-300 dark:hover:border-brand-700 transition-all duration-200 flex flex-col card-lift"
    >
      {/* Image Header */}
      <div className={`relative ${compact ? 'aspect-[16/10]' : 'aspect-[4/3]'} bg-surface-muted overflow-hidden`}>
        <img
          src={displayImg}
          alt={item.cropName}
          loading="lazy"
          onError={(e) => handleImageFallback(e, item.cropName, item.category?.name)}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-black/15 pointer-events-none"
          aria-hidden="true"
        />

        {/* Top Badges: Organic / Category & Quality Grade */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          {item.isOrganic ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-lime-500 text-brand-950 shadow-xs">
              <Leaf className="w-3 h-3" />
              {t('marketplace.organic', 'Organic')}
            </span>
          ) : (
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-surface/95 text-brand-800 dark:text-lime-400 border border-line/70 backdrop-blur-xs truncate max-w-[55%]">
              {translateCategory(item.category?.name, t) || t('myListings.table.crop', 'Produce')}
            </span>
          )}

          {item.quality && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-brand-900/90 text-white border border-white/15 backdrop-blur-xs truncate max-w-[45%]">
              {item.quality}
            </span>
          )}
        </div>

        {/* Bottom Location Pin */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white bg-black/55 px-2 py-0.5 rounded-md backdrop-blur-xs max-w-full">
            <MapPin className="w-3 h-3 text-lime-400 shrink-0" />
            <span className="truncate">{locationLabel}</span>
          </span>
        </div>
      </div>

      {/* Main Info */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold text-ink group-hover:text-brand-800 dark:group-hover:text-lime-400 transition-colors line-clamp-1 font-heading text-base leading-snug">
              {item.cropName}
            </h3>
          </div>

          {!compact && (
            <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed">
              {item.description || t('marketplace.defaultDesc', 'Direct farm harvest available for negotiation and dispatch.')}
            </p>
          )}

          {/* Harvest Date metadata */}
          {item.harvestDate && (
            <div className="inline-flex items-center gap-1.5 text-[11px] text-ink-subtle pt-0.5">
              <Calendar className="w-3 h-3 text-brand-700 dark:text-lime-400 shrink-0" />
              <span>
                {t('cropDetail.harvestedOn', 'Harvested')}:{' '}
                <strong className="font-medium text-ink-muted">{formatDate(item.harvestDate, lng)}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Prominent Pricing & Quantity Band */}
        <div className="pt-3 border-t border-line/80 flex items-end justify-between gap-2">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-ink-subtle font-semibold block">
              {t('landing.baseMandiRate', 'Mandi Rate')}
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-lg font-extrabold text-brand-800 dark:text-lime-400 tabular font-heading">
                {formatCurrency(item.pricePerUnit, lng)}
              </span>
              <span className="text-xs text-ink-subtle font-medium">/{item.unit}</span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[10px] uppercase tracking-wider text-ink-subtle font-semibold block">
              {t('marketplace.available', 'Available')}
            </span>
            <span className="inline-block text-xs font-bold text-ink bg-surface-muted px-2 py-0.5 rounded-md border border-line mt-0.5 tabular">
              {formatNumber(item.quantity, lng)} {item.unit}
            </span>
          </div>
        </div>
      </div>

      {/* Footer: Farmer Attribution & Authentic Verification */}
      <div className="px-4 py-2.5 bg-surface-muted/55 border-t border-line text-xs flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {isVerifiedFarmer ? (
            <ShieldCheck
              className="w-3.5 h-3.5 text-success shrink-0"
              aria-label={t('status.verified', 'Verified farmer')}
            />
          ) : (
            <User className="w-3.5 h-3.5 text-ink-subtle shrink-0" aria-hidden="true" />
          )}
          <span className="text-ink-muted truncate font-medium">{sellerName}</span>
          {isVerifiedFarmer && (
            <span className="hidden sm:inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded bg-success-soft text-success border border-success-edge shrink-0">
              {t('status.verified', 'Verified')}
            </span>
          )}
        </div>
        <span className="text-brand-800 dark:text-lime-400 font-semibold group-hover:translate-x-0.5 transition-transform shrink-0 inline-flex items-center gap-1">
          {t('marketplace.tradeAction', 'Trade')}
          <ArrowRight className="w-3 h-3" />
        </span>
      </div>
    </Link>
  );
}
