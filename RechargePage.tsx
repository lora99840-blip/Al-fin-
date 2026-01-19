
import React, { useState } from 'react';
import { User, Recharge } from '../types';
import { APP_CONFIG } from '../constants';
import { db } from '../store';
import { Wallet, Landmark, QrCode, Upload, Info, CheckCircle, Clock } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface Props {
  user: User;
}

const RechargePage: React.FC<Props> = ({ user }) => {
  const [method, setMethod] = useState<'BANRESERVAS' | 'BEP20'>('BANRESERVAS');
  const [amount, setAmount] = useState<string>('');
  const [proof, setProof] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const quickAmounts = [400, 800, 3200, 6100, 11200, 19500];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProof(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    
    // Check hours
    const now = new Date();
    const currentHour = now.getHours();
    if (currentHour < APP_CONFIG.RECHARGE_START_HOUR || currentHour >= APP_CONFIG.RECHARGE_END_HOUR) {
        alert(`Las recargas solo están permitidas de ${APP_CONFIG.RECHARGE_START_HOUR}:00 AM a ${APP_CONFIG.RECHARGE_END_HOUR}:00 PM.`);
        return;
    }

    if (numAmount < APP_CONFIG.MIN_RECHARGE) {
      alert(`La recarga mínima es de $${APP_CONFIG.MIN_RECHARGE}`);
      return;
    }

    if (!proof) {
      alert('Por favor sube el comprobante de pago.');
      return;
    }

    setLoading(true);
    
    const newRecharge: Recharge = {
      id: uuidv4().substring(0, 8),
      userId: user.id,
      amount: numAmount,
      method,
      status: 'PENDING',
      proofImage: proof,
      createdAt: Date.now(),
      accountDetails: method === 'BANRESERVAS' ? 'BANRESERVAS RD - 4258422667 (Davidson)' : 'BEP-20: 0x99180023cf210243c10706ac0c1f3da1352cf1c0'
    };

    const recharges = db.getRecharges();
    db.setRecharges([...recharges, newRecharge]);

    setTimeout(() => {
      setLoading(false);
      setSuccess(true);
    }, 1500);
  };

  if (success) {
    return (
        <div className="flex flex-col items-center justify-center p-12 glass-card rounded-3xl max-w-xl mx-auto text-center space-y-6">
            <div className="w-20 h-20 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center">
                <CheckCircle className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold">¡Solicitud Enviada!</h2>
            <p className="text-slate-400">Tu recarga está siendo verificada por el equipo administrativo. El balance se actualizará pronto.</p>
            <button 
                onClick={() => setSuccess(false)}
                className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-500 transition-all"
            >
                Hacer otra recarga
            </button>
        </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-blue-600 rounded-2xl"><Wallet className="w-6 h-6 text-white" /></div>
        <div>
          <h1 className="text-3xl font-bold">Recargar Fondos</h1>
          <p className="text-slate-400">Selecciona tu método de pago y monto</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-8">
          {/* Method Selection */}
          <section className="space-y-4">
            <h3 className="text-lg font-bold flex items-center gap-2">
                <span className="text-blue-500">01.</span> Método de Pago
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button 
                    onClick={() => setMethod('BANRESERVAS')}
                    className={`p-6 rounded-2xl border-2 transition-all flex items-center gap-4 ${method === 'BANRESERVAS' ? 'border-blue-600 bg-blue-600/10' : 'border-slate-800 bg-slate-800/20 hover:border-slate-700'}`}
                >
                    <Landmark className={`w-8 h-8 ${method === 'BANRESERVAS' ? 'text-blue-400' : 'text-slate-500'}`} />
                    <div className="text-left">
                        <div className="font-bold">Banreservas</div>
                        <div className="text-xs text-slate-500">Banco Dominicano</div>
                    </div>
                </button>
                <button 
                    onClick={() => setMethod('BEP20')}
                    className={`p-6 rounded-2xl border-2 transition-all flex items-center gap-4 ${method === 'BEP20' ? 'border-amber-600 bg-amber-600/10' : 'border-slate-800 bg-slate-800/20 hover:border-slate-700'}`}
                >
                    <QrCode className={`w-8 h-8 ${method === 'BEP20' ? 'text-amber-400' : 'text-slate-500'}`} />
                    <div className="text-left">
                        <div className="font-bold">USDT (BEP-20)</div>
                        <div className="text-xs text-slate-500">Red Binance Smart Chain</div>
                    </div>
                </button>
            </div>
          </section>

          {/* Amount Selection */}
          <section className="space-y-4">
            <h3 className="text-lg font-bold flex items-center gap-2">
                <span className="text-blue-500">02.</span> Monto a Recargar
            </h3>
            <div className="grid grid-cols-3 gap-3 mb-4">
                {quickAmounts.map(q => (
                    <button 
                        key={q}
                        onClick={() => setAmount(q.toString())}
                        className={`p-3 rounded-xl font-bold border ${amount === q.toString() ? 'bg-blue-600 border-blue-500' : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'}`}
                    >
                        ${q}
                    </button>
                ))}
            </div>
            <div className="relative">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 font-bold">$</div>
                <input 
                    type="number" 
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Monto personalizado (Min: 400)"
                    className="w-full bg-slate-800/50 border border-slate-700 p-4 pl-10 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all font-bold text-lg"
                />
            </div>
          </section>

          {/* Proof of Payment */}
          <section className="space-y-4">
            <h3 className="text-lg font-bold flex items-center gap-2">
                <span className="text-blue-500">03.</span> Comprobante
            </h3>
            <div className="glass-card p-6 rounded-2xl bg-slate-900 border-dashed border-2 border-slate-700 hover:border-blue-500 transition-all relative">
                <input 
                    type="file" 
                    accept="image/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="flex flex-col items-center gap-2 text-center">
                    {proof ? (
                        <img src={proof} alt="Proof" className="max-h-48 rounded-lg shadow-xl" />
                    ) : (
                        <>
                            <div className="p-4 bg-slate-800 rounded-full text-slate-400"><Upload className="w-8 h-8" /></div>
                            <p className="font-bold">Toma una captura o sube tu comprobante</p>
                            <p className="text-slate-500 text-sm">PNG, JPG hasta 5MB</p>
                        </>
                    )}
                </div>
            </div>
          </section>

          <button 
            onClick={handleSubmit}
            disabled={loading}
            className="w-full py-5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xl rounded-2xl shadow-xl shadow-blue-600/20 transition-all disabled:opacity-50"
          >
            {loading ? 'Procesando...' : 'Confirmar Recarga'}
          </button>
        </div>

        {/* Info Sidebar */}
        <div className="space-y-6">
            <div className="glass-card p-6 rounded-3xl space-y-4 border-amber-500/20">
                <div className="flex items-center gap-2 text-amber-400 font-bold">
                    <Info className="w-5 h-5" /> Datos de Pago
                </div>
                <div className="space-y-3">
                    {method === 'BANRESERVAS' ? (
                        <div className="p-4 bg-slate-800/50 rounded-xl space-y-2">
                            <div className="text-xs text-slate-500 uppercase font-bold">Banco</div>
                            <div className="font-mono text-sm">Banreservas RD</div>
                            <div className="text-xs text-slate-500 uppercase font-bold pt-2">Cuenta</div>
                            <div className="font-mono text-lg font-bold">4258422667</div>
                            <div className="text-xs text-slate-500 uppercase font-bold pt-2">Beneficiario</div>
                            <div className="font-mono text-sm">Davidson</div>
                        </div>
                    ) : (
                        <div className="p-4 bg-slate-800/50 rounded-xl space-y-2">
                            <div className="text-xs text-slate-500 uppercase font-bold">Red</div>
                            <div className="font-mono text-sm">BSC (BEP-20)</div>
                            <div className="text-xs text-slate-500 uppercase font-bold pt-2">Dirección USDT</div>
                            <div className="font-mono text-xs break-all bg-slate-900 p-2 rounded border border-slate-700">0x99180023cf210243c10706ac0c1f3da1352cf1c0</div>
                        </div>
                    )}
                </div>
            </div>

            <div className="glass-card p-6 rounded-3xl space-y-4 border-blue-500/10">
                <div className="flex items-center gap-2 text-blue-400 font-bold">
                    <Clock className="w-5 h-5" /> Horario
                </div>
                <p className="text-sm text-slate-400">Las recargas son procesadas de Lunes a Domingo:</p>
                <div className="text-lg font-bold text-white">08:00 AM - 05:00 PM</div>
                <p className="text-xs text-slate-500 italic">* Fuera de este horario, el tiempo de aprobación puede ser mayor.</p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default RechargePage;
