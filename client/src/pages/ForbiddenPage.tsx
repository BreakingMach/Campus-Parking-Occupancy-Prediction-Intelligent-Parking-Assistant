import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const ForbiddenPage: React.FC = () => {
  const { user, hasPermission } = useAuth();
  const home = hasPermission('view_ops') ? '/admin' : '/';

  return (
    <div className="max-w-lg mx-auto px-4 py-12 pointer-events-auto">
      <div className="bg-white/95 backdrop-blur-md border border-surface-border rounded-lg shadow-lg p-8 text-center space-y-4">
        <div className="h-12 w-12 mx-auto rounded-md bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="text-lg font-bold text-slateText-primary">Access Restricted for Your Role</h1>
        <p className="text-xs text-slateText-secondary">
          Signed in as <strong className="text-slateText-primary">{user?.role_label || 'User'}</strong>. Contact the campus parking administrator to request elevated permissions.
        </p>
        <Link
          to={home}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-institutional-900 hover:bg-institutional-800 text-white text-xs font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to Dashboard</span>
        </Link>
      </div>
    </div>
  );
};
