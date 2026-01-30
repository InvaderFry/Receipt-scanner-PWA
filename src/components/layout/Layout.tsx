import { Outlet, NavLink } from 'react-router-dom';
import { Camera, History, Settings, Home } from 'lucide-react';
import clsx from 'clsx';

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-surface-50">
      <main className="flex-1 overflow-auto pb-20">
        <Outlet />
      </main>
      
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-surface-200 shadow-lg">
        <div className="flex justify-around items-center h-16 max-w-lg mx-auto px-4">
          <NavItem to="/" icon={Home} label="Home" />
          <NavItem to="/scan" icon={Camera} label="Scan" />
          <NavItem to="/history" icon={History} label="History" />
          <NavItem to="/settings" icon={Settings} label="Settings" />
        </div>
      </nav>
    </div>
  );
}

function NavItem({ to, icon: Icon, label }: { to: string; icon: typeof Home; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        clsx(
          'flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-colors',
          isActive 
            ? 'text-primary-600 bg-primary-50' 
            : 'text-surface-500 hover:text-surface-700 hover:bg-surface-100'
        )
      }
    >
      <Icon className="w-5 h-5" />
      <span className="text-xs font-medium">{label}</span>
    </NavLink>
  );
}
