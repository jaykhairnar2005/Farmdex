import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Save, Tractor, MapPin, Compass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Modal, Button, FormField, Input } from './ui';

const farmFormSchema = z.object({
  name: z.string().min(2, 'Farm name must be at least 2 characters').max(100, 'Farm name cannot exceed 100 characters'),
  size: z.string().optional().transform((val) => (val ? parseFloat(val) : undefined)),
  address: z.string().max(255).optional(),
  district: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  pincode: z
    .string()
    .optional()
    .refine((val) => !val || /^\d{6}$/.test(val), { message: 'Pincode must be exactly 6 numeric digits' }),
  latitude: z.string().optional().transform((val) => (val ? parseFloat(val) : undefined)),
  longitude: z.string().optional().transform((val) => (val ? parseFloat(val) : undefined)),
});

export default function FarmModal({ isOpen, onClose, onSave, farmToEdit, submitting }) {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(farmFormSchema),
  });

  useEffect(() => {
    if (farmToEdit) {
      reset({
        name: farmToEdit.name || '',
        size: farmToEdit.size ? String(farmToEdit.size) : '',
        address: farmToEdit.address || '',
        district: farmToEdit.district || '',
        state: farmToEdit.state || '',
        pincode: farmToEdit.pincode || '',
        latitude: farmToEdit.latitude ? String(farmToEdit.latitude) : '',
        longitude: farmToEdit.longitude ? String(farmToEdit.longitude) : '',
      });
    } else {
      reset({
        name: '',
        size: '',
        address: '',
        district: '',
        state: '',
        pincode: '',
        latitude: '',
        longitude: '',
      });
    }
  }, [farmToEdit, reset, isOpen]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      icon={<Tractor />}
      title={farmToEdit ? t('modals.farm.titleEdit') : t('modals.farm.titleNew')}
      subtitle={t('modals.farm.subtitle')}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting} className="w-full sm:w-auto justify-center">
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            form="farm-modal-form"
            variant="lime"
            loading={submitting}
            icon={<Save className="w-4 h-4" />}
            className="w-full sm:w-auto justify-center"
          >
            {farmToEdit ? t('common.save') : t('modals.farm.submit')}
          </Button>
        </>
      }
    >
      <form id="farm-modal-form" onSubmit={handleSubmit(onSave)} className="space-y-5">
        {/* Section 1: Identity */}
        <div className="space-y-3.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-brand-800 dark:text-lime-400 flex items-center gap-1.5">
            <Tractor className="w-3.5 h-3.5" />
            {t('modals.farm.sectionIdentity', 'Farm Plot Details')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <FormField
              label={t('modals.farm.name')}
              htmlFor="farm-name-input"
              required
              error={errors.name?.message}
              className="sm:col-span-2"
            >
              <Input
                id="farm-name-input"
                placeholder="e.g. Sunrise Organic Farm Plot A"
                invalid={Boolean(errors.name)}
                {...register('name')}
              />
            </FormField>

            <FormField label={t('modals.farm.size')} htmlFor="farm-size-input" error={errors.size?.message}>
              <Input
                id="farm-size-input"
                type="number"
                step="0.01"
                placeholder="5.25"
                invalid={Boolean(errors.size)}
                {...register('size')}
              />
            </FormField>
          </div>
        </div>

        {/* Section 2: Location */}
        <div className="space-y-3.5 pt-4 border-t border-line">
          <div className="text-[11px] font-bold uppercase tracking-wider text-brand-800 dark:text-lime-400 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            {t('common.location', 'Location')}
          </div>

          <FormField label={t('profile.address')} htmlFor="farm-address-input">
            <Input
              id="farm-address-input"
              placeholder="Gut No. 142, Post Dindori"
              {...register('address')}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label={t('modals.farm.district')} htmlFor="farm-district-input">
              <Input id="farm-district-input" placeholder="Nashik" {...register('district')} />
            </FormField>

            <FormField label={t('modals.farm.state')} htmlFor="farm-state-input">
              <Input id="farm-state-input" placeholder="Maharashtra" {...register('state')} />
            </FormField>

            <FormField label={t('modals.farm.pincode')} htmlFor="farm-pincode-input" error={errors.pincode?.message}>
              <Input
                id="farm-pincode-input"
                maxLength={6}
                placeholder="422202"
                invalid={Boolean(errors.pincode)}
                {...register('pincode')}
              />
            </FormField>
          </div>
        </div>

        {/* Section 3: Coordinates */}
        <div className="space-y-3.5 pt-4 border-t border-line">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            {t('modals.farm.sectionCoords', 'GPS Coordinates (Optional)')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Latitude" hint="-90 to 90" htmlFor="farm-lat-input" error={errors.latitude?.message}>
              <Input
                id="farm-lat-input"
                type="number"
                step="0.000001"
                placeholder="20.2011"
                invalid={Boolean(errors.latitude)}
                {...register('latitude')}
              />
            </FormField>

            <FormField label="Longitude" hint="-180 to 180" htmlFor="farm-lng-input" error={errors.longitude?.message}>
              <Input
                id="farm-lng-input"
                type="number"
                step="0.000001"
                placeholder="73.8321"
                invalid={Boolean(errors.longitude)}
                {...register('longitude')}
              />
            </FormField>
          </div>
        </div>
      </form>
    </Modal>
  );
}
