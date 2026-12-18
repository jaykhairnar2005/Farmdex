import React, { useState } from 'react';
import {
  ShoppingBag,
  ShieldCheck,
  MapPin,
  Sprout,
  Truck,
  CheckCircle2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Modal, Button, FormField, Textarea, InlineAlert } from './ui';
import { createOrderApi } from '../services/api';
import { formatCurrency, formatNumber } from '../utils/formatters';

export default function CheckoutModal({ isOpen, onClose, offer, onSuccess }) {
  const { t, i18n } = useTranslation();
  const lng = i18n.language;
  const [shippingAddress, setShippingAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!offer) return null;

  const listing = offer.listing;
  const quantity = Number(offer.quantity);
  const agreedPrice = Number(offer.offeredPrice);
  const totalAmount = Number((quantity * agreedPrice).toFixed(2));
  const farmer = listing?.farmerProfile?.user || offer.listing?.farmerProfile;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!shippingAddress.trim() || shippingAddress.trim().length < 5) {
      setError('Please provide a complete shipping address (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await createOrderApi({
        offerId: offer.id,
        shippingAddress: shippingAddress.trim(),
      });

      if (res.success && res.data) {
        onSuccess(res.data);
      } else {
        setError(res.message || 'Failed to place order');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Order creation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      icon={<ShoppingBag />}
      title={t('modals.checkout.title')}
      subtitle={t('modals.checkout.subtitle')}
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={submitting}
            className="w-full sm:w-auto justify-center"
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            form="checkout-modal-form"
            variant="lime"
            loading={submitting}
            icon={<CheckCircle2 className="w-4 h-4" />}
            className="w-full sm:w-auto justify-center"
          >
            {t('modals.checkout.confirmPay')} ({formatCurrency(totalAmount, lng)})
          </Button>
        </>
      }
    >
      <form id="checkout-modal-form" onSubmit={handleSubmit} className="space-y-4">
        {error && <InlineAlert type="error" message={error} />}

        {/* Agreed Produce Summary Card */}
        <div className="p-4 rounded-xl bg-surface-muted border border-line space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-success bg-success-soft px-2 py-0.5 rounded-md border border-success-edge">
                {t('status.accepted')}
              </span>
              <h4 className="text-base font-bold text-ink flex items-center gap-2 mt-1 truncate">
                <Sprout className="w-4 h-4 text-brand-800 dark:text-lime-400 shrink-0" />
                <span className="truncate">{listing?.cropName || 'Produce Listing'}</span>
              </h4>
              <p className="text-xs text-ink-muted">
                {t('orders.card.farmer')}:{' '}
                <span className="text-ink font-medium">
                  {farmer?.name || listing?.farmerProfile?.farmName || 'Producer'}
                </span>
              </p>
            </div>

            <div className="text-right shrink-0">
              <span className="text-[11px] text-ink-muted block">{t('modals.makeOffer.offerRate')}</span>
              <div className="text-base font-bold text-brand-800 dark:text-lime-400 font-mono tabular">
                {formatCurrency(agreedPrice, lng)}{' '}
                <span className="text-xs font-normal text-ink-muted">/ {listing?.unit || 'unit'}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-line/80 text-xs">
            <div>
              <span className="text-ink-muted block text-[11px]">{t('common.quantity')}</span>
              <span className="text-ink font-bold tabular">
                {formatNumber(quantity, lng)} {listing?.unit || 'units'}
              </span>
            </div>
            <div className="text-right">
              <span className="text-ink-muted block text-[11px]">{t('orders.card.total')}</span>
              <span className="text-brand-800 dark:text-lime-400 font-extrabold text-sm font-mono tabular">
                {formatCurrency(totalAmount, lng)}
              </span>
            </div>
          </div>
        </div>

        {/* Shipping / Delivery Address Input */}
        <FormField
          label={
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-brand-800 dark:text-lime-400" />
              {t('modals.checkout.shippingAddress')}
            </span>
          }
          htmlFor="checkout-shipping-address"
          required
        >
          <Textarea
            id="checkout-shipping-address"
            required
            rows={3}
            value={shippingAddress}
            onChange={(e) => setShippingAddress(e.target.value)}
            placeholder={t('modals.checkout.shippingPlaceholder')}
          />
          <p className="text-[11px] text-ink-muted flex items-center gap-1.5 pt-1">
            <Truck className="w-3.5 h-3.5 text-ink-subtle shrink-0" /> {t('modals.checkout.paymentNotice')}
          </p>
        </FormField>

        {/* Security & Guarantee Trust Banner */}
        <div className="p-3.5 rounded-xl bg-info-soft border border-info-edge text-xs text-info flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">{t('footer.verifiedSettlement')}</p>
            <p className="text-[11px] opacity-90 leading-relaxed mt-0.5">
              {t('modals.checkout.paymentNotice')}
            </p>
          </div>
        </div>
      </form>
    </Modal>
  );
}
