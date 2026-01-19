
import React, { useState, useEffect } from 'react';
import { User, Recharge, Withdrawal, PromoCode, Transaction, UserRole } from '../types';
import { db } from '../store';
import { APP_CONFIG, VIP_DATA } from '../constants';
import { 
  Users as UsersIcon, 
  Wallet, 
  ArrowUpRight, 
  ShieldCheck, 
  Ban, 
  Check, 
  X, 
  Search, 
  Plus, 
  Image as ImageIcon,
  DollarSign,
  Gift,
  Edit3,
  Save,
  LogOut,
  LayoutDashboard,
  Activity,
  UserCheck,
  ClipboardList,
  Menu as MenuIcon
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface Props {
  user: User;
  onLogout: () => void;
  onRefreshData: () => void;
}

const AdminDashboard: React.FC<Props> = ({ user, onLogout, onRefreshData }) => {
  const [activeTab, setActiveTab] = useState<'USERS' | 'RECHARGES' | 'WITHDRAWALS' | 'CODES' | 'OVERVIEW'>('USERS');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editBalance, setEditBalance] = useState('');
  const [editCommBalance, setEditCommBalance] = useState('');
  
  const [recharges, setRecharges] = useState<Recharge[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [codes, setCodes] = useState<PromoCode[]>([]);

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    setRecharges(db.getRecharges().filter(r => r.status === 'PENDING').reverse());
    setWithdrawals(db.getWithdrawals().filter(w => w.status === 'PENDING').reverse());
    setUsersList(db.getUsers().filter(u => u.role !== UserRole.ADMIN));
    setCodes(db.getCodes());
    onRefreshData();
  };

  const approveRecharge = (recharge: Recharge) => {
    const allUsers = db.getUsers();
    const allRecharges = db.getRecharges();
    const allTxs = db.getTransactions();
    const targetUser = allUsers.find(u => u.id === recharge.userId);
    if (!targetUser) return;

    const matchingVIP = VIP_DATA.find(v => v.price === recharge.amount);
    const alreadyHasVip = matchingVIP ? targetUser.vipLevels.includes(matchingVIP.id) : false;
    const isAutoBuy = matchingVIP && !alreadyHasVip;

    db.setRecharges(allRecharges.map(r => r.id === recharge.id ? { ...r, status: 'APPROVED' } : r));

    const updatedUsers = allUsers.map(u => {
        if (u.id === targetUser.id) {
            let newBalance = u.balance + recharge.amount;
            let newVips = u.vipLevels;
            let newCommBalance = u.commissionBalance;
            let hasWelcomeBonus = u.hasWelcomeBonus;

            if (isAutoBuy && matchingVIP) {
                newBalance -= matchingVIP.price;
                newVips = Array.from(new Set([...newVips, matchingVIP.id])).sort((a,b) => a-b);
                const dailyProfit = matchingVIP.price * 0.065;
                newCommBalance += dailyProfit;
                if (matchingVIP.id === 1 && hasWelcomeBonus) {
                    newCommBalance += APP_CONFIG.WELCOME_BONUS;
                    hasWelcomeBonus = false;
                }
            }

            return { 
                ...u, 
                balance: newBalance, 
                commissionBalance: newCommBalance, 
                vipLevels: newVips,
                hasWelcomeBonus: hasWelcomeBonus
            };
        }
        return u;
    });

    const l1 = updatedUsers.find(u => u.id === targetUser.uplineId);
    const l2 = l1 ? updatedUsers.find(u => u.id === l1.uplineId) : null;
    const l3 = l2 ? updatedUsers.find(u => u.id === l2.uplineId) : null;

    const finalUsers = updatedUsers.map(u => {
        if (l1 && u.id === l1.id) return { ...u, commissionBalance: u.commissionBalance + (recharge.amount * APP_CONFIG.COMMISSIONS.L1) };
        if (l2 && u.id === l2.id) return { ...u, commissionBalance: u.commissionBalance + (recharge.amount * APP_CONFIG.COMMISSIONS.L2) };
        if (l3 && u.id === l3.id) return { ...u, commissionBalance: u.commissionBalance + (recharge.amount * APP_CONFIG.COMMISSIONS.L3) };
        return u;
    });
    db.setUsers(finalUsers);

    const newTxs: Transaction[] = [...allTxs, { 
        id: uuidv4(), 
        userId: targetUser.id, 
        amount: recharge.amount, 
        type: 'RECHARGE', 
        description: `Recarga Aprobada (${recharge.method})`, 
        createdAt: Date.now() 
    }];

    if (isAutoBuy && matchingVIP) {
        newTxs.push({
            id: uuidv4(), userId: targetUser.id, amount: -matchingVIP.price, type: 'VIP_PURCHASE', description: `Desbloqueo Automático: ${matchingVIP.name}`, createdAt: Date.now()
        }, {
            id: uuidv4(), userId: targetUser.id, amount: matchingVIP.price * 0.065, type: 'COMMISSION', description: `Ganancia diaria inmediata: ${matchingVIP.name}`, createdAt: Date.now()
        });
        if (matchingVIP.id === 1 && targetUser.hasWelcomeBonus) {
            newTxs.push({
                id: uuidv4(), userId: targetUser.id, amount: APP_CONFIG.WELCOME_BONUS, type: 'BONUS', description: 'Bono Bienvenida Activado', createdAt: Date.now()
            });
        }
    }

    if (l1) newTxs.push({ id: uuidv4(), userId: l1.id, amount: recharge.amount * APP_CONFIG.COMMISSIONS.L1, type: 'COMMISSION', description: `Comisión L1 de ${targetUser.username}`, createdAt: Date.now() });
    if (l2) newTxs.push({ id: uuidv4(), userId: l2.id, amount: recharge.amount * APP_CONFIG.COMMISSIONS.L2, type: 'COMMISSION', description: `Comisión L2 de ${targetUser.username}`, createdAt: Date.now() });
    if (l3) newTxs.push({ id: uuidv4(), userId: l3.id, amount: recharge.amount * APP_CONFIG.COMMISSIONS.L3, type: 'COMMISSION', description: `Comisión L3 de ${targetUser.username}`, createdAt: Date.now() });

    db.setTransactions(newTxs);
    refreshData();
    alert(isAutoBuy ? "Recarga aprobada y VIP desbloqueado automáticamente." : "Recarga aprobada con éxito.");
  };

  const handleUpdateBalance = (userId: string) => {
    const allUsers = db.getUsers();
    db.setUsers(allUsers.map(u => u.id === userId ? { 
        ...u, 
        balance: parseFloat(editBalance) || 0, 
        commissionBalance: parseFloat(editCommBalance) || 0 
    } : u));
    setEditingUserId(null);
    refreshData();
  };

  const rejectRecharge = (id: string) => {
    db.setRecharges(db.getRecharges().map(r => r.id === id ? { ...r, status: 'REJECTED' } : r));
    refreshData();
  };

  const approveWithdrawal = (withdraw: Withdrawal) => {
    db.setWithdrawals(db.getWithdrawals().map(w => w.id === withdraw.id ? { ...w, status: 'APPROVED' } : w));
    refreshData();
    alert("Retiro pagado.");
  };

  const generateCode = (e: React.FormEvent) => {
    e.preventDefault();
    const newCodeInput = (e.currentTarget.elements.namedItem('code') as HTMLInputElement).value;
    const newAmountInput = (e.currentTarget.elements.namedItem('amount') as HTMLInputElement).value;
    const newUsesInput = (e.currentTarget.elements.namedItem('uses') as HTMLInputElement).value;
    
    if (!newCodeInput || !newAmountInput || !newUsesInput) return;
    
    const newPromo: PromoCode = { 
        id: uuidv4(), 
        code: newCodeInput.toUpperCase(), 
        totalAmount: parseFloat(newAmountInput), 
        totalUses: parseInt(newUsesInput), 
        usesRemaining: parseInt(newUsesInput), 
        claimedByIds: [] 
    };
    db.setCodes([...db.getCodes(), newPromo]);
    e.currentTarget.reset();
    refreshData();
  };

  const toggleBlock = (userId: string) => {
    db.setUsers(db.getUsers().map(u => u.id === userId ? { ...u, isBlocked: !u.isBlocked } : u));
    refreshData();
  };

  const giveVIP = (userId: string, level: number) => {
    db.setUsers(db.getUsers().map(u => u.id === userId ? { ...u, vipLevels: Array.from(new Set([...u.vipLevels, level])).sort((a,b) => a-b) } : u));
    refreshData();
  };

  const TabButton = ({ id, label, icon, count }: { id: any, label: string, icon: any, count?: number }) => (
    <button
      onClick={() => { setActiveTab(id); setIsSidebarOpen(false); }}
      className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-sm font-bold transition-all border ${
        activeTab === id 
        ? 'bg-amber-500/15 text-amber-500 border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.1)]' 
        : 'text-slate-500 border-transparent hover:bg-slate-800/40 hover:text-slate-300'
      }`}
    >
      <div className="flex items-center gap-3">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      {count ? (
        <span className="bg-rose-500 text-white text-[10px] px-2 py-0.5 rounded-full font-black">{count}</span>
      ) : null}
    </button>
  );

  return (
    <div className="flex flex-col md:flex-row h-screen bg-[#070708] text-slate-300 font-sans overflow-hidden">
      
      {/* Header Móvil */}
      <header className="md:hidden flex items-center justify-between p-4 bg-[#0d0d10] border-b border-[#1e1e23] z-50">
        <div className="flex items-center gap-2 text-amber-500 font-black text-lg tracking-tight">
          <ShieldCheck className="w-6 h-6" />
          ADMIN RD
        </div>
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="p-2 bg-slate-800 rounded-lg text-slate-300"
        >
          {isSidebarOpen ? <X /> : <MenuIcon />}
        </button>
      </header>

      {/* Sidebar */}
      <aside className={`
        fixed inset-0 z-40 md:relative md:translate-x-0 transition-transform duration-300 transform
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        w-full md:w-72 bg-[#0d0d10] border-r border-[#1e1e23] flex flex-col shrink-0
      `}>
        <div className="hidden md:block p-8 border-b border-[#1e1e23]">
          <div className="flex items-center gap-3 text-amber-500 font-black tracking-tight text-xl mb-1">
            <ShieldCheck className="w-8 h-8" />
            PANEL ADMIN
          </div>
          <div className="text-[10px] text-slate-600 font-bold uppercase tracking-[0.2em]">Control Maestro</div>
        </div>

        <nav className="flex-1 p-5 space-y-1 overflow-y-auto">
          <TabButton id="USERS" label="Usuarios" icon={<UsersIcon className="w-5 h-5" />} />
          <TabButton id="RECHARGES" label="Recargas" icon={<Wallet className="w-5 h-5" />} count={recharges.length} />
          <TabButton id="WITHDRAWALS" label="Retiros" icon={<Activity className="w-5 h-5" />} count={withdrawals.length} />
          <TabButton id="CODES" label="Cupones" icon={<Gift className="w-5 h-5" />} />
          <TabButton id="OVERVIEW" label="Estado" icon={<LayoutDashboard className="w-5 h-5" />} />
        </nav>

        <div className="p-5 border-t border-[#1e1e23] bg-[#09090b]">
          <div className="flex items-center gap-3 mb-5 px-2">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 font-black">A</div>
            <div>
              <div className="text-xs font-bold text-white uppercase tracking-tight">Master Admin</div>
              <div className="text-[10px] text-emerald-500 font-bold flex items-center gap-1">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                SISTEMA ACTIVO
              </div>
            </div>
          </div>
          <button 
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all font-black text-xs uppercase tracking-widest border border-rose-500/10"
          >
            <LogOut className="w-5 h-5" />
            SALIR DEL PANEL
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto bg-[#070708] relative">
        <div className="p-4 md:p-10 max-w-6xl mx-auto">
          <div className="mb-6 md:mb-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <h2 className="text-2xl md:text-4xl font-black text-white tracking-tighter uppercase leading-tight">
                {activeTab === 'USERS' && 'Gestión de Usuarios'}
                {activeTab === 'RECHARGES' && 'Aprobar Fondos'}
                {activeTab === 'WITHDRAWALS' && 'Cola de Retiros'}
                {activeTab === 'CODES' && 'Marketing y Cupones'}
                {activeTab === 'OVERVIEW' && 'Resumen Global'}
            </h2>
            {activeTab === 'USERS' && (
              <div className="relative w-full lg:w-72">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                <input 
                  type="text" 
                  value={search} 
                  onChange={(e) => setSearch(e.target.value)} 
                  placeholder="ID o Nombre..." 
                  className="w-full pl-11 pr-4 py-3.5 bg-[#0d0d10] border border-[#1e1e23] rounded-xl outline-none focus:border-amber-500 text-xs font-bold uppercase" 
                />
              </div>
            )}
          </div>

          {activeTab === 'USERS' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
              {usersList.filter(u => u.username.toLowerCase().includes(search.toLowerCase()) || u.id.includes(search)).map(u => (
                <div key={u.id} className={`bg-[#0d0d10] border ${u.isBlocked ? 'border-rose-900/30' : 'border-[#1e1e23]'} p-5 md:p-8 rounded-[1.5rem] md:rounded-[2rem] shadow-xl group`}>
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 md:w-16 md:h-16 rounded-xl md:rounded-2xl bg-slate-900 border border-[#1e1e23] flex items-center justify-center font-black text-xl md:text-2xl text-slate-500">
                        {u.username.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-black text-white text-base md:text-xl uppercase tracking-tighter">{u.username}</h4>
                        <p className="text-[10px] md:text-xs text-slate-600 font-mono mt-0.5 truncate max-w-[150px]">{u.emailOrPhone}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 ml-auto">
                      <button 
                        onClick={() => { setEditingUserId(u.id); setEditBalance(u.balance.toString()); setEditCommBalance(u.commissionBalance.toString()); }} 
                        className="p-3 bg-blue-600/10 text-blue-400 rounded-xl hover:bg-blue-600 hover:text-white transition-all border border-blue-600/10"
                      >
                        <Edit3 className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => toggleBlock(u.id)} 
                        className={`p-3 rounded-xl transition-all ${u.isBlocked ? 'bg-emerald-600 text-white' : 'bg-rose-900/20 text-rose-500 border border-rose-500/10'}`}
                      >
                        {u.isBlocked ? <UserCheck className="w-5 h-5" /> : <Ban className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  {editingUserId === u.id ? (
                    <div className="bg-black/40 p-5 rounded-2xl border border-blue-500/20 mb-6 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[9px] uppercase font-black text-slate-500 tracking-widest">Capital Inversión</label>
                          <input type="number" value={editBalance} onChange={(e) => setEditBalance(e.target.value)} className="w-full bg-[#070708] p-3 rounded-xl outline-none border border-[#1e1e23] text-white font-bold text-sm" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[9px] uppercase font-black text-slate-500 tracking-widest">Ganancias</label>
                          <input type="number" value={editCommBalance} onChange={(e) => setEditCommBalance(e.target.value)} className="w-full bg-[#070708] p-3 rounded-xl outline-none border border-[#1e1e23] text-white font-bold text-sm" />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => handleUpdateBalance(u.id)} className="flex-1 py-3.5 bg-blue-600 text-white font-black text-[10px] rounded-xl tracking-widest uppercase">Guardar Cambios</button>
                        <button onClick={() => setEditingUserId(null)} className="px-4 bg-slate-800 rounded-xl"><X className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 mb-6">
                      <div className="bg-black/30 p-4 rounded-xl border border-[#1e1e23]">
                        <div className="text-[9px] text-slate-600 font-black uppercase mb-1">Capital</div>
                        <div className="text-lg md:text-xl font-black text-emerald-500">${u.balance.toFixed(0)}</div>
                      </div>
                      <div className="bg-black/30 p-4 rounded-xl border border-[#1e1e23]">
                        <div className="text-[9px] text-slate-600 font-black uppercase mb-1">Ganancias</div>
                        <div className="text-lg md:text-xl font-black text-blue-500">${u.commissionBalance.toFixed(0)}</div>
                      </div>
                    </div>
                  )}
                  
                  <div className="space-y-3">
                    <label className="block text-[9px] uppercase font-black text-slate-600 tracking-widest">Niveles VIP</label>
                    <div className="flex flex-wrap gap-1.5">
                      {[1,2,3,4,5,6,7,8,9,10].map(v => (
                        <button 
                          key={v}
                          onClick={() => giveVIP(u.id, v)}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all border ${u.vipLevels.includes(v) ? 'bg-amber-500 text-black border-amber-500' : 'bg-transparent text-slate-600 border-[#1e1e23] hover:border-slate-500'}`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'RECHARGES' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recharges.map(r => (
                <div key={r.id} className="bg-[#0d0d10] border border-[#1e1e23] rounded-[1.5rem] overflow-hidden shadow-2xl flex flex-col">
                  <div className="h-48 md:h-56 bg-slate-900 relative">
                    {r.proofImage ? (
                      <img src={r.proofImage} alt="Proof" className="w-full h-full object-contain p-4 cursor-zoom-in" onClick={() => window.open(r.proofImage)} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-800"><ImageIcon className="w-16 h-16" /></div>
                    )}
                    <div className="absolute top-4 left-4 bg-black/80 text-amber-500 px-3 py-1 rounded-lg text-[9px] font-black tracking-widest uppercase border border-amber-500/20 backdrop-blur-md">ID: {r.id}</div>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="flex justify-between items-center">
                      <div className="text-2xl md:text-3xl font-black text-emerald-500 tracking-tighter">${r.amount}</div>
                      <div className="text-[10px] font-black text-white uppercase px-2 py-1 bg-slate-800 rounded-lg border border-slate-700">{r.method}</div>
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono break-all bg-black/40 p-3 rounded-xl border border-[#1e1e23]">{r.userId}</div>
                    <div className="flex gap-2">
                      <button onClick={() => approveRecharge(r)} className="flex-1 py-4 bg-emerald-600 text-white text-[10px] font-black rounded-xl tracking-widest uppercase shadow-lg shadow-emerald-600/10">Aprobar</button>
                      <button onClick={() => rejectRecharge(r.id)} className="p-4 bg-rose-600/10 text-rose-500 rounded-xl border border-rose-600/20 hover:bg-rose-600 hover:text-white transition-colors"><X className="w-5 h-5" /></button>
                    </div>
                  </div>
                </div>
              ))}
              {recharges.length === 0 && (
                <div className="col-span-full py-32 text-center bg-[#0d0d10] border border-[#1e1e23] border-dashed rounded-[2rem]">
                  <ClipboardList className="w-12 h-12 text-slate-800 mx-auto mb-4" />
                  <p className="text-slate-600 font-black uppercase tracking-widest text-xs">Sin recargas pendientes</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'WITHDRAWALS' && (
            <div className="space-y-4">
              {withdrawals.map(w => (
                <div key={w.id} className="bg-[#0d0d10] border border-[#1e1e23] p-5 rounded-2xl md:rounded-3xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-1">
                    <div className="text-[9px] text-amber-500 font-mono uppercase tracking-widest">Retiro: {w.id}</div>
                    <div className="text-2xl font-black text-white tracking-tighter">${w.amount}</div>
                    <div className="text-[10px] text-slate-600 font-bold uppercase">{new Date(w.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="flex-1 max-w-md">
                    <div className="bg-black/40 p-3 rounded-xl border border-[#1e1e23] flex items-center justify-between">
                      <code className="text-xs text-slate-400 font-mono truncate mr-2">{w.destination}</code>
                      <button onClick={() => {navigator.clipboard.writeText(w.destination); alert("Copiado");}} className="p-2 bg-blue-600/10 text-blue-400 rounded-lg shrink-0"><Save className="w-4 h-4" /></button>
                    </div>
                  </div>
                  <button onClick={() => approveWithdrawal(w)} className="w-full md:w-auto px-10 py-4 bg-emerald-600 text-white text-[10px] font-black rounded-xl uppercase tracking-widest shadow-lg shadow-emerald-600/10 transition-transform active:scale-95">Marcar Pagado</button>
                </div>
              ))}
              {withdrawals.length === 0 && (
                <div className="py-32 text-center bg-[#0d0d10] border border-[#1e1e23] border-dashed rounded-[2rem]">
                  <p className="text-slate-600 font-black uppercase tracking-widest text-xs">Sin retiros por procesar</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'CODES' && (
            <div className="space-y-8">
              <div className="bg-[#0d0d10] border border-[#1e1e23] p-6 md:p-10 rounded-[2rem] shadow-2xl">
                <h3 className="text-lg md:text-xl font-black text-white uppercase mb-8 flex items-center gap-3">
                  <Plus className="w-6 h-6 text-amber-500" /> Nuevo Cupón Maestro
                </h3>
                <form onSubmit={generateCode} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 items-end">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Código</label>
                    <input name="code" className="w-full bg-[#070708] p-4 rounded-xl outline-none border border-[#1e1e23] focus:border-amber-500 text-amber-500 font-mono font-bold uppercase" placeholder="EJ: INVIERTE-RD" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Monto ($)</label>
                    <input name="amount" type="number" className="w-full bg-[#070708] p-4 rounded-xl outline-none border border-[#1e1e23] text-white font-bold" placeholder="5000" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Usos</label>
                    <input name="uses" type="number" className="w-full bg-[#070708] p-4 rounded-xl outline-none border border-[#1e1e23] text-white font-bold" placeholder="50" />
                  </div>
                  <button type="submit" className="py-4 bg-amber-500 text-black font-black rounded-xl shadow-lg shadow-amber-500/20 text-[10px] tracking-widest uppercase">Generar</button>
                </form>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {codes.map(c => (
                  <div key={c.id} className="bg-[#0d0d10] border border-[#1e1e23] p-6 rounded-2xl shadow-xl space-y-5">
                    <div className="flex justify-between items-start">
                      <div className="bg-black p-3 rounded-xl border border-amber-500/10 font-mono text-xl font-black text-amber-500">{c.code}</div>
                      <div className="text-right">
                        <div className="text-[8px] text-slate-600 font-black uppercase mb-1">Presupuesto</div>
                        <div className="text-white font-black text-lg">${c.totalAmount}</div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-[9px] font-black uppercase">
                        <span className="text-slate-500">Usado</span>
                        <span className="text-emerald-500">{c.totalUses - c.usesRemaining} / {c.totalUses}</span>
                      </div>
                      <div className="h-1.5 bg-black rounded-full overflow-hidden border border-[#1e1e23]">
                        <div className="h-full bg-amber-500" style={{ width: `${((c.totalUses - c.usesRemaining) / c.totalUses) * 100}%` }}></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'OVERVIEW' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8">
              {[
                { label: 'Usuarios en Red', value: usersList.length, icon: <UsersIcon />, color: 'blue' },
                { label: 'Recargas Pend.', value: recharges.length, icon: <Wallet />, color: 'amber' },
                { label: 'Retiros Pend.', value: withdrawals.length, icon: <ArrowUpRight />, color: 'rose' },
              ].map((stat, i) => (
                <div key={i} className="bg-[#0d0d10] border border-[#1e1e23] p-6 md:p-10 rounded-[2rem] flex items-center justify-between shadow-2xl relative overflow-hidden group transition-all hover:border-slate-700">
                  <div className="relative z-10">
                    <p className="text-slate-500 text-[10px] uppercase font-black tracking-widest mb-3">{stat.label}</p>
                    <p className="text-4xl md:text-5xl font-black text-white tracking-tighter">{stat.value}</p>
                  </div>
                  <div className={`p-4 md:p-6 rounded-2xl bg-slate-900 text-${stat.color}-500 transition-transform group-hover:scale-110`}>{stat.icon}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-30"
        />
      )}
    </div>
  );
};

export default AdminDashboard;
