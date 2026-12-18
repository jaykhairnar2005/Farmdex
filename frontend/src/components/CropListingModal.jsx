import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Save, Sprout, Upload, Trash2, Image as ImageIcon,
  ArrowRight, ArrowLeft, Check, Leaf,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Modal, Button, FormField, Input, Select, Textarea, Checkbox, InlineAlert,
} from './ui';
import { fetchCategoriesApi, getFarmsApi, uploadListingImageApi, deleteListingImageApi } from '../services/api';
import { translateCategory } from '../utils/formatters';

const listingFormSchema = z.object({
  cropName: z.string().min(2, 'Crop name must be at least 2 characters').max(100),
  categoryId: z.string().min(1, 'Please select a crop category'),
  farmId: z.string().optional(),
  quantity: z.string().min(1, 'Quantity is required').transform((v) => parseFloat(v)),
  unit: z.string().min(1, 'Unit is required'),
  pricePerUnit: z.string().min(1, 'Price per unit is required').transform((v) => parseFloat(v)),
  quality: z.string().optional(),
  harvestDate: z.string().optional(),
  location: z.string().optional(),
  isOrganic: z.boolean().default(false),
  description: z.string().max(2000).optional(),
});

const defaultUnits = ['kg', 'quintal', 'ton', 'crate', 'bag', 'box', 'bunch'];
const defaultQualities = ['Premium / Grade A', 'Grade B', 'Export Quality', 'Standard Market Grade'];

export default function CropListingModal({ isOpen, onClose, onSave, listingToEdit, submitting }) {
  const { t } = useTranslation();
  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState([]);
  const [farms, setFarms] = useState([]);
  const [images, setImages] = useState([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageError, setImageError] = useState('');
  const [pendingFiles, setPendingFiles] = useState([]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    trigger,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(listingFormSchema),
    defaultValues: {
      cropName: '',
      categoryId: '',
      farmId: '',
      quantity: '',
      unit: 'kg',
      pricePerUnit: '',
      quality: 'Standard Market Grade',
      harvestDate: '',
      location: '',
      isOrganic: false,
      description: '',
    },
  });

  const selectedFarmId = watch('farmId');

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      async function loadDependencies() {
        try {
          const [catRes, farmRes] = await Promise.all([
            fetchCategoriesApi(),
            getFarmsApi(),
          ]);
          if (catRes?.success && Array.isArray(catRes.data)) {
            setCategories(catRes.data);
          } else if (Array.isArray(catRes?.data)) {
            setCategories(catRes.data);
          } else if (Array.isArray(catRes)) {
            setCategories(catRes);
          }
          if (farmRes?.success && Array.isArray(farmRes.data)) {
            setFarms(farmRes.data);
          }
        } catch (err) {
          console.error('Failed to load listing dependencies:', err);
        }
      }
      loadDependencies();
    }
  }, [isOpen]);

  useEffect(() => {
    if (listingToEdit) {
      reset({
        cropName: listingToEdit.cropName || '',
        categoryId: listingToEdit.categoryId || '',
        farmId: listingToEdit.farmId || '',
        quantity: listingToEdit.quantity ? String(listingToEdit.quantity) : '',
        unit: listingToEdit.unit || 'kg',
        pricePerUnit: listingToEdit.pricePerUnit ? String(listingToEdit.pricePerUnit) : '',
        quality: listingToEdit.quality || 'Standard Market Grade',
        harvestDate: listingToEdit.harvestDate ? listingToEdit.harvestDate.slice(0, 10) : '',
        location: listingToEdit.location || '',
        isOrganic: Boolean(listingToEdit.isOrganic),
        description: listingToEdit.description || '',
      });
      setImages(listingToEdit.productImages || []);
    } else {
      reset({
        cropName: '',
        categoryId: '',
        farmId: '',
        quantity: '',
        unit: 'kg',
        pricePerUnit: '',
        quality: 'Standard Market Grade',
        harvestDate: '',
        location: '',
        isOrganic: false,
        description: '',
      });
      setImages([]);
    }
    setPendingFiles((prev) => {
      prev.forEach((p) => {
        if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
      });
      return [];
    });
    setImageError('');
  }, [listingToEdit, reset, isOpen]);

  useEffect(() => {
    if (selectedFarmId && farms.length > 0) {
      const selectedFarm = farms.find((f) => f.id === selectedFarmId);
      if (selectedFarm) {
        const loc = [selectedFarm.district, selectedFarm.state].filter(Boolean).join(', ');
        if (loc) setValue('location', loc);
      }
    }
  }, [selectedFarmId, farms, setValue]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setImageError('Image exceeds the 5 MB limit.');
      e.target.value = '';
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setImageError('Only JPEG, PNG, and WebP raster images are supported.');
      e.target.value = '';
      return;
    }

    setImageError('');

    if (!listingToEdit?.id) {
      const previewUrl = URL.createObjectURL(file);
      setPendingFiles((prev) => [
        ...prev,
        { id: Math.random().toString(36).substring(2, 9), file, previewUrl },
      ]);
      e.target.value = '';
      return;
    }

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await uploadListingImageApi(listingToEdit.id, formData);
      if (res.success && res.data) {
        setImages((prev) => [...prev, res.data]);
      }
    } catch (err) {
      setImageError(err.response?.data?.message || err.message || 'Image upload failed');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handlePendingFileDelete = (id) => {
    setPendingFiles((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleImageDelete = async (imageId) => {
    if (!listingToEdit?.id) return;
    try {
      await deleteListingImageApi(listingToEdit.id, imageId);
      setImages((prev) => prev.filter((img) => img.id !== imageId));
    } catch (err) {
      setImageError(err.response?.data?.message || err.message || 'Failed to remove image');
    }
  };

  const handleNextStep = async () => {
    const valid = await trigger(['cropName', 'categoryId', 'quantity', 'unit', 'pricePerUnit', 'quality']);
    if (valid) setStep(2);
  };

  const handleFormSubmit = (data) => {
    const payload = {
      ...data,
      farmId: data.farmId ? data.farmId : null,
      harvestDate: data.harvestDate ? new Date(data.harvestDate).toISOString() : null,
    };
    onSave(payload, pendingFiles.map((p) => p.file));
  };

  const photoCount = listingToEdit ? images.length : pendingFiles.length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      icon={<Sprout />}
      title={listingToEdit ? t('modals.cropListing.titleEdit') : t('modals.cropListing.titleNew')}
      subtitle={t('modals.cropListing.subtitle')}
      footer={
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 w-full">
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose} disabled={submitting} className="flex-1 sm:flex-none justify-center">
              {t('common.cancel')}
            </Button>
            {step === 2 && (
              <Button
                type="button"
                variant="ghost"
                icon={<ArrowLeft className="w-4 h-4" />}
                onClick={() => setStep(1)}
                disabled={submitting}
                className="flex-1 sm:flex-none justify-center"
              >
                {t('common.previous', 'Back')}
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step === 1 ? (
              <Button
                type="button"
                variant="primary"
                iconEnd={<ArrowRight className="w-4 h-4" />}
                onClick={handleNextStep}
                className="w-full sm:w-auto justify-center"
              >
                {t('common.next', 'Next: Origin & Photos')}
              </Button>
            ) : (
              <Button
                type="submit"
                form="crop-listing-form"
                variant="lime"
                loading={submitting}
                icon={<Save className="w-4 h-4" />}
                className="w-full sm:w-auto justify-center"
              >
                {listingToEdit ? t('common.save') : t('modals.cropListing.submit')}
              </Button>
            )}
          </div>
        </div>
      }
    >
      {/* 2-Step Progress Strip */}
      <div className="grid grid-cols-2 gap-2 mb-5 p-1 bg-surface-muted rounded-lg border border-line">
        {[
          { num: 1, label: t('modals.cropListing.step1', '1. Produce & Pricing') },
          { num: 2, label: t('modals.cropListing.step2', '2. Origin & Photos') },
        ].map((s) => {
          const active = step === s.num;
          const completed = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={async () => {
                if (s.num === 1) setStep(1);
                else await handleNextStep();
              }}
              className={[
                'h-9 px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer',
                active
                  ? 'bg-surface text-brand-800 dark:text-lime-400 border border-line shadow-xs'
                  : completed
                  ? 'text-success hover:bg-surface/60'
                  : 'text-ink-muted hover:text-ink',
              ].join(' ')}
            >
              {completed && <Check className="w-3.5 h-3.5" />}
              <span className="truncate">{s.label}</span>
            </button>
          );
        })}
      </div>

      <form id="crop-listing-form" onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
        {step === 1 && (
          <div className="space-y-4 fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label={t('modals.cropListing.cropName')}
                htmlFor="crop-name-input"
                required
                error={errors.cropName?.message}
              >
                <Input
                  id="crop-name-input"
                  placeholder="e.g. Sharbati Wheat, Alphonso Mango"
                  invalid={Boolean(errors.cropName)}
                  {...register('cropName')}
                />
              </FormField>

              <FormField
                label={t('modals.cropListing.category', 'Harvest Category')}
                htmlFor="crop-category-select"
                required
                error={errors.categoryId?.message}
              >
                <Select
                  id="crop-category-select"
                  invalid={Boolean(errors.categoryId)}
                  {...register('categoryId')}
                >
                  <option value="">{t('modals.cropListing.selectCategory', 'Select harvest category...')}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {translateCategory(c.name, t)}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField
                label={t('modals.cropListing.quantity')}
                htmlFor="crop-qty-input"
                required
                error={errors.quantity?.message}
              >
                <Input
                  id="crop-qty-input"
                  type="number"
                  step="0.001"
                  placeholder="500"
                  invalid={Boolean(errors.quantity)}
                  {...register('quantity')}
                />
              </FormField>

              <FormField
                label={t('modals.cropListing.unit')}
                htmlFor="crop-unit-select"
                required
                error={errors.unit?.message}
              >
                <Select id="crop-unit-select" invalid={Boolean(errors.unit)} {...register('unit')}>
                  {defaultUnits.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                label={`${t('modals.cropListing.pricePerUnit')} (₹)`}
                htmlFor="crop-price-input"
                required
                error={errors.pricePerUnit?.message}
              >
                <Input
                  id="crop-price-input"
                  type="number"
                  step="0.01"
                  placeholder="2450.00"
                  invalid={Boolean(errors.pricePerUnit)}
                  {...register('pricePerUnit')}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label={t('modals.cropListing.grade')} htmlFor="crop-grade-select">
                <Select id="crop-grade-select" {...register('quality')}>
                  {defaultQualities.map((q) => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </Select>
              </FormField>

              <div className="flex items-end pb-1">
                <div className="w-full px-3.5 py-2 rounded-lg bg-surface-muted/70 border border-line">
                  <Checkbox {...register('isOrganic')}>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-800 dark:text-lime-400">
                      <Leaf className="w-3.5 h-3.5" />
                      {t('modals.cropListing.isOrganic')}
                    </span>
                  </Checkbox>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5 fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField
                label={t('modals.cropListing.farm')}
                hint={t('common.optional')}
                htmlFor="crop-farm-select"
              >
                <Select id="crop-farm-select" {...register('farmId')}>
                  <option value="">{t('common.all')}</option>
                  {farms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.district || f.state || 'Registered'})
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label={t('modals.cropListing.harvestDate')} htmlFor="crop-harvest-date">
                <Input id="crop-harvest-date" type="date" {...register('harvestDate')} />
              </FormField>

              <FormField label={t('common.location')} htmlFor="crop-location-input">
                <Input
                  id="crop-location-input"
                  placeholder="e.g. Nashik, Maharashtra"
                  {...register('location')}
                />
              </FormField>
            </div>

            <FormField label={t('modals.cropListing.description')} htmlFor="crop-desc-textarea">
              <Textarea
                id="crop-desc-textarea"
                rows={3}
                {...register('description')}
                placeholder="Describe variety, moisture content, storage conditions, packaging, etc."
              />
            </FormField>

            {/* Image Management Section */}
            <div className="pt-4 border-t border-line space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink">
                    {t('modals.cropListing.photos')} {photoCount > 0 ? `(${photoCount})` : ''}
                  </label>
                  <p className="text-[11px] text-ink-muted">
                    {listingToEdit
                      ? t('modals.cropListing.photosEditHint', 'Manage photos for your active produce listing')
                      : t('modals.cropListing.photosNewHint', 'Attach photos (JPEG, PNG, WebP up to 5 MB)')}
                  </p>
                </div>
                <label className="h-9 px-3 bg-surface-muted hover:bg-surface-sunken text-ink border border-line text-xs font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 shrink-0">
                  <Upload className="w-3.5 h-3.5 text-brand-800 dark:text-lime-400" />
                  {uploadingImage
                    ? t('common.uploading', 'Uploading...')
                    : listingToEdit
                    ? t('modals.cropListing.uploadImage', 'Upload Image')
                    : t('modals.cropListing.selectPhoto', 'Select Photo')}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                    className="hidden"
                  />
                </label>
              </div>

              {imageError && <InlineAlert type="error" message={imageError} />}

              {listingToEdit ? (
                images.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                    {images.map((img) => (
                      <div key={img.id} className="relative group rounded-lg overflow-hidden border border-line aspect-video bg-surface-sunken">
                        <img src={img.imageUrl} alt="Produce" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => handleImageDelete(img.id)}
                          className="absolute top-1.5 right-1.5 p-1 bg-red-600/90 hover:bg-red-700 text-white rounded-md opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title={t('common.delete', 'Delete image')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-dashed border-line bg-surface-muted/50 text-center text-xs text-ink-muted flex items-center justify-center gap-2">
                    <ImageIcon className="w-4 h-4 text-ink-subtle" />
                    <span>{t('modals.cropListing.noImages', 'No images uploaded yet (JPEG, PNG, WebP up to 5 MB).')}</span>
                  </div>
                )
              ) : pendingFiles.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {pendingFiles.map((item) => (
                    <div key={item.id} className="relative group rounded-lg overflow-hidden border border-brand-300 dark:border-brand-700 aspect-video bg-surface-sunken">
                      <img src={item.previewUrl} alt="Preview" className="w-full h-full object-cover" />
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-brand-800/90 text-white text-[9px] font-semibold">
                        {t('common.ready', 'Ready')}
                      </span>
                      <button
                        type="button"
                        onClick={() => handlePendingFileDelete(item.id)}
                        className="absolute top-1.5 right-1.5 p-1 bg-red-600/90 hover:bg-red-700 text-white rounded-md opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        title={t('common.delete', 'Remove image')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-dashed border-line bg-surface-muted/50 text-center text-xs text-ink-muted flex items-center justify-center gap-2">
                  <ImageIcon className="w-4 h-4 text-ink-subtle" />
                  <span>{t('modals.cropListing.noPendingPhotos', 'No photos selected. Attach photos now or add them later.')}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
