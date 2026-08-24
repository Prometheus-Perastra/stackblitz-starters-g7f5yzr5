'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Property, PROPERTY_TYPES, LOCATIONS } from '@/lib/types';
import { propertyHash } from '@/lib/duplicates';
import { X, HousePlus, Loader2, Building } from 'lucide-react';

interface AddPropertyModalProps {
  onClose: () => void;
  onSaved: (property: Property) => void;
}

export default function AddPropertyModal({ onClose, onSaved }: AddPropertyModalProps) {
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [propertyType, setPropertyType] = useState('T2 Apartment');
  const [bedrooms, setBedrooms] = useState('2');
  const [bathrooms, setBathrooms] = useState('1');
  const [areaSqm, setAreaSqm] = useState('');
  const [sellerName, setSellerName] = useState('');
  const [sellerEmail, setSellerEmail] = useState('');
  const [sellerPhone, setSellerPhone] = useState('');
  const [gdprConsent, setGdprConsent] = useState(false);
  const [agencyName, setAgencyName] = useState('');
  const [agencyEmail, setAgencyEmail] = useState('');
  const [agencyPhone, setAgencyPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !address.trim() || !location.trim() || !price.trim() || !sellerName.trim() || !sellerEmail.trim()) {
      setError('Title, address, location, price, seller name, and seller email are required.');
      return;
    }
    if (!gdprConsent) {
      setError('GDPR consent is required to add a property to the matching pipeline.');
      return;
    }

    setSaving(true);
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
        seller_name: sellerName.trim(),
        seller_email: sellerEmail.trim(),
        seller_phone: sellerPhone.trim() || null,
        gdpr_consent: gdprConsent,
        agency_name: agencyName.trim() || null,
        agency_email: agencyEmail.trim() || null,
        agency_phone: agencyPhone.trim() || null,
        source_name: 'manual',
        source_hash: propertyHash({
          address: address.trim(),
          price: parseFloat(price),
          property_type: propertyType,
          location: location.trim(),
        }),
        availability_status: 'unknown',
      })
      .select()
      .single();

    setSaving(false);
    if (supaError) {
      setError(`Failed to save: ${supaError.message}`);
      return;
    }
    onSaved(data as Property);
  };

  const inputClass =
    'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none transition-all';
  const labelClass = 'text-xs font-semibold text-slate-600 mb-1 block';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white rounded-t-2xl z-10">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center">
              <HousePlus className="w-5 h-5 text-emerald-600" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Add Property Listing</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className={labelClass}>Listing Title *</label>
            <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Modern T2 in Príncipe Real" />
          </div>

          <div>
            <label className={labelClass}>Address *</label>
            <input className={inputClass} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Rua da Escola Politécnica 45" />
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
              <input className={inputClass} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="340000" type="number" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Property Type</label>
              <select className={inputClass} value={propertyType} onChange={(e) => setPropertyType(e.target.value)}>
                {PROPERTY_TYPES.filter((pt) => pt !== 'Any').map((pt) => (
                  <option key={pt} value={pt}>{pt}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Bedrooms</label>
              <select className={inputClass} value={bedrooms} onChange={(e) => setBedrooms(e.target.value)}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Bathrooms</label>
              <select className={inputClass} value={bathrooms} onChange={(e) => setBathrooms(e.target.value)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Area (m²)</label>
            <input className={inputClass} value={areaSqm} onChange={(e) => setAreaSqm(e.target.value)} placeholder="85" type="number" />
          </div>

          <div className="border-t border-slate-100 pt-4">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Building className="w-3.5 h-3.5" /> Agency (Optional)
            </span>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className={labelClass}>Agency Name</label>
                <input className={inputClass} value={agencyName} onChange={(e) => setAgencyName(e.target.value)} placeholder="ERA Portugal" />
              </div>
              <div>
                <label className={labelClass}>Agency Email</label>
                <input className={inputClass} value={agencyEmail} onChange={(e) => setAgencyEmail(e.target.value)} placeholder="info@era.pt" type="email" />
              </div>
            </div>
            <div className="mt-3">
              <label className={labelClass}>Agency Phone</label>
              <input className={inputClass} value={agencyPhone} onChange={(e) => setAgencyPhone(e.target.value)} placeholder="+351 ..." />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Seller Details</span>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className={labelClass}>Seller Name *</label>
                <input className={inputClass} value={sellerName} onChange={(e) => setSellerName(e.target.value)} placeholder="Maria Santos" />
              </div>
              <div>
                <label className={labelClass}>Seller Email *</label>
                <input className={inputClass} value={sellerEmail} onChange={(e) => setSellerEmail(e.target.value)} placeholder="name@email.pt" type="email" />
              </div>
            </div>
            <div className="mt-3">
              <label className={labelClass}>Seller Phone</label>
              <input className={inputClass} value={sellerPhone} onChange={(e) => setSellerPhone(e.target.value)} placeholder="+351 ..." />
            </div>
          </div>

          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={gdprConsent}
              onChange={(e) => setGdprConsent(e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded border-2 border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500 cursor-pointer"
            />
            <span className="text-xs text-slate-600 leading-relaxed">
              Seller has given GDPR consent to process personal data for matchmaking purposes.
            </span>
          </label>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">{error}</div>
          )}

          <div className="flex gap-3 pt-2">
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
              className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {saving ? 'Saving...' : 'Add Property'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
