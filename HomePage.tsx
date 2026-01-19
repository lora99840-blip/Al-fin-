
import React, { useState } from 'react';
import { User, VIPLevel, Transaction } from '../types';
import { VIP_DATA, APP_CONFIG } from '../constants';
import { db } from '../store';
import { Lock, CheckCircle2, TrendingUp, Sparkles, Gift, Send, PlayCircle } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface Props {
  user: User;
  onUpdateUser: () => void;
}

const HomePage: React.FC<Props> = ({ user, onUpdateUser }) => {
  const [promoCode, setPromoCode] = useState('');
  const [promoMessage, setPromoMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handleRedeemCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCode.trim()) return;

    const codes = db.getCodes();
    const codeObj = codes.find(c => c.code.toLowerCase() === promoCode.toLowerCase().trim());

    if (!codeObj) {
      setPromoMessage({ type: 'error', text: 'Código no válido o inexistente.' });
      return;
    }

    if (codeObj.claimedByIds.includes(user.id)) {
      setPromoMessage({ type: 'error', text: 'Ya has canjeado este código el día de hoy.' });
      return;
    }

    if (codeObj.usesRemaining <= 0) {
      setPromoMessage({ type: 'error', text: 'Este código ya ha alcanzado su límite de usos.' });
      return;
    }

    const amountToGrant = codeObj.totalAmount / codeObj.totalUses;
    
    const users = db.getUsers();
    const updatedUsers = users.map(u => {
        if (u.id === user.id) {
            return { ...u, commissionBalance: u.commissionBalance + amountToGrant };
        }
        return u;
    });
    db.setUsers(updatedUsers);

    const updatedCodes = codes.map(c => {
        if (c.id === codeObj.id) {
            return { 
                ...c, 
                usesRemaining: c.usesRemaining - 1,
                claimedByIds: [...c.claimedByIds, user.id]
            };
        }
        return c;
    });
    db.setCodes(updatedCodes);

    const txs = db.getTransactions();
    db.setTransactions([...txs, {
        id: uuidv4(),
        userId: user.id,
        amount: amountToGrant,
        type: 'PROMO_CODE',
        description: `Bono de Cupón: ${codeObj.code} (Añadido a Balance de Retiro)`,
        createdAt: Date.now()
    }]);

    setPromoMessage({ 
      type: 'success', 
      text: `¡Éxito! Has recibido $${amountToGrant.toFixed(2)}. Fondos añadidos a tu balance de retiro.` 
    });
    setPromoCode('');
    
    // Notificar al componente principal para actualizar el balance visualmente sin recargar
    onUpdateUser();
  };

  const buyVIP = (vip: VIPLevel) => {
    if (user.vipLevels.includes(vip.id)) return;
    
    const totalBalance = user.balance + user.commissionBalance;
    if (totalBalance < vip.price) {
        alert("Balance insuficiente. Por favor realiza una recarga por el monto exacto para activar el VIP automáticamente o recarga fondos manualmente.");
        return;
    }

    if (confirm(`¿Deseas activar el alquiler de: ${vip.niche} por $${vip.price}?`)) {
        const dailyProfit = vip.price * 0.065;
        const users = db.getUsers();
        const updatedUsers = users.map(u => {
            if (u.id === user.id) {
                let remainingCost = vip.price;
                let newBalance = u.balance;
                let newCommBalance = u.commissionBalance;

                if (newBalance >= remainingCost) {
                    newBalance -= remainingCost;
                    remainingCost = 0;
                } else {
                    remainingCost -= newBalance;
                    newBalance = 0;
                    newCommBalance -= remainingCost;
                }

                let finalCommBalance = newCommBalance + dailyProfit;
                if (vip.id === 1 && u.hasWelcomeBonus) {
                    finalCommBalance += APP_CONFIG.WELCOME_BONUS;
                }

                return { 
                    ...u, 
                    balance: newBalance, 
                    commissionBalance: finalCommBalance,
                    vipLevels: [...u.vipLevels, vip.id].sort((a,b) => a-b),
                    hasWelcomeBonus: vip.id === 1 ? false : u.hasWelcomeBonus
                };
            }
            return u;
        });
        db.setUsers(updatedUsers);

        const txs = db.getTransactions();
        const newTxs: Transaction[] = [
            ...txs, 
            { id: uuidv4(), userId: user.id, amount: -vip.price, type: 'VIP_PURCHASE', description: `Alquiler Manual: ${vip.name} (${vip.niche})`, createdAt: Date.now() },
            { id: uuidv4(), userId: user.id, amount: dailyProfit, type: 'COMMISSION', description: `Ganancia Diaria: ${vip.name}`, createdAt: Date.now() }
        ];
        if (vip.id === 1 && user.hasWelcomeBonus) {
            newTxs.push({ id: uuidv4(), userId: user.id, amount: APP_CONFIG.WELCOME_BONUS, type: 'BONUS', description: 'Activación Bono Bienvenida', createdAt: Date.now() });
        }
        db.setTransactions(newTxs);
        alert(`¡Felicidades! Tu activo ${vip.niche} ya está generando beneficios.`);
        onUpdateUser();
    }
  };

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 relative overflow-hidden rounded-3xl p-8 bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-xl shadow-blue-500/20">
          <div className="relative z-10">
            <h2 className="text-3xl font-bold mb-2">Hola, {user.username}</h2>
            <p className="text-blue-100 mb-6 text-lg">Tu inversión diaria rinde <span className="font-bold text-white">6.5%</span></p>
            <div className="flex flex-wrap gap-4">
               <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4 flex-1 min-w-[140px]">
                  <div className="text-xs text-blue-100 uppercase font-bold tracking-wider mb-1">Capital (Inversión)</div>
                  <div className="text-2xl font-bold">${user.balance.toFixed(2)}</div>
               </div>
               <div className="bg-emerald-500/30 backdrop-blur-md rounded-2xl p-4 flex-1 min-w-[140px] border border-emerald-400/30">
                  <div className="text-xs text-emerald-100 uppercase font-bold tracking-wider mb-1">Ganancias (Retiro)</div>
                  <div className="text-2xl font-bold">${user.commissionBalance.toFixed(2)}</div>
               </div>
            </div>
          </div>
          <TrendingUp className="absolute -right-10 -bottom-10 w-64 h-64 text-white/5 rotate-12" />
        </div>

        <div className="glass-card rounded-3xl p-8 flex flex-col justify-center border-emerald-500/20">
            <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-emerald-500/20 rounded-2xl text-emerald-400"><Gift className="w-6 h-6" /></div>
                <h3 className="text-xl font-bold">Código Promo</h3>
            </div>
            <p className="text-slate-400 text-[10px] mb-4 uppercase font-bold tracking-widest">Las ganancias de códigos son retirables</p>
            <form onSubmit={handleRedeemCode} className="space-y-4">
                <div className="relative">
                    <input 
                        type="text" 
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        placeholder="CÓDIGO"
                        className="w-full bg-slate-800/50 border border-slate-700 p-4 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 uppercase font-mono font-bold"
                    />
                    <button type="submit" className="absolute right-2 top-2 bottom-2 bg-emerald-600 px-4 rounded-lg hover:bg-emerald-500 transition-colors">
                        <Send className="w-5 h-5 text-white" />
                    </button>
                </div>
                {promoMessage && (
                    <div className={`text-xs font-bold text-center p-2 rounded-lg ${promoMessage.type === 'success' ? 'text-emerald-400 bg-emerald-400/10' : 'text-rose-400 bg-rose-400/10'}`}>
                        {promoMessage.text}
                    </div>
                )}
            </form>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-600 rounded-lg"><Sparkles className="w-5 h-5" /></div>
                <h2 className="text-2xl font-bold">Activos VIP</h2>
            </div>
            <div className="hidden sm:block text-sm text-slate-400 font-medium">ROI: 6.5% / Día</div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {VIP_DATA.map((vip) => {
                const isOwned = user.vipLevels.includes(vip.id);
                const isLocked = vip.isLocked && !isOwned;
                
                return (
                    <div 
                        key={vip.id}
                        className={`group glass-card rounded-[2.5rem] p-6 transition-all relative overflow-hidden flex flex-col border-2 ${isOwned ? 'border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.1)]' : isLocked ? 'opacity-60 grayscale' : 'border-slate-800 hover:border-blue-500'}`}
                    >
                        {isOwned && (
                            <div className="absolute top-0 right-0 left-0 h-1 bg-emerald-500 overflow-hidden">
                                <div className="h-full bg-white/40 animate-progress"></div>
                            </div>
                        )}
                        
                        <div className="flex justify-between items-start mb-6">
                            <div className={`text-5xl p-4 rounded-3xl ${isOwned ? 'bg-emerald-500/10' : 'bg-slate-800/50'}`}>
                                {vip.icon}
                            </div>
                            <div className="text-right">
                                <div className={`text-[10px] font-black uppercase tracking-widest ${isOwned ? 'text-emerald-400' : 'text-slate-500'}`}>
                                    Nivel
                                </div>
                                <div className="text-2xl font-black">{vip.id}</div>
                            </div>
                        </div>

                        <h3 className="text-xl font-black mb-1 text-white uppercase tracking-tight">{vip.name}</h3>
                        <p className="text-slate-500 text-xs font-bold mb-6 uppercase tracking-wider">{vip.niche}</p>

                        <div className="space-y-4 mb-6">
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-slate-500 font-bold">VALOR</span>
                                <span className="text-white font-black">${vip.price.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-slate-500 font-bold">GANANCIA</span>
                                <span className="text-emerald-400 font-black">+${(vip.price * 0.065).toFixed(2)} / día</span>
                            </div>
                        </div>

                        <button 
                            onClick={() => buyVIP(vip)}
                            disabled={isOwned || isLocked}
                            className={`w-full py-4 rounded-2xl font-black uppercase tracking-widest text-[11px] transition-all flex items-center justify-center gap-2 ${
                                isOwned 
                                ? 'bg-emerald-500 text-white cursor-default' 
                                : isLocked 
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20'
                            }`}
                        >
                            {isOwned ? (
                                <><PlayCircle className="w-4 h-4 animate-pulse" /> ACTIVO - EN ALQUILER</>
                            ) : isLocked ? (
                                <><Lock className="w-4 h-4" /> BLOQUEADO</>
                            ) : (
                                'ALQUILAR AHORA'
                            )}
                        </button>
                    </div>
                );
            })}
        </div>
      </section>

      <style>{`
        @keyframes progress {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
        }
        .animate-progress {
            animation: progress 2s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default HomePage;
