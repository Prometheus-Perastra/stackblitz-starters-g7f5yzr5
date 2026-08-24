'use client';

import React, { useState } from 'react';
import { MatchResult } from '@/lib/matching';
import { COMMISSION_RATE } from '@/lib/types';
import {
  TrendingUp,
  ShieldCheck,
  Lock,
  Euro,
  MapPin,
  Home,
  BedDouble,
  Bath,
  X,
  Mail,
  Globe,
  Building,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
} from 'lucide-react';

interface MatchCardProps {
  match: MatchResult;
  onIntroduce: (match: MatchResult) => void;
  onReject: (match: MatchResult) => void;
}

export default function MatchCard({ match, onIntroduce, onReject }: MatchCardProps) {
  const { buyer, property, score, projectedCommission, agentSplit } = match;
  const buyerConsent = buyer.gdpr_consent;
  const sellerConsent = property.gdpr_consent;
  const bothConsent = buyerConsent && sellerConsent;

  const scoreColor =
    score >= 85 ? 'text-emerald-600 bg-emerald-50' : score >= 65 ? 'text-amber-600 bg-amber-50' : 'text-slate-600 bg-slate-100';
  const scoreBar =
    score >= 85 ? 'bg-emerald-500' : score >= 65 ? 'bg-amber-500' : 'bg-slate-400';

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden transition-all duration-200 hover:shadow-md ${
        !bothConsent ? 'opacity-75' : ''
      }`}
    >
      {/* Score Banner */}
      <div className="relative px-5 pt-5 pb-3 border-b border-slate-100">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 mb-1">
              {property.source_url && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-violet-600 bg-violet-50 px-1.5 py-0.5 rounded-md">
                  <Globe className="w-3 h-3" />
                  {property.source_name || 'imported'}
                </span>
              )}
              {property.availability_status === 'available' && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md">
                  <CheckCircle2 className="w-3 h-3" />
                  Available
                </span>
              )}
              {property.availability_status === 'sold' && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-red-500 bg-red-50 px-1.5 py-0.5 rounded-md">
                  <XCircle className="w-3 h-3" />
                  Sold
                </span>
              )}
              {property.availability_status === 'under_contract' && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-md">
                  <Clock className="w-3 h-3" />
                  Under Contract
                </span>
              )}
            </div>
            <h3 className="text-base font-bold text-slate-900 truncate">{property.title}</h3>
            <div className="flex items-center gap-1.5 text-sm text-slate-500 mt-0.5">
              <MapPin className="w-3.5 h-3.5" />
              <span className="truncate">{property.location}</span>
            </div>
          </div>
          <div className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-center ${scoreColor}`}>
            <span className="text-xl font-extrabold leading-none">{score}</span>
            <span className="text-xs font-medium block mt-0.5">match</span>
          </div>
        </div>

        {/* Score bar */}
        <div className="mt-3 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full ${scoreBar} transition-all duration-500`}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>

      {/* Property + Buyer details */}
      <div className="px-5 py-4 space-y-4">
        {/* Property specs */}
        <div className="flex flex-wrap gap-3 text-xs">
          <span className="inline-flex items-center gap-1 bg-slate-50 text-slate-600 px-2.5 py-1 rounded-lg font-medium">
            <Home className="w-3.5 h-3.5" />
            {property.property_type}
          </span>
          <span className="inline-flex items-center gap-1 bg-slate-50 text-slate-600 px-2.5 py-1 rounded-lg font-medium">
            <BedDouble className="w-3.5 h-3.5" />
            {property.bedrooms} bed
          </span>
          <span className="inline-flex items-center gap-1 bg-slate-50 text-slate-600 px-2.5 py-1 rounded-lg font-medium">
            <Bath className="w-3.5 h-3.5" />
            {property.bathrooms} bath
          </span>
          {property.area_sqm && (
            <span className="inline-flex items-center bg-slate-50 text-slate-600 px-2.5 py-1 rounded-lg font-medium">
              {property.area_sqm} m²
            </span>
          )}
        </div>

        {/* Parties */}
        <div className="grid grid-cols-2 gap-3">
          {/* Buyer */}
          <div className="bg-blue-50/50 rounded-xl p-3 border border-blue-100/50">
            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Buyer</span>
            <p className="text-sm font-semibold text-slate-800 mt-0.5 truncate">{buyer.name}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Budget: €{(buyer.budget_min / 1000).toFixed(0)}k–€{(buyer.budget_max / 1000).toFixed(0)}k
            </p>
          </div>

          {/* Seller */}
          <div className="bg-emerald-50/50 rounded-xl p-3 border border-emerald-100/50">
            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Seller</span>
            <p className="text-sm font-semibold text-slate-800 mt-0.5 truncate">{property.seller_name}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Asking: €{(property.price / 1000).toFixed(0)}k
            </p>
            {property.agency_name && (
              <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-0.5 truncate">
                <Building className="w-3 h-3" />
                {property.agency_name}
              </p>
            )}
          </div>
        </div>

        {/* GDPR Status */}
        <div className="flex items-center gap-2 text-xs">
          <span className="font-medium text-slate-600">GDPR:</span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium ${
              buyerConsent ? 'text-emerald-600 bg-emerald-50' : 'text-red-500 bg-red-50'
            }`}
          >
            {buyerConsent ? <ShieldCheck className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            Buyer
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium ${
              sellerConsent ? 'text-emerald-600 bg-emerald-50' : 'text-red-500 bg-red-50'
            }`}
          >
            {sellerConsent ? <ShieldCheck className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            Seller
          </span>
        </div>

        {/* Commission */}
        <div className="flex items-center justify-between bg-slate-900 rounded-xl px-4 py-3">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Est. Commission ({(COMMISSION_RATE * 100).toFixed(0)}%)
            </span>
            <span className="text-lg font-bold text-white flex items-center gap-1 mt-0.5">
              <Euro className="w-4 h-4" />
              {projectedCommission.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Agent Split</span>
            <p className="text-sm font-semibold text-blue-400 mt-0.5">
              €{agentSplit.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="px-5 pb-5 flex gap-2">
        <button
          onClick={() => onReject(match)}
          className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50 transition-all flex items-center justify-center gap-1.5"
        >
          <X className="w-4 h-4" /> Reject
        </button>
        <button
          onClick={() => onIntroduce(match)}
          disabled={!bothConsent}
          className={`flex-1 py-2.5 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-1.5 ${
            bothConsent
              ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          {bothConsent ? (
            <>
              <Mail className="w-4 h-4" /> Introduce
            </>
          ) : (
            <>
              <Lock className="w-4 h-4" /> Locked
            </>
          )}
        </button>
        {property.source_url && (
          <a
            href={property.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 text-slate-400 hover:text-violet-600 hover:border-violet-300 transition-all"
            title="View original listing"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        )}
      </div>
    </div>
  );
}
