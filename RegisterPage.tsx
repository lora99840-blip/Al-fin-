
import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { User, UserRole } from '../types';
import { db } from '../store';
import { Lock, Mail, User as UserIcon, ChevronRight, ShieldCheck, UserPlus } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface Props {
  onLogin: (user: User) => void;
}

const RegisterPage: React.FC<Props> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [error, setError] = useState('');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const ref = searchParams.get('ref');
    if (ref) {
      setReferralCode(ref);
    }
  }, [searchParams]);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    const users = db.getUsers();
    if (users.some(u => u.emailOrPhone === emailOrPhone || u.username === username)) {
      setError('El usuario o correo/teléfono ya existe.');
      return;
    }

    // Buscar upline por el código de referido ingresado
    const upline = users.find(u => u.id === referralCode);
    if (referralCode && !upline) {
      setError('El código de referido no es válido.');
      return;
    }

    const newUser: User = {
      id: uuidv4().substring(0, 8),
      username,
      emailOrPhone,
      password,
      role: UserRole.USER,
      balance: 0,
      commissionBalance: 0,
      vipLevels: [],
      uplineId: upline?.id,
      isBlocked: false,
      hasWelcomeBonus: true,
      registeredAt: Date.now()
    };

    const newUsers = [...users, newUser];
    db.setUsers(newUsers);

    // Transacción inicial para el Bono de Bienvenida
    const txs = db.getTransactions();
    db.setTransactions([...txs, {
        id: uuidv4(),
        userId: newUser.id,
        amount: 100,
        type: 'BONUS',
        description: 'Bono de bienvenida (Se activa al comprar VIP 1)',
        createdAt: Date.now()
    }]);

    onLogin(newUser);
    navigate('/');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-emerald-900/20 via-slate-950 to-slate-950">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center p-3 bg-emerald-600 rounded-2xl mb-4 shadow-xl shadow-emerald-500/20">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold mb-2 text-white">Únete hoy</h1>
          <p className="text-slate-400">Crea tu cuenta y recibe un bono de $100</p>
        </div>

        <div className="glass-card p-8 rounded-3xl shadow-2xl border border-white/5 bg-slate-900/40 backdrop-blur-xl">
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Nombre de Usuario</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                  <UserIcon className="w-5 h-5" />
                </div>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3 bg-slate-800/40 border border-slate-700/50 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-white placeholder:text-slate-600"
                  placeholder="Tu alias o apodo"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Correo o Teléfono</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                  <Mail className="w-5 h-5" />
                </div>
                <input 
                  type="text" 
                  value={emailOrPhone}
                  onChange={(e) => setEmailOrPhone(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3 bg-slate-800/40 border border-slate-700/50 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-white placeholder:text-slate-600"
                  placeholder="ejemplo@correo.com o 809..."
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Contraseña</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-4 py-3 bg-slate-800/40 border border-slate-700/50 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-white placeholder:text-slate-600 text-sm"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Confirmar</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input 
                    type="password" 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="block w-full pl-10 pr-4 py-3 bg-slate-800/40 border border-slate-700/50 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-white placeholder:text-slate-600 text-sm"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Código de Invitación (Opcional)</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-emerald-500">
                  <UserPlus className="w-5 h-5" />
                </div>
                <input 
                  type="text" 
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-emerald-400 placeholder:text-slate-700 font-mono font-bold"
                  placeholder="ID del Referente"
                />
              </div>
            </div>

            {error && <p className="text-rose-400 text-xs font-bold bg-rose-400/10 p-3 rounded-lg text-center border border-rose-400/20">{error}</p>}

            <button 
              type="submit" 
              className="w-full py-4 px-6 bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase tracking-widest text-xs rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 group mt-4"
            >
              Completar Registro
              <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-800/50 text-center">
            <p className="text-slate-500 text-sm font-medium">¿Ya tienes una cuenta?</p>
            <Link to="/login" className="inline-block mt-2 text-emerald-400 font-bold hover:text-emerald-300 transition-colors uppercase tracking-widest text-xs">
              Inicia Sesión Aquí
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
