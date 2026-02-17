
import React from 'react';
import { Property } from '../types';

interface CompareModalProps {
  properties: Property[];
  isOpen: boolean;
  onClose: () => void;
  onRemove: (property: Property) => void;
}

const CompareModal: React.FC<CompareModalProps> = ({ properties, isOpen, onClose, onRemove }) => {
  if (!isOpen) return null;

  const features = [
    { label: 'Price', key: 'price', format: (v: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v) },
    { label: 'Beds', key: 'beds' },
    { label: 'Baths', key: 'baths' },
    { label: 'Sqft', key: 'sqft', format: (v: number) => v.toLocaleString() },
    { label: 'Type', key: 'type' },
    { label: 'Year Built', key: 'yearBuilt' },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 dark:bg-black/95 backdrop-blur-3xl animate-in fade-in duration-300">
      <div className="bg-[var(--bg-base)] border border-[var(--border-color)] rounded-[3rem] w-full max-w-7xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-in zoom-in duration-500">
        
        {/* Header */}
        <div className="px-10 py-8 border-b border-[var(--border-color)] flex justify-between items-center bg-slate-50 dark:bg-slate-900/40">
          <div>
            <h2 className="text-3xl font-black text-[var(--text-main)] tracking-tighter uppercase">Market Comparison</h2>
            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-[0.2em] mt-1">Analyzing {properties.length} selected assets</p>
          </div>
          <button onClick={onClose} className="p-4 bg-slate-200 dark:bg-white/5 hover:bg-emerald-500 hover:text-black text-slate-500 dark:text-slate-400 rounded-2xl transition-all border border-slate-300 dark:border-white/10">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-x-auto custom-scrollbar p-10">
          <div className="min-w-max flex gap-8">
            {/* Feature Labels Column */}
            <div className="w-48 pt-64 space-y-12">
              {features.map(f => (
                <div key={f.label} className="h-16 flex items-center">
                  <span className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-[0.3em]">{f.label}</span>
                </div>
              ))}
            </div>

            {/* Properties Columns */}
            {properties.map(p => (
              <div key={p.id} className="w-72 flex flex-col relative animate-in slide-in-from-right-8 duration-500">
                <button 
                  onClick={() => onRemove(p)}
                  className="absolute -top-4 -right-4 z-10 p-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-full border border-red-500/20 transition-all shadow-sm"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>

                <div className="h-48 rounded-[2rem] overflow-hidden mb-8 border border-[var(--border-color)] group shadow-sm bg-slate-200">
                  <img src={p.images[0]} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="" />
                </div>
                
                <div className="mb-10 px-2">
                  <h3 className="text-xl font-black text-[var(--text-main)] truncate mb-1">{p.address}</h3>
                  <p className="text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">{p.city}, {p.state}</p>
                </div>

                <div className="space-y-12 bg-slate-100 dark:bg-white/5 rounded-[2.5rem] p-8 border border-[var(--border-color)]">
                  {features.map(f => (
                    <div key={f.label} className="h-16 flex flex-col justify-center">
                      <span className="text-xl font-black text-[var(--text-main)] tracking-tight">
                        {f.format ? f.format((p as any)[f.key]) : (p as any)[f.key]}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-8 px-4">
                  <button className="w-full py-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-black font-black text-[10px] uppercase tracking-widest rounded-2xl transition-all shadow-sm">
                    View Asset Detail
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompareModal;
