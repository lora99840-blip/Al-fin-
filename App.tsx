
import React, { useState, useEffect, useCallback } from 'react';
import { HashRouter, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import { User, UserRole } from './types';
import { db } from './store';
import { 
  Home, 
  Users, 
  Wallet, 
  Users as TeamIcon, 
  User as ProfileIcon, 
  Settings, 
  LayoutDashboard,
  LogOut,
  Bell,
  CheckCircle,
  Clock,
  Menu,
  X,
  Loader2
} from 'lucide-react';

// Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HomePage from './pages/HomePage';
import RechargePage from './pages/RechargePage';
import WithdrawPage from './pages/WithdrawPage';
import TeamPage from './pages/TeamPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboard from './pages/AdminDashboard';

const App: React.FC = () => {
  const [isSyncing, setIsSyncing] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });

  // Sincronización inicial con Supabase
  useEffect(() => {
    const initApp = async () => {
      await db.fullSyncFromCloud();
      
      // Re-verificar el usuario actual después de la sincronización
      const savedUser = localStorage.getItem('currentUser');
      if (savedUser) {
        const userObj = JSON.parse(savedUser);
        const allUsers = db.getUsers();
        const updatedUser = allUsers.find(u => u.id === userObj.id);
        if (updatedUser) {
          setCurrentUser(updatedUser);
          localStorage.setItem('currentUser', JSON.stringify(updatedUser));
        }
      }
      
      setIsSyncing(false);
    };
    initApp();
  }, []);

  const login = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('currentUser', JSON.stringify(user));
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUser');
  };

  const refreshUser = useCallback(() => {
    if (currentUser) {
      const users = db.getUsers();
      const updated = users.find(u => u.id === currentUser.id);
      if (updated) {
        setCurrentUser({ ...updated });
        localStorage.setItem('currentUser', JSON.stringify(updated));
      }
    }
  }, [currentUser]);

  if (isSyncing) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs animate-pulse">Sincronizando con la Nube...</p>
      </div>
    );
  }

  return (
    <HashRouter>
      <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-blue-500/30">
        <Routes>
          <Route path="/login" element={currentUser ? <Navigate to={currentUser.role === UserRole.ADMIN ? "/admin" : "/"} /> : <LoginPage onLogin={login} />} />
          <Route path="/register" element={currentUser ? <Navigate to="/" /> : <RegisterPage onLogin={login} />} />
          
          <Route path="/" element={
            <ProtectedRoute user={currentUser}>
              {currentUser?.role === UserRole.ADMIN ? (
                <Navigate to="/admin" />
              ) : (
                <MainLayout user={currentUser!} onLogout={logout}>
                  <HomePage user={currentUser!} onUpdateUser={refreshUser} />
                </MainLayout>
              )}
            </ProtectedRoute>
          } />
          
          <Route path="/recharge" element={<ProtectedRoute user={currentUser}><MainLayout user={currentUser!} onLogout={logout}><RechargePage user={currentUser!} /></MainLayout></ProtectedRoute>} />
          <Route path="/withdraw" element={<ProtectedRoute user={currentUser}><MainLayout user={currentUser!} onLogout={logout}><WithdrawPage user={currentUser!} onUpdateUser={refreshUser} /></MainLayout></ProtectedRoute>} />
          <Route path="/team" element={<ProtectedRoute user={currentUser}><MainLayout user={currentUser!} onLogout={logout}><TeamPage user={currentUser!} /></MainLayout></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute user={currentUser}><MainLayout user={currentUser!} onLogout={logout}><ProfilePage user={currentUser!} onLogout={logout} /></MainLayout></ProtectedRoute>} />
          
          <Route path="/admin/*" element={<AdminRoute user={currentUser}><AdminDashboard user={currentUser!} onLogout={logout} onRefreshData={refreshUser} /></AdminRoute>} />
          
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </HashRouter>
  );
};

const ProtectedRoute: React.FC<{ user: User | null, children: React.ReactNode }> = ({ user, children }) => {
  if (!user) return <Navigate to="/login" />;
  if (user.isBlocked) return <div className="p-10 text-center">Tu cuenta ha sido bloqueada. Contacta a soporte.</div>;
  return <>{children}</>;
};

const AdminRoute: React.FC<{ user: User | null, children: React.ReactNode }> = ({ user, children }) => {
  if (!user || user.role !== UserRole.ADMIN) return <Navigate to="/" />;
  return <>{children}</>;
};

const MainLayout: React.FC<{ user: User, onLogout: () => void, children: React.ReactNode }> = ({ user, onLogout, children }) => {
  const location = useLocation();

  const menuItems = [
    { path: '/', icon: <Home className="w-5 h-5" />, label: 'Inicio' },
    { path: '/recharge', icon: <Wallet className="w-5 h-5" />, label: 'Recarga' },
    { path: '/withdraw', icon: <Clock className="w-5 h-5" />, label: 'Retiro' },
    { path: '/team', icon: <TeamIcon className="w-5 h-5" />, label: 'Equipo' },
    { path: '/profile', icon: <ProfileIcon className="w-5 h-5" />, label: 'Perfil' },
  ];

  return (
    <div className="flex flex-col min-h-screen pb-20 md:pb-0 md:pl-64">
      <aside className="hidden md:flex flex-col fixed left-0 top-0 h-full w-64 bg-slate-900 border-r border-slate-800 p-6">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="bg-blue-600 p-2 rounded-lg"><LayoutDashboard className="w-6 h-6 text-white" /></div>
          <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">Inversiones RD</h1>
        </div>
        
        <nav className="flex-1 space-y-2">
          {menuItems.map((item) => (
            <Link 
              key={item.path} 
              to={item.path} 
              className={`flex items-center gap-4 p-3 rounded-xl transition-all ${location.pathname === item.path ? 'bg-blue-600/20 text-blue-400 font-semibold' : 'text-slate-400 hover:bg-slate-800'}`}
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </nav>

        <button 
          onClick={onLogout}
          className="flex items-center gap-4 p-3 rounded-xl text-rose-400 hover:bg-rose-400/10 transition-all"
        >
          <LogOut className="w-5 h-5" />
          Cerrar Sesión
        </button>
      </aside>

      <header className="md:hidden sticky top-0 z-40 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 p-4 flex items-center justify-between">
         <h1 className="text-lg font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">Inversiones RD</h1>
         <div className="text-right">
            <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Balance</div>
            <div className="text-sm font-bold text-emerald-400">${(user.balance + user.commissionBalance).toFixed(2)}</div>
         </div>
      </header>

      <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full">
        {children}
      </main>

      <nav className="md:hidden fixed bottom-0 left-0 w-full bg-slate-900/90 backdrop-blur-lg border-t border-slate-800 flex items-center justify-around py-2 px-4 z-50">
        {menuItems.map((item) => (
          <Link 
            key={item.path} 
            to={item.path} 
            className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-all ${location.pathname === item.path ? 'text-blue-400' : 'text-slate-500'}`}
          >
            {item.icon}
            <span className="text-[10px] font-medium">{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
};

export default App;
