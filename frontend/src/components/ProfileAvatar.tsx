import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface ProfileAvatarProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showName?: boolean;
  className?: string;
}

export const ProfileAvatar = ({ size = 'md', showName = false, className = '' }: ProfileAvatarProps) => {
  const [avatar, setAvatar] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [username, setUsername] = useState<string>('');

  useEffect(() => {
    loadUserData();

    // Listen for auth changes - but only update on SIGNED_IN
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      // Only reload data when user signs in or updates profile
      // Don't interfere with logout process
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        loadUserData();
      } else if (event === 'SIGNED_OUT') {
        // Clear avatar data immediately on sign out
        setAvatar('');
        setFullName('');
        setUsername('');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadUserData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setAvatar('');
        setFullName('');
        setUsername('');
        return;
      }

      setAvatar(session.user.user_metadata?.avatar_url || '');
      setFullName(session.user.user_metadata?.full_name || '');
      setUsername(session.user.user_metadata?.username || session.user.email?.split('@')[0] || '');
    } catch (error) {
      console.error('Error loading user data in ProfileAvatar:', error);
      // Clear data on error
      setAvatar('');
      setFullName('');
      setUsername('');
    }
  };

  const getInitials = () => {
    if (fullName) {
      return fullName
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    return username.slice(0, 2).toUpperCase();
  };

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-xl'
  };

  const displayName = fullName || username || 'User';

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {avatar ? (
        <img
          src={avatar}
          alt={displayName}
          className={`${sizeClasses[size]} rounded-full object-cover ring-2 ring-blue-500/20`}
        />
      ) : (
        <div className={`${sizeClasses[size]} rounded-full bg-gradient-to-br from-blue-600 to-green-600 flex items-center justify-center text-white font-semibold ring-2 ring-blue-500/20`}>
          {getInitials()}
        </div>
      )}
      {showName && (
        <div className="flex flex-col">
          <span className="text-sm font-medium text-gray-900 dark:text-white">{displayName}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">View Profile</span>
        </div>
      )}
    </div>
  );
};
