import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Handshake } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Modal, Button, FormField, Input, Textarea, InlineAlert } from './ui';
import { createOfferApi } from '../services/api';
import { formatCurrency, formatNumber } from '../utils/formatters';

const makeOfferSchema = z.object({
  offeredPrice: z
    .string()
    .min(1, 'Please enter an offer price')
    .transform((val) => parseFloat(val))
    .refine((val) => val > 0, { message: 'Offer price must be greater than zero' }),
  quantity: z
    .string()
    .min(1, 'Please enter quantity')
    .transform((val) => parseFloat(val))
    .refine((val) => val > 0, { message: 'Quantity must be greater than zero' }),
  message: z.string().max(1000, 'Message cannot exceed 1000 characters').optional(),
  expiresAt: z.string().optional(),
});

export default function MakeOfferModal({ isOpen, onClose, listing, onSuccess }) {
  const { t, i18n } = useTranslation();
  const lng = i18n.language;
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(makeOfferSchema),
    defaultValues: {
      offeredPrice: listing?.pricePerUnit ? String(listing.pricePerUnit) : '',
      quantity: listing?.quantity ? String(Math.min(Number(listing.quantity), 100)) : '',
      message: '',
      expiresAt: '',
    },
  });

  const watchedPrice = parseFloat(watch('offeredPrice') || 0);
  const watchedQuantity = parseFloat(watch('quantity') || 0);

  if (!listing) return null;

  const askingPrice = Number(listing.pricePerUnit);
  const totalValue = watchedPrice > 0 && watchedQuantity > 0 ? watchedPrice * watchedQuantity : 0;
  const askingTotal = askingPrice * watchedQuantity;
  const priceDiffPct =
    askingPrice > 0 && watchedPrice > 0 ? ((watchedPrice - askingPrice) / askingPrice) * 100 : 0;

  const handleFormSubmit = async (data) => {
    setServerError('');
    setSubmitting(true);
    try {
      const payload = {
        listingId: listing.id,
        offeredPrice: data.offeredPrice,
        quantity: data.quantity,
        message: data.message?.trim() || null,
        expiresAt: data.expiresAt ? new Date(data.expiresAt).toISOString() : null,
      };

      const res = await createOfferApi(payload);
      if (res.success) {
        reset();
        onClose();
        if (onSuccess) onSuccess(res.data);
      }
    } catch (err) {
      setServerError(err.response?.data?.message || err.message || 'Failed to submit offer');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      icon={<Handshake />}
      title={t('modals.makeOffer.title')}
      subtitle={t('modals.makeOffer.subtitle')}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting} className="w-full sm:w-auto justify-center">
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            form="make-offer-form"
            variant="lime"
            loading={submitting}
            icon={<Handshake className="w-4 h-4" />}
            className="w-full sm:w-auto justify-center"
          >
            {t('modals.makeOffer.submit')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Produce Overview Summary */}
        <div className="p-3.5 rounded-xl bg-surface-muted border border-line space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-ink text-sm truncate">{listing.cropName}</span>
            <span className="text-ink-muted shrink-0 tabular">
              {t('common.quantity')}: {formatNumber(listing.quantity, lng)} {listing.unit}
            </span>
          </div>
          <div className="flex items-center justify-between text-ink-muted">
            <span>{t('modals.makeOffer.listedRate')}:</span>
            <span className="text-brand-800 dark:text-lime-400 font-bold text-sm font-mono tabular">
              {formatCurrency(listing.pricePerUnit, lng)} / {listing.unit}
            </span>
          </div>
        </div>

        {serverError && <InlineAlert type="error" message={serverError} />}

        <form id="make-offer-form" onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField
              label={`${t('modals.makeOffer.offerRate')} (₹/${listing.unit})`}
              htmlFor="offer-price-input"
              required
              error={errors.offeredPrice?.message}
            >
              <Input
                id="offer-price-input"
                type="number"
                step="0.01"
                placeholder={String(listing.pricePerUnit)}
                invalid={Boolean(errors.offeredPrice)}
                {...register('offeredPrice')}
              />
            </FormField>

            <FormField
              label={`${t('common.quantity')} (${listing.unit})`}
              htmlFor="offer-qty-input"
              required
              error={errors.quantity?.message}
            >
              <Input
                id="offer-qty-input"
                type="number"
                step="0.001"
                placeholder={`Max ${listing.quantity}`}
                invalid={Boolean(errors.quantity)}
                {...register('quantity')}
              />
            </FormField>
          </div>

          {totalValue > 0 && (
            <div className="p-3.5 rounded-xl bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">{t('modals.makeOffer.estimatedSettlement')}:</span>
                <span className="text-brand-800 dark:text-lime-400 font-bold text-base font-mono tabular">
                  {formatCurrency(Math.round(totalValue), lng)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-ink-muted">
                <span>
                  {t('modals.makeOffer.listedRate')}: {formatCurrency(Math.round(askingTotal), lng)}
                </span>
                <span className={`font-semibold ${priceDiffPct < 0 ? 'text-warning' : 'text-success'}`}>
                  {priceDiffPct === 0
                    ? t('offers.atAsk', 'At Asking Price')
                    : `${priceDiffPct > 0 ? '+' : ''}${priceDiffPct.toFixed(1)}% ${t('offers.vsAsk', 'vs Ask')}`}
                </span>
              </div>
            </div>
          )}

          <FormField label={`${t('common.date')} (${t('common.optional')})`} htmlFor="offer-expires-input">
            <Input
              id="offer-expires-input"
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              {...register('expiresAt')}
            />
          </FormField>

          <FormField
            label={t('modals.makeOffer.deliveryTerms')}
            htmlFor="offer-msg-textarea"
            error={errors.message?.message}
          >
            <Textarea
              id="offer-msg-textarea"
              rows={2}
              placeholder={t('modals.makeOffer.deliveryTermsPlaceholder')}
              {...register('message')}
            />
          </FormField>
        </form>
      </div>
    </Modal>
  );
}
