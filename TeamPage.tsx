
import React from 'react';
import { User } from '../types';
import { db } from '../store';
import { Users, UserPlus, TrendingUp, Copy, Check } from 'lucide-react';
import { APP_CONFIG } from '../constants';

interface Props {
  user: User;
}

const TeamPage: React.FC<Props> = ({ user }) => {
  const [copied, setCopied] = React.useState(false);
  const users = db.getUsers();
  
  // Levels
  const level1 = users.filter(u => u.uplineId === user.id);
  const level2 = users.filter(u => level1.some(l1 => l1.id === u.uplineId));
  const level3 = users.filter(u => level2.some(l2 => l2.id === u.uplineId));

  const referralLink = `${window.location.origin}/#/register?ref=${user.id}`;

  const copyLink = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const calculateTotalCommissions = () => {
    const txs = db.getTransactions();
    return txs
        .filter(t => t.userId === user.id && t.type === 'COMMISSION')
        .reduce((sum, t) => sum + t.amount, 0);
  };

  const renderMember = (member: User, level: number) => (
    <div key={member.id} className="flex items-center justify-between p-4 bg-slate-800/40 rounded-xl border border-slate-700/50">
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center font-bold text-slate-300">
                {member.username.charAt(0).toUpperCase()}
            </div>
            <div>
                <div className="font-bold">{member.username}</div>
                <div className="text-xs text-slate-500">Nivel {level} • Reg: {new Date(member.registeredAt).toLocaleDateString()}</div>
            </div>
        </div>
        <div className="text-right">
            <div className="text-xs text-slate-500 uppercase font-bold">VIPs</div>
            <div className="text-sm font-bold text-blue-400">{member.vipLevels.length > 0 ? `VIP ${Math.max(...member.vipLevels)}` : 'Sin VIP'}</div>
        </div>
    </div>
  );

  return (
    <div className="space-y-8 pb-20">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-600 rounded-2xl text-white"><Users className="w-6 h-6" /></div>
            <div>
                <h1 className="text-3xl font-bold">Mi Equipo</h1>
                <p className="text-slate-400">Gestiona y visualiza tu red de referidos</p>
            </div>
        </div>
        <div className="bg-emerald-500/10 border border-emerald-500/20 px-6 py-3 rounded-2xl flex items-center gap-4">
            <div className="text-sm font-bold text-emerald-400 uppercase tracking-wider">Comisiones Totales</div>
            <div className="text-2xl font-bold text-white">${calculateTotalCommissions().toFixed(2)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Referral Section */}
        <div className="lg:col-span-1 space-y-6">
            <div className="glass-card p-6 rounded-3xl space-y-6">
                <h3 className="text-xl font-bold flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-blue-400" /> Invitar Amigos
                </h3>
                <p className="text-sm text-slate-400">Comparte tu enlace y gana comisiones por sus recargas en 3 niveles.</p>
                <div className="p-4 bg-slate-900 rounded-2xl border border-slate-700 space-y-3">
                    <div className="text-xs text-slate-500 font-bold uppercase">Tu Enlace de Invitación</div>
                    <div className="text-sm font-mono truncate text-blue-300">{referralLink}</div>
                    <button 
                        onClick={copyLink}
                        className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
                    >
                        {copied ? <><Check className="w-4 h-4" /> Copiado</> : <><Copy className="w-4 h-4" /> Copiar Enlace</>}
                    </button>
                </div>

                <div className="space-y-4 pt-4 border-t border-slate-700">
                    <h4 className="font-bold text-sm uppercase text-slate-500 tracking-widest">Plan de Comisiones</h4>
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <span className="text-slate-400">Nivel 1 (Directos)</span>
                            <span className="text-emerald-400 font-bold">10%</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-slate-400">Nivel 2</span>
                            <span className="text-emerald-400 font-bold">4%</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-slate-400">Nivel 3</span>
                            <span className="text-emerald-400 font-bold">1%</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {/* Members List */}
        <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-3 gap-4">
                <div className="glass-card p-4 rounded-2xl text-center">
                    <div className="text-2xl font-bold">{level1.length}</div>
                    <div className="text-[10px] text-slate-500 uppercase font-bold">Nivel 1</div>
                </div>
                <div className="glass-card p-4 rounded-2xl text-center">
                    <div className="text-2xl font-bold">{level2.length}</div>
                    <div className="text-[10px] text-slate-500 uppercase font-bold">Nivel 2</div>
                </div>
                <div className="glass-card p-4 rounded-2xl text-center">
                    <div className="text-2xl font-bold">{level3.length}</div>
                    <div className="text-[10px] text-slate-500 uppercase font-bold">Nivel 3</div>
                </div>
            </div>

            <div className="glass-card p-6 rounded-3xl min-h-[400px]">
                <h3 className="text-xl font-bold mb-6">Miembros de la Red</h3>
                <div className="space-y-4">
                    {level1.length === 0 && level2.length === 0 && level3.length === 0 ? (
                        <div className="text-center py-20 text-slate-500 italic">No tienes referidos aún. ¡Empieza a compartir tu link!</div>
                    ) : (
                        <>
                            {level1.length > 0 && (
                                <div className="space-y-2">
                                    <div className="text-xs font-bold text-slate-600 uppercase mb-2">Directos (L1)</div>
                                    {level1.map(m => renderMember(m, 1))}
                                </div>
                            )}
                            {level2.length > 0 && (
                                <div className="space-y-2 mt-4">
                                    <div className="text-xs font-bold text-slate-600 uppercase mb-2">Indirectos (L2)</div>
                                    {level2.map(m => renderMember(m, 2))}
                                </div>
                            )}
                            {level3.length > 0 && (
                                <div className="space-y-2 mt-4">
                                    <div className="text-xs font-bold text-slate-600 uppercase mb-2">Indirectos (L3)</div>
                                    {level3.map(m => renderMember(m, 3))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default TeamPage;
