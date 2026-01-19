
import React, { useState } from 'react';
import { User, Withdrawal } from '../types';
import { APP_CONFIG } from '../constants';
import { db } from '../store';
import { ArrowUpRight, ShieldCheck, AlertCircle, Clock, CheckCircle } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface Props {
  user: User;
  onUpdateUser: () => void;
}

const WithdrawPage: React.FC<Props> = ({ user, onUpdateUser }) => {
  const [amount, setAmount] = useState('');
  const [destination, setDestination] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);

    // Check hours
    const now = new Date();
    const currentHour = now.getHours();
    if (currentHour < APP_CONFIG.WITHDRAW_START_HOUR || currentHour >= APP_CONFIG.WITHDRAW_END_HOUR) {
        alert(`Los retiros solo están permitidas de ${APP_CONFIG.WITHDRAW_START_HOUR}:00 PM a ${APP_CONFIG.WITHDRAW_END_HOUR}:00 PM.`);
        return;
    }

    // Check if daily limit reached
    const withdrawals = db.getWithdrawals();
    const today = new Date().toDateString();
    const userWithdrawalsToday = withdrawals.filter(w => w.userId === user.id && new Date(w.createdAt).toDateString() === today);
    if (userWithdrawalsToday.length > 0) {
        alert("Solo puedes realizar un retiro por día.");
        return;
    }

    if (numAmount > user.commissionBalance) {
      alert("Solo puedes retirar las ganancias y comisiones generadas, no el capital de inversión.");
      return;
    }

    if (numAmount < 100) {
        alert("El monto mínimo de retiro es de $100");
        return;
    }

    if (!destination) {
        alert("Introduce tu cuenta o billetera de destino.");
        return;
    }

    setLoading(true);
    
    const users = db.getUsers();
    db.setUsers(users.map(u => u.id === user.id ? { ...u, commissionBalance: u.commissionBalance - numAmount } : u));

    const newWithdrawal: Withdrawal = {
      id: uuidv4().substring(0, 8),
      userId: user.id,
      amount: numAmount,
      status: 'PENDING',
      destination,
      createdAt: Date.now()
    };

    db.setWithdrawals([...withdrawals, newWithdrawal]);
    
    const txs = db.getTransactions();
    db.setTransactions([...txs, {
        id: uuidv4(),
        userId: user.id,
        amount: -numAmount,
        type: 'WITHDRAWAL',
        description: `Solicitud de Retiro a: ${destination}`,
        createdAt: Date.now()
    }]);

    setTimeout(() => {
      setLoading(false);
      setSuccess(true);
      onUpdateUser();
    }, 1500);
  };

  if (success) {
    return (
        <div className="flex flex-col items-center justify-center p-12 glass-card rounded-3xl max-w-xl mx-auto text-center space-y-6">
            <div className="w-20 h-20 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center">
                <CheckCircle className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold">Retiro en Proceso</h2>
            <p className="text-slate-400">Tu solicitud ha sido registrada con éxito. Recibirás tus fondos en las próximas 24 horas laborables.</p>
            <button 
                onClick={() => setSuccess(false)}
                className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-500 transition-all"
            >
                Volver
            </button>
        </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-rose-600 rounded-2xl"><ArrowUpRight className="w-6 h-6 text-white" /></div>
        <div>
          <h1 className="text-3xl font-bold">Retirar Ganancias</h1>
          <p className="text-slate-400">Transfiere tus beneficios a tu cuenta</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
            <div className="glass-card p-8 rounded-3xl bg-gradient-to-br from-emerald-600/20 to-emerald-900/20 border-emerald-500/30">
                <div className="text-sm text-emerald-100 uppercase font-bold tracking-wider mb-2">Disponible para Retirar</div>
                <div className="text-4xl font-bold text-white">${user.commissionBalance.toFixed(2)}</div>
                <div className="mt-4 flex items-center gap-2 text-xs text-emerald-400 bg-emerald-400/10 p-2 rounded-lg inline-flex">
                    <ShieldCheck className="w-4 h-4" /> Capital Protegido (No Retirable)
                </div>
            </div>

            <form onSubmit={handleWithdraw} className="space-y-5 glass-card p-6 rounded-3xl">
                <div>
                    <label className="block text-sm font-bold text-slate-300 mb-2">Monto a Retirar</label>
                    <input 
                        type="number" 
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="Mínimo $100"
                        className="w-full bg-slate-800/50 border border-slate-700 p-4 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 transition-all font-bold text-lg"
                        required
                    />
                </div>
                <div>
                    <label className="block text-sm font-bold text-slate-300 mb-2">Detalles de Destino</label>
                    <textarea 
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                        placeholder="Ej: Banreservas 9600XXXX, Nombre Completo, Cédula"
                        className="w-full bg-slate-800/50 border border-slate-700 p-4 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 transition-all text-sm h-32"
                        required
                    />
                </div>
                <button 
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl shadow-lg shadow-rose-600/20 transition-all disabled:opacity-50"
                >
                    {loading ? 'Solicitando...' : 'Enviar Solicitud'}
                </button>
            </form>
        </div>

        <div className="space-y-6">
            <div className="glass-card p-6 rounded-3xl space-y-4 border-amber-500/20">
                <div className="flex items-center gap-2 text-amber-400 font-bold">
                    <AlertCircle className="w-5 h-5" /> Reglas de Retiro
                </div>
                <ul className="space-y-3 text-sm text-slate-400">
                    <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-amber-400 rounded-full mt-1.5"></div>
                        <span>Solo se puede retirar una vez al día.</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-amber-400 rounded-full mt-1.5"></div>
                        <span>Solo se retiran beneficios (ROI y Comisiones). El capital invertido en VIPs no es retirable.</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-amber-400 rounded-full mt-1.5"></div>
                        <span>Monto mínimo de retiro: $100 RD.</span>
                    </li>
                </ul>
            </div>

            <div className="glass-card p-6 rounded-3xl space-y-4 border-blue-500/10">
                <div className="flex items-center gap-2 text-blue-400 font-bold">
                    <Clock className="w-5 h-5" /> Horario de Retiro
                </div>
                <div className="text-xl font-bold">12:00 PM - 06:00 PM</div>
                <p className="text-xs text-slate-500">Solicitudes fuera de este horario serán rechazadas automáticamente.</p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default WithdrawPage;
