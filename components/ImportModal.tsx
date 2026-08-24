'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Property, PROPERTY_TYPES, LOCATIONS, detectPortal } from '@/lib/types';
import { checkPropertyDuplicate, propertyHash } from '@/lib/duplicates';
import {
  X,
  Download,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Globe,
} from 'lucide-react';

interface ImportModalProps {
  onClose: () => void;
  onSaved: (property: Property) => void;
  existingProperties: Property[];
}

interface ExtractedData {
  title: string | null;
  price: number | null;
  location: string | null;
  address: string | null;
  property_type: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  area_sqm: number | null;
  image_url: string | null;
  agency_name: string | null;
  agency_phone: string | null;
  source_name: string | null;
  source_url: string;
  availability_text: string | null;
}

export default function ImportModal({ onClose, onSaved, existingProperties }: ImportModalProps) {
  const [url, setUrl] = useState('');
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [extracted, setExtracted] = useState<ExtractedData | null>(null);
  const [duplicate, setDuplicate] = useState<{ similarity: string; existing: Property } | null>(null);
  const [forceSave, setForceSave] = useState(false);

  // Editable fields from extracted data
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [propertyType, setPropertyType] = useState('T2 Apartment');
  const [bedrooms, setBedrooms] = useState('2');
  const [bathrooms, setBathrooms] = useState('1');
  const [areaSqm, setAreaSqm] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [agencyPhone, setAgencyPhone] = useState('');
  const [gdprConsent, setGdprConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const handleFetch = async () => {
    setFetchError('');
    setExtracted(null);
    setDuplicate(null);
    setForceSave(false);

    if (!url.trim()) {
      setFetchError('Please enter a property listing URL.');
      return;
    }

    let validUrl = url.trim();
    if (!validUrl.startsWith('http://') && !validUrl.startsWith('https://')) {
      validUrl = 'https://' + validUrl;
    }

    setFetching(true);

    try {
      const apiUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/import-listing`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ url: validUrl }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || `Server returned ${response.status}`);
      }

      const result = await response.json();
      if (!result.success || !result.data) {
        throw new Error('No data extracted from the page.');
      }

      const data = result.data as ExtractedData;
      setExtracted(data);

      // Populate editable fields
      setTitle(data.title || '');
      setAddress(data.address || '');
      setLocation(data.location || '');
      setPrice(data.price ? String(data.price) : '');
      setPropertyType(data.property_type || 'T2 Apartment');
      setBedrooms(data.bedrooms ? String(data.bedrooms) : '2');
      setBathrooms(data.bathrooms ? String(data.bathrooms) : '1');
      setAreaSqm(data.area_sqm ? String(data.area_sqm) : '');
      setImageUrl(data.image_url || '');
      setAgencyName(data.agency_name || '');
      setAgencyPhone(data.agency_phone || '');

      // Check for duplicates
      const dupCheck = checkPropertyDuplicate(
        {
          address: data.address || '',
          price: data.price || 0,
          property_type: data.property_type || '',
          location: data.location || '',
          source_url: data.source_url,
        },
        existingProperties,
      );
      if (dupCheck.isDuplicate && dupCheck.existing) {
        setDuplicate({
          similarity: dupCheck.similarity,
          existing: dupCheck.existing as Property,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setFetchError(msg);
    } finally {
      setFetching(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');

    if (!title.trim() || !address.trim() || !location.trim() || !price.trim()) {
      setSaveError('Title, address, location, and price are required before saving.');
      return;
    }
    if (!gdprConsent) {
      setSaveError('GDPR consent is required to add an imported property.');
      return;
    }

    if (duplicate && !forceSave) {
      setSaveError('A duplicate was detected. Check "Save anyway" to override, or cancel.');
      return;
    }

    setSaving(true);
    const hash = propertyHash({
      address: address.trim(),
      price: parseFloat(price),
      property_type: propertyType,
      location: location.trim(),
    });

    const availabilityStatus = extracted?.availability_text || 'unknown';

    const { data, error: supaError } = await supabase
      .from('properties')
      .insert({
        title: title.trim(),
        address: address.trim(),
        location: location.trim(),
        price: parseFloat(price),
        property_type: propertyType,
        bedrooms: parseInt(bedrooms) || 1,
        bathrooms: parseInt(bathrooms) || 1,
        area_sqm: areaSqm ? parseFloat(areaSqm) : null,
        seller_name: agencyName.trim() || 'Imported Seller',
        seller_email: 'imported@listing.agent',
        gdpr_consent: gdprConsent,
        image_url: imageUrl.trim() || null,
        source_url: extracted?.source_url || url.trim(),
        source_name: extracted?.source_name || detectPortal(url) || 'manual',
        source_hash: hash,
        agency_name: agencyName.trim() || null,
        agency_phone: agencyPhone.trim() || null,
        availability_status: availabilityStatus,
        availability_checked_at: new Date().toISOString(),
      })
      .select()
      .single();

    setSaving(false);
    if (supaError) {
      setSaveError(`Failed to save: ${supaError.message}`);
      return;
    }
    onSaved(data as Property);
  };

  const inputClass =
    'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none transition-all';
  const labelClass = 'text-xs font-semibold text-slate-600 mb-1 block';

  const portal = url ? detectPortal(url) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white rounded-t-2xl z-10">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-violet-100 flex items-center justify-center">
              <Download className="w-5 h-5 text-violet-600" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Import Listing from URL</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {/* URL Input */}
          <div>
            <label className={labelClass}>Real Estate Listing URL</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  className={`${inputClass} pl-9`}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://www.idealista.pt/imovel/..."
                  disabled={fetching}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleFetch();
                    }
                  }}
                />
              </div>
              <button
                onClick={handleFetch}
                disabled={fetching || !url.trim()}
                className="px-4 py-2 rounded-lg bg-violet-600 text-white font-semibold text-sm hover:bg-violet-700 transition-all flex items-center gap-2 disabled:opacity-50 whitespace-nowrap"
              >
                {fetching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Fetch
              </button>
            </div>
            {portal && (
              <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Detected portal: <span className="font-semibold">{portal}</span>
              </p>
            )}
          </div>

          {fetchError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2.5 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{fetchError}</span>
            </div>
          )}

          {/* Duplicate Warning */}
          {duplicate && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-4">
              <div className="flex items-start gap-2 mb-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-amber-800">
                    {duplicate.similarity === 'exact' ? 'Exact Duplicate Detected' : 'Likely Duplicate Detected'}
                  </h3>
                  <p className="text-xs text-amber-700 mt-1">
                    A {duplicate.similarity} match already exists in your database:
                  </p>
                </div>
              </div>
              <div className="bg-white/60 rounded-lg p-2.5 text-xs text-slate-700">
                <p className="font-semibold">{duplicate.existing.title}</p>
                <p className="text-slate-500 mt-0.5">
                  {duplicate.existing.address}, {duplicate.existing.location} — €{duplicate.existing.price.toLocaleString()}
                </p>
              </div>
              <label className="flex items-center gap-2 mt-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={forceSave}
                  onChange={(e) => setForceSave(e.target.checked)}
                  className="w-4 h-4 rounded border-2 border-amber-400 text-amber-600 focus:ring-2 focus:ring-amber-400 cursor-pointer"
                />
                <span className="text-xs font-medium text-amber-800">Save anyway (override duplicate check)</span>
              </label>
            </div>
          )}

          {/* Extracted data form */}
          {extracted && (
            <form onSubmit={handleSave} className="space-y-4 border-t border-slate-100 pt-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-violet-600 uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" />
                Extracted Data — Review &amp; Edit
              </div>

              {extracted.image_url && (
                <div className="rounded-lg overflow-hidden border border-slate-200 max-h-40">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={extracted.image_url} alt="Listing preview" className="w-full h-40 object-cover" />
                </div>
              )}

              <div>
                <label className={labelClass}>Title *</label>
                <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>

              <div>
                <label className={labelClass}>Address *</label>
                <input className={inputClass} value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Location *</label>
                  <select className={inputClass} value={location} onChange={(e) => setLocation(e.target.value)}>
                    <option value="">Select...</option>
                    {LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>{loc}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Price (€) *</label>
                  <input className={inputClass} value={price} onChange={(e) => setPrice(e.target.value)} type="number" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Type</label>
                  <select className={inputClass} value={propertyType} onChange={(e) => setPropertyType(e.target.value)}>
                    {PROPERTY_TYPES.filter((pt) => pt !== 'Any').map((pt) => (
                      <option key={pt} value={pt}>{pt}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Beds</label>
                  <select className={inputClass} value={bedrooms} onChange={(e) => setBedrooms(e.target.value)}>
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Baths</label>
                  <select className={inputClass} value={bathrooms} onChange={(e) => setBathrooms(e.target.value)}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Area (m²)</label>
                  <input className={inputClass} value={areaSqm} onChange={(e) => setAreaSqm(e.target.value)} type="number" />
                </div>
                <div>
                  <label className={labelClass}>Agency Phone</label>
                  <input className={inputClass} value={agencyPhone} onChange={(e) => setAgencyPhone(e.target.value)} />
                </div>
              </div>

              <div>
                <label className={labelClass}>Agency Name</label>
                <input className={inputClass} value={agencyName} onChange={(e) => setAgencyName(e.target.value)} />
              </div>

              {/* Availability indicator */}
              {extracted.availability_text && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-600">Availability:</span>
                  <span className={`px-2 py-0.5 rounded-md font-medium ${
                    extracted.availability_text === 'available'
                      ? 'text-emerald-600 bg-emerald-50'
                      : extracted.availability_text === 'sold'
                      ? 'text-red-500 bg-red-50'
                      : 'text-amber-600 bg-amber-50'
                  }`}>
                    {extracted.availability_text.replace(/_/g, ' ')}
                  </span>
                </div>
              )}

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gdprConsent}
                  onChange={(e) => setGdprConsent(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded border-2 border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500 cursor-pointer"
                />
                <span className="text-xs text-slate-600 leading-relaxed">
                  I confirm this listing data is processed in compliance with GDPR and the source website&apos;s terms.
                </span>
              </label>

              {saveError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">{saveError}</div>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-violet-600 text-white font-semibold text-sm hover:bg-violet-700 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {saving ? 'Saving...' : 'Save Listing'}
                </button>
              </div>
            </form>
          )}

          {!extracted && !fetching && !fetchError && (
            <div className="text-center py-8">
              <Globe className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400">
                Paste a listing URL from Idealista, Imovirtual, Sapo Casa, or other Portuguese real estate portals.
                The system will fetch and extract property details automatically.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
