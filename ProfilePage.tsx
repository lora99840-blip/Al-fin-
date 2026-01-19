
import React, { useState } from 'react';
import { User, Transaction } from '../types';
import { db } from '../store';
import { 
  User as UserIcon, 
  Settings, 
  History, 
  MessageSquare, 
  LogOut, 
  ChevronRight, 
  ExternalLink, 
  CreditCard,
  Lock,
  Save,
  X
} from 'lucide-react';

interface Props {
  user: User;
  onLogout: () => void;
}

const ProfilePage: React.FC<Props> = ({ user, onLogout }) => {
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [newPass, setNewPass] = useState('');
  const transactions = db.getTransactions().filter(t => t.userId === user.id).reverse();

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 4) {
        alert("La contraseña debe tener al menos 4 caracteres.");
        return;
    }
    const allUsers = db.getUsers();
    db.setUsers(allUsers.map(u => u.id === user.id ? { ...u, password: newPass } : u));
    alert("Contraseña actualizada con éxito.");
    setIsChangingPass(false);
    setNewPass('');
  };

  const getTxStyles = (type: Transaction['type']) => {
    switch (type) {
      case 'RECHARGE': return 'bg-emerald-500/20 text-emerald-400';
      case 'WITHDRAWAL': return 'bg-rose-500/20 text-rose-400';
      case 'COMMISSION': return 'bg-blue-500/20 text-blue-400';
      case 'VIP_PURCHASE': return 'bg-amber-500/20 text-amber-400';
      default: return 'bg-slate-500/20 text-slate-400';
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-24">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-blue-600 rounded-2xl"><UserIcon className="w-6 h-6 text-white" /></div>
        <h1 className="text-3xl font-bold">Mi Cuenta</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
            <div className="glass-card rounded-3xl overflow-hidden shadow-2xl">
                <div className="h-24 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700"></div>
                <div className="p-6 -mt-12 text-center">
                    <div className="w-24 h-24 rounded-3xl bg-slate-800 border-4 border-slate-950 mx-auto flex items-center justify-center text-4xl font-bold shadow-xl text-blue-400">
                        {user.username.charAt(0).toUpperCase()}
                    </div>
                    <h3 className="text-2xl font-bold mt-4">{user.username}</h3>
                    <p className="text-slate-400 text-sm font-mono">{user.id}</p>
                    <div className="mt-2 inline-block px-3 py-1 bg-blue-600/20 text-blue-400 text-xs font-bold rounded-full uppercase tracking-widest border border-blue-400/20">
                        {user.vipLevels.length > 0 ? `Usuario VIP ${Math.max(...user.vipLevels)}` : 'Usuario Estándar'}
                    </div>
                </div>
                
                <div className="p-6 border-t border-slate-800 space-y-4">
                    {isChangingPass ? (
                        <form onSubmit={handleUpdatePassword} className="bg-slate-900/50 p-4 rounded-2xl border border-blue-500/20 space-y-3">
                            <label className="block text-xs font-bold text-slate-500 uppercase">Nueva Contraseña</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                                <input 
                                    type="password" 
                                    autoFocus
                                    value={newPass}
                                    onChange={(e) => setNewPass(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 bg-slate-950 rounded-xl border border-slate-800 focus:border-blue-500 outline-none text-sm transition-all"
                                    placeholder="••••••••"
                                />
                            </div>
                            <div className="flex gap-2">
                                <button type="submit" className="flex-1 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1 hover:bg-blue-500 transition-colors"><Save className="w-3 h-3" /> Guardar</button>
                                <button type="button" onClick={() => setIsChangingPass(false)} className="px-3 py-2 bg-slate-800 text-slate-400 rounded-lg hover:bg-slate-700"><X className="w-3 h-3" /></button>
                            </div>
                        </form>
                    ) : (
                        <button 
                            onClick={() => setIsChangingPass(true)}
                            className="w-full flex items-center justify-between p-4 bg-slate-800/50 hover:bg-slate-800 rounded-2xl transition-all"
                        >
                            <div className="flex items-center gap-3">
                                <Settings className="w-5 h-5 text-slate-400" />
                                <span className="font-bold">Cambiar Contraseña</span>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-600" />
                        </button>
                    )}

                    <a 
                        href="https://t.me/TuGrupoTelegram" 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center justify-between p-4 bg-blue-600/10 hover:bg-blue-600/20 rounded-2xl transition-all group"
                    >
                        <div className="flex items-center gap-3">
                            <MessageSquare className="w-5 h-5 text-blue-400" />
                            <span className="font-bold">Grupo Telegram RD</span>
                        </div>
                        <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-blue-400" />
                    </a>
                    
                    <button 
                        onClick={onLogout}
                        className="w-full flex items-center justify-between p-4 bg-rose-600/10 hover:bg-rose-600/20 rounded-2xl transition-all text-rose-400"
                    >
                        <div className="flex items-center gap-3">
                            <LogOut className="w-5 h-5" />
                            <span className="font-bold">Cerrar Sesión</span>
                        </div>
                    </button>
                </div>
            </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
            <div className="glass-card rounded-3xl p-8">
                <div className="flex items-center justify-between mb-8">
                    <h3 className="text-xl font-bold flex items-center gap-2">
                        <History className="w-6 h-6 text-blue-400" /> Registro Financiero
                    </h3>
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-widest border border-slate-700 px-2 py-1 rounded">Actividad reciente</span>
                </div>

                <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                    {transactions.length === 0 ? (
                        <div className="text-center py-24 text-slate-600 italic">Aún no has realizado movimientos financieros.</div>
                    ) : (
                        transactions.map(tx => (
                            <div key={tx.id} className="flex items-center justify-between p-4 bg-slate-800/30 rounded-2xl border border-slate-800/50 hover:bg-slate-800/50 transition-colors">
                                <div className="flex items-center gap-4">
                                    <div className={`p-3 rounded-xl ${getTxStyles(tx.type)}`}>
                                        <CreditCard className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <div className="font-bold text-slate-200 text-sm">{tx.description}</div>
                                        <div className="text-[10px] text-slate-500 uppercase font-bold">{new Date(tx.createdAt).toLocaleString()}</div>
                                    </div>
                                </div>
                                <div className={`text-lg font-bold ${tx.amount > 0 ? 'text-emerald-400' : 'text-slate-300'}`}>
                                    {tx.amount > 0 ? '+' : ''}{tx.amount.toFixed(2)}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
