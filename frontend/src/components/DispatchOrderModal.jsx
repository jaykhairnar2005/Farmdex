import React, { useState, useEffect } from 'react';
import {
  Truck,
  MapPin,
  Calendar,
  FileText,
  Sprout,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Modal, Button, FormField, Input, Textarea, InlineAlert } from './ui';
import { dispatchOrderApi } from '../services/api';
import { formatCurrency, formatNumber } from '../utils/formatters';

export default function DispatchOrderModal({ isOpen, onClose, order, onSuccess }) {
  const { t, i18n } = useTranslation();
  const lng = i18n.language;
  const [trackingNumber, setTrackingNumber] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && order) {
      const defaultTrk = `FDX-TRK-${order.id.slice(0, 8).toUpperCase()}-${Date.now()
        .toString(36)
        .toUpperCase()}`;
      setTrackingNumber(defaultTrk);

      const d = new Date();
      d.setDate(d.getDate() + 3);
      setEstimatedDelivery(d.toISOString().slice(0, 10));

      setLocation('Farm Warehouse Dispatch Center');
      setNote('Inspected and dispatched via agricultural carrier');
      setError('');
    }
  }, [isOpen, order]);

  if (!order) return null;

  const item = order.orderItems?.[0];
  const listing = item?.listing;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!trackingNumber.trim()) {
      setError('Please provide a valid tracking number');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await dispatchOrderApi(order.id, {
        trackingNumber: trackingNumber.trim(),
        estimatedDelivery: estimatedDelivery ? new Date(estimatedDelivery).toISOString() : null,
        location: location.trim(),
        note: note.trim(),
      });

      if (res.success) {
        if (onSuccess) onSuccess(res.data);
      } else {
        setError(res.message || 'Failed to dispatch order');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Dispatch failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      icon={<Truck />}
      title={t('modals.dispatch.title')}
      subtitle={t('modals.dispatch.subtitle', { id: order.id.slice(0, 8) })}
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
            form="dispatch-order-form"
            variant="lime"
            loading={submitting}
            icon={<Truck className="w-4 h-4" />}
            className="w-full sm:w-auto justify-center"
          >
            {t('modals.dispatch.submit')}
          </Button>
        </>
      }
    >
      <form id="dispatch-order-form" onSubmit={handleSubmit} className="space-y-4">
        {error && <InlineAlert type="error" message={error} />}

        {/* Order Details Brief */}
        <div className="p-3.5 rounded-xl bg-surface-muted border border-line space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-mono text-brand-800 dark:text-lime-400 font-bold">
              #{order.id.slice(0, 13).toUpperCase()}
            </span>
            <span className="text-ink-muted font-semibold tabular">
              {formatCurrency(order.totalAmount, lng)}
            </span>
          </div>
          <div className="flex items-center justify-between text-ink">
            <span className="flex items-center gap-1.5 font-medium">
              <Sprout className="w-3.5 h-3.5 text-brand-800 dark:text-lime-400 shrink-0" />
              {listing?.cropName || 'Produce Batch'}
            </span>
            <span className="font-medium text-ink-muted tabular">
              {formatNumber(item?.quantity || 0, lng)} {listing?.unit || 'units'}
            </span>
          </div>
          <div className="pt-2 border-t border-line/80 text-ink-muted flex items-start gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-ink-subtle shrink-0 mt-0.5" />
            <span className="line-clamp-1">{order.shippingAddress}</span>
          </div>
        </div>

        <FormField
          label={
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-brand-800 dark:text-lime-400" />
              {t('modals.dispatch.trackingNumber')}
            </span>
          }
          htmlFor="dispatch-tracking-input"
          required
        >
          <Input
            id="dispatch-tracking-input"
            required
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            placeholder="e.g. FDX-TRK-12345678"
            className="font-mono"
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormField
            label={
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand-800 dark:text-lime-400" />
                {t('modals.dispatch.estimatedDelivery')}
              </span>
            }
            htmlFor="dispatch-eta-input"
          >
            <Input
              id="dispatch-eta-input"
              type="date"
              value={estimatedDelivery}
              onChange={(e) => setEstimatedDelivery(e.target.value)}
            />
          </FormField>

          <FormField
            label={
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-800 dark:text-lime-400" />
                {t('common.location')}
              </span>
            }
            htmlFor="dispatch-location-input"
          >
            <Input
              id="dispatch-location-input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Karnal Mandi Hub"
            />
          </FormField>
        </div>

        <FormField
          label={
            <span className="inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-ink-subtle" />
              {t('modals.dispatch.notes')}
            </span>
          }
          htmlFor="dispatch-notes-textarea"
        >
          <Textarea
            id="dispatch-notes-textarea"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Carrier name, vehicle number, or storage notes..."
          />
        </FormField>
      </form>
    </Modal>
  );
}
