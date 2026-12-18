import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Modal, Button, FormField, Input, Textarea, InlineAlert } from './ui';
import { counterOfferApi } from '../services/api';
import { formatCurrency, formatNumber } from '../utils/formatters';

const counterSchema = z.object({
  counterPrice: z
    .string()
    .min(1, 'Please enter counter price')
    .transform((val) => parseFloat(val))
    .refine((val) => val > 0, { message: 'Counter price must be greater than zero' }),
  counterQuantity: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : undefined))
    .refine((val) => val === undefined || val > 0, { message: 'Quantity must be positive' }),
  message: z.string().max(1000).optional(),
});

export default function CounterOfferModal({ isOpen, onClose, offer, onSuccess }) {
  const { t, i18n } = useTranslation();
  const lng = i18n.language;
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(counterSchema),
    defaultValues: {
      counterPrice: offer ? String(offer.offeredPrice) : '',
      counterQuantity: offer ? String(offer.quantity) : '',
      message: '',
    },
  });

  const watchedPrice = parseFloat(watch('counterPrice') || 0);
  const watchedQuantity = parseFloat(watch('counterQuantity') || offer?.quantity || 0);

  if (!offer) return null;

  const totalValue = watchedPrice > 0 && watchedQuantity > 0 ? watchedPrice * watchedQuantity : 0;
  const unit = offer.listing?.unit || 'unit';

  const handleFormSubmit = async (data) => {
    setServerError('');
    setSubmitting(true);
    try {
      const payload = {
        counterPrice: data.counterPrice,
        ...(data.counterQuantity && { counterQuantity: data.counterQuantity }),
        message: data.message?.trim() || null,
      };

      const res = await counterOfferApi(offer.id, payload);
      if (res.success) {
        onClose();
        if (onSuccess) onSuccess(res.data);
      }
    } catch (err) {
      setServerError(err.response?.data?.message || err.message || 'Failed to submit counteroffer');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      icon={<RefreshCw />}
      title={t('modals.counterOffer.title')}
      subtitle={t('modals.counterOffer.subtitle')}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting} className="w-full sm:w-auto justify-center">
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            form="counter-offer-form"
            variant="primary"
            loading={submitting}
            icon={<RefreshCw className="w-4 h-4" />}
            className="w-full sm:w-auto justify-center"
          >
            {t('modals.counterOffer.submit')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="p-3.5 rounded-xl bg-surface-muted border border-line space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-ink-muted">{t('modals.counterOffer.currentOffer')}:</span>
            <span className="font-bold text-ink font-mono tabular">
              {formatCurrency(offer.offeredPrice, lng)}/{unit}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink-muted">{t('common.quantity')}:</span>
            <span className="text-ink font-semibold tabular">
              {formatNumber(offer.quantity, lng)} {unit}
            </span>
          </div>
          {offer.message && (
            <p className="text-[11px] text-ink-muted italic bg-surface p-2.5 rounded-lg border border-line">
              &quot;{offer.message}&quot;
            </p>
          )}
        </div>

        {serverError && <InlineAlert type="error" message={serverError} />}

        <form id="counter-offer-form" onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField
              label={t('modals.counterOffer.counterRate', { unit })}
              htmlFor="counter-price-input"
              required
              error={errors.counterPrice?.message}
            >
              <Input
                id="counter-price-input"
                type="number"
                step="0.01"
                placeholder={String(offer.offeredPrice)}
                invalid={Boolean(errors.counterPrice)}
                {...register('counterPrice')}
              />
            </FormField>

            <FormField
              label={`${t('common.quantity')} (${unit})`}
              htmlFor="counter-qty-input"
              error={errors.counterQuantity?.message}
            >
              <Input
                id="counter-qty-input"
                type="number"
                step="0.001"
                placeholder={String(offer.quantity)}
                invalid={Boolean(errors.counterQuantity)}
                {...register('counterQuantity')}
              />
            </FormField>
          </div>

          {totalValue > 0 && (
            <div className="p-3.5 rounded-xl bg-warning-soft border border-warning-edge text-xs flex items-center justify-between text-warning font-medium">
              <span>{t('modals.makeOffer.estimatedSettlement')}:</span>
              <span className="font-bold text-sm font-mono tabular">
                {formatCurrency(Math.round(totalValue), lng)}
              </span>
            </div>
          )}

          <FormField label={t('modals.counterOffer.note')} htmlFor="counter-note-textarea">
            <Textarea
              id="counter-note-textarea"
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
