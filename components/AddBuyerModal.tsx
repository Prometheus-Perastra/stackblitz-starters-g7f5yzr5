'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Buyer, PROPERTY_TYPES, LOCATIONS } from '@/lib/types';
import { buyerHash } from '@/lib/duplicates';
import { X, UserPlus, Loader2, Building } from 'lucide-react';

interface AddBuyerModalProps {
  onClose: () => void;
  onSaved: (buyer: Buyer) => void;
}

export default function AddBuyerModal({ onClose, onSaved }: AddBuyerModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [location, setLocation] = useState('');
  const [propertyType, setPropertyType] = useState('Any');
  const [bedroomsMin, setBedroomsMin] = useState('1');
  const [bathroomsMin, setBathroomsMin] = useState('1');
  const [gdprConsent, setGdprConsent] = useState(false);
  const [notes, setNotes] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [agencyEmail, setAgencyEmail] = useState('');
  const [agencyPhone, setAgencyPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !email.trim() || !budgetMax.trim() || !location.trim()) {
      setError('Name, email, max budget, and location are required.');
      return;
    }
    if (!gdprConsent) {
      setError('GDPR consent is required to add a buyer to the matching pipeline.');
      return;
    }

    setSaving(true);
    const { data, error: supaError } = await supabase
      .from('buyers')
      .insert({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        budget_min: parseFloat(budgetMin) || 0,
        budget_max: parseFloat(budgetMax),
        preferred_location: location.trim(),
        property_type: propertyType,
        bedrooms_min: parseInt(bedroomsMin) || 1,
        bathrooms_min: parseInt(bathroomsMin) || 1,
        gdpr_consent: gdprConsent,
        notes: notes.trim() || null,
        agency_name: agencyName.trim() || null,
        agency_email: agencyEmail.trim() || null,
        agency_phone: agencyPhone.trim() || null,
        source_name: 'manual',
        source_hash: buyerHash({ email: email.trim(), name: name.trim() }),
      })
      .select()
      .single();

    setSaving(false);
    if (supaError) {
      setError(`Failed to save: ${supaError.message}`);
      return;
    }
    onSaved(data as Buyer);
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
            <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-blue-600" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Add Buyer Profile</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Full Name *</label>
              <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Lucas Silva" />
            </div>
            <div>
              <label className={labelClass}>Email *</label>
              <input className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@email.pt" type="email" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Phone</label>
              <input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+351 ..." />
            </div>
            <div>
              <label className={labelClass}>Min Budget (€)</label>
              <input className={inputClass} value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} placeholder="300000" type="number" />
            </div>
            <div>
              <label className={labelClass}>Max Budget (€) *</label>
              <input className={inputClass} value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} placeholder="380000" type="number" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Preferred Location *</label>
              <select className={inputClass} value={location} onChange={(e) => setLocation(e.target.value)}>
                <option value="">Select...</option>
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Property Type</label>
              <select className={inputClass} value={propertyType} onChange={(e) => setPropertyType(e.target.value)}>
                {PROPERTY_TYPES.map((pt) => (
                  <option key={pt} value={pt}>{pt}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Min Bedrooms</label>
              <select className={inputClass} value={bedroomsMin} onChange={(e) => setBedroomsMin(e.target.value)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n}+</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Min Bathrooms</label>
              <select className={inputClass} value={bathroomsMin} onChange={(e) => setBathroomsMin(e.target.value)}>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>{n}+</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Notes</label>
            <textarea className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Special preferences..." />
          </div>

          <div className="border-t border-slate-100 pt-4">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Building className="w-3.5 h-3.5" /> Agency Lead Source (Optional)
            </span>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className={labelClass}>Agency Name</label>
                <input className={inputClass} value={agencyName} onChange={(e) => setAgencyName(e.target.value)} placeholder="Remax Lisbon" />
              </div>
              <div>
                <label className={labelClass}>Agency Email</label>
                <input className={inputClass} value={agencyEmail} onChange={(e) => setAgencyEmail(e.target.value)} placeholder="contact@remax.pt" type="email" />
              </div>
            </div>
            <div className="mt-3">
              <label className={labelClass}>Agency Phone</label>
              <input className={inputClass} value={agencyPhone} onChange={(e) => setAgencyPhone(e.target.value)} placeholder="+351 ..." />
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
              Buyer has given GDPR consent to process personal data for matchmaking purposes.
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
              className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {saving ? 'Saving...' : 'Add Buyer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
