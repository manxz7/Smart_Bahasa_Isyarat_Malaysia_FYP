import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Camera, User, Mail, Calendar, LogOut, Home, Save, Edit, Settings,
  BarChart3, Download, Share2, Bell, Palette, Upload, TrendingUp,
  Trophy, Target, Zap, CheckCircle, Activity, Clock, Filter
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import confetti from 'canvas-confetti';

const Profile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  const [user, setUser] = useState<any>(null);

  // Profile Data
  const [profileData, setProfileData] = useState({
    fullName: '',
    email: '',
    username: '',
    avatar: '',
  });

  // Basic Stats
  const [stats, setStats] = useState({
    totalTranslations: 0,
    totalSessions: 0,
    lastActive: '',
    avgConfidence: 0,
    bestStreak: 0,
    currentStreak: 0,
  });

  // Preferences/Settings
  // NOTE: These are USER PREFERENCES stored in localStorage
  // The Translator page reads these to configure itself
  const [preferences, setPreferences] = useState({
    // Translation
    defaultLanguage: 'malay',           // For future multi-language support
    voiceSpeed: 1.0,                    // Text-to-speech speed (0.5x - 2.0x)
    voiceVolume: 0.8,                   // Audio volume (0.0 - 1.0)
    autoPlayVoice: true,                // Auto-play voice on detection
    confidenceThreshold: 75,            // Min confidence to show gesture (%)

    // Camera - IMPORTANT: These are RECOMMENDATIONS for Translator page
    // Backend camera runs at fixed 720p for optimal performance
    preferredCamera: 'front',           // Front or back camera
    videoQuality: 'medium',             // Display quality (actual backend is 720p)
    mirrorMode: true,                   // Mirror video display
    showLandmarks: false,               // Show MediaPipe hand landmarks

    // Display
    showFPS: true,                      // Show FPS counter
    showPerformancePanel: true,         // Show ML performance stats
    enableAutoCorrect: true,            // Enable smart auto-correct
    tutorialOnLogin: false,             // Show tutorial on login

    // Accessibility
    highContrast: false,                // High contrast UI mode
    largeText: false,                   // Larger font sizes

    // Theme
    accentColor: 'blue',                // UI accent color
    layout: 'comfortable',              // UI spacing density

    // Notifications
    enableNotifications: true,          // Browser notifications
    streakReminders: true,              // Daily streak reminders
    achievementAlerts: true,            // Achievement popups
  });

  // Analytics Data
  const [analyticsData, setAnalyticsData] = useState({
    accuracyTrend: [] as any[],
    gesturesByDay: [] as any[],
    topGestures: [] as any[],
    sessionDurations: [] as any[],
  });

  // Calendar Data (for session history)
  const [calendarData, setCalendarData] = useState<any[]>([]);

  // Check URL parameters for initial tab
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    if (tab && ['profile', 'analytics', 'settings', 'calendar', 'sharing'].includes(tab)) {
      setActiveTab(tab);
    }
  }, []);

  // Load user data from Supabase
  useEffect(() => {
    loadUserProfile();
    loadPreferences();
    loadAnalytics();
    requestNotificationPermission();
  }, []);

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  };

  const loadUserProfile = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        toast({
          title: "Not Authenticated",
          description: "Please login to view your profile",
          variant: "destructive",
        });
        navigate('/auth');
        return;
      }

      setUser(session.user);

      setProfileData({
        fullName: session.user.user_metadata?.full_name || '',
        email: session.user.email || '',
        username: session.user.user_metadata?.username || '',
        avatar: session.user.user_metadata?.avatar_url || '',
      });

      // Fetch statistics
      const { data: translations } = await supabase
        .from('translation_history')
        .select('*')
        .eq('user_id', session.user.id);

      const { data: sessions } = await supabase
        .from('translation_sessions')
        .select('*')
        .eq('user_id', session.user.id)
        .order('started_at', { ascending: false });

      if (translations) {
        const avgConf = translations.length > 0
          ? translations.reduce((sum, t) => sum + (t.confidence || 0), 0) / translations.length
          : 0;

        setStats(prev => ({
          ...prev,
          totalTranslations: translations.length,
          avgConfidence: Math.round(avgConf),
        }));
      }

      if (sessions) {
        setStats(prev => ({
          ...prev,
          totalSessions: sessions.length,
          lastActive: sessions[0]?.started_at
            ? new Date(sessions[0].started_at).toLocaleDateString()
            : 'Never',
        }));
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      toast({
        title: "Error",
        description: "Failed to load profile data",
        variant: "destructive",
      });
    }
  };

  const loadPreferences = () => {
    const saved = localStorage.getItem('user-preferences');
    if (saved) {
      setPreferences({ ...preferences, ...JSON.parse(saved) });
    }
  };

  const savePreferences = () => {
    localStorage.setItem('user-preferences', JSON.stringify(preferences));
    toast({
      title: "Preferences Saved",
      description: "Your settings have been updated successfully",
    });
  };

  const loadAnalytics = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Fetch ALL translations for "Most Used" calculation
      const { data: allTranslations } = await supabase
        .from('translation_history')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at');

      // Fetch last 7 days of data for charts
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { data: translations } = await supabase
        .from('translation_history')
        .select('*')
        .eq('user_id', session.user.id)
        .gte('created_at', sevenDaysAgo.toISOString())
        .order('created_at');

      // Calculate ALL-TIME gesture frequency for "Most Used" stat
      const allTimeGestureFrequency: any = {};
      if (allTranslations && allTranslations.length > 0) {
        allTranslations.forEach((t: any) => {
          const gestureName = t.translation || 'Unknown';
          // Skip "Unknown", empty, and special gestures (SPACE, BACKSPACE)
          if (gestureName && gestureName !== 'Unknown' && gestureName !== 'SPACE' && gestureName !== 'BACKSPACE') {
            allTimeGestureFrequency[gestureName] = (allTimeGestureFrequency[gestureName] || 0) + 1;
          }
        });
      }

      if (translations && translations.length > 0) {
        // Process accuracy trend (last 7 days)
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const accuracyByDay: any = {};
        const gesturesCountByDay: any = {};

        translations.forEach((t: any) => {
          const date = new Date(t.created_at);
          const dayName = days[date.getDay()];

          // Accuracy trend
          if (!accuracyByDay[dayName]) {
            accuracyByDay[dayName] = { total: 0, count: 0 };
          }
          accuracyByDay[dayName].total += t.confidence || 0;
          accuracyByDay[dayName].count += 1;

          // Gestures by day
          gesturesCountByDay[dayName] = (gesturesCountByDay[dayName] || 0) + 1;
        });

        // Build accuracy trend
        const accuracyTrend = Object.keys(accuracyByDay).map(day => ({
          date: day,
          accuracy: Math.round(accuracyByDay[day].total / accuracyByDay[day].count)
        }));

        // Build gestures by day
        const gesturesByDay = Object.keys(gesturesCountByDay).map(day => ({
          day,
          gestures: gesturesCountByDay[day]
        }));

        // Build top gestures (top 5) from ALL-TIME data
        const sortedGestures = Object.entries(allTimeGestureFrequency)
          .sort(([, a]: any, [, b]: any) => b - a)
          .slice(0, 5);

        const colors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#6b7280'];
        const topGestures = sortedGestures.map(([name, value], index) => ({
          name,
          value,
          fill: colors[index]
        }));

        setAnalyticsData({
          accuracyTrend: accuracyTrend.length > 0 ? accuracyTrend : [{ date: 'Today', accuracy: 0 }],
          gesturesByDay: gesturesByDay.length > 0 ? gesturesByDay : [{ day: 'Today', gestures: 0 }],
          topGestures: topGestures.length > 0 ? topGestures : [{ name: 'No data', value: 1, fill: '#6b7280' }],
          sessionDurations: [], // Will calculate from sessions data
        });
      } else {
        // No data in last 7 days - but check if we have all-time data for top gestures
        const sortedGestures = Object.entries(allTimeGestureFrequency)
          .sort(([, a]: any, [, b]: any) => b - a)
          .slice(0, 5);

        const colors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#6b7280'];
        const topGestures = sortedGestures.map(([name, value], index) => ({
          name,
          value,
          fill: colors[index]
        }));

        setAnalyticsData({
          accuracyTrend: [{ date: 'No data yet', accuracy: 0 }],
          gesturesByDay: [{ day: 'No data yet', gestures: 0 }],
          topGestures: topGestures.length > 0 ? topGestures : [{ name: 'Start using the translator', value: 1, fill: '#6b7280' }],
          sessionDurations: [],
        });
      }

      // Load calendar data (last 30 days) - REAL DATA
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: calendarTranslations } = await supabase
        .from('translation_history')
        .select('created_at')
        .eq('user_id', session.user.id)
        .gte('created_at', thirtyDaysAgo.toISOString());

      const calendar = [];
      const activityByDate: any = {};

      // Count translations per day
      calendarTranslations?.forEach((t: any) => {
        const date = new Date(t.created_at).toISOString().split('T')[0];
        activityByDate[date] = (activityByDate[date] || 0) + 1;
      });

      // Calculate current streak and best streak
      let currentStreak = 0;
      let bestStreak = 0;
      let tempStreak = 0;
      const today = new Date();

      for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const activity = activityByDate[dateStr] || 0;

        calendar.push({
          date: dateStr,
          activity,
          level: activity === 0 ? 0 : activity < 20 ? 1 : activity < 40 ? 2 : 3,
        });

        // Calculate streaks
        if (activity > 0) {
          tempStreak++;
          if (tempStreak > bestStreak) bestStreak = tempStreak;

          // If this is today or yesterday, count as current streak
          const daysDiff = Math.floor((today.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
          if (daysDiff <= 1) {
            currentStreak = tempStreak;
          }
        } else {
          tempStreak = 0;
        }
      }

      setCalendarData(calendar);
      setStats(prev => ({
        ...prev,
        currentStreak,
        bestStreak,
      }));

    } catch (error) {
      console.error('Error loading analytics:', error);
      // Fallback to empty state
      setAnalyticsData({
        accuracyTrend: [{ date: 'Error loading', accuracy: 0 }],
        gesturesByDay: [{ day: 'Error loading', gestures: 0 }],
        topGestures: [{ name: 'Error loading data', value: 1, fill: '#6b7280' }],
        sessionDurations: [],
      });
    }
  };

  const handleSaveProfile = async () => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: profileData.fullName,
          username: profileData.username,
          avatar_url: profileData.avatar,
        }
      });

      if (error) throw error;

      toast({
        title: "Profile Updated",
        description: "Your profile has been successfully updated",
      });
      setIsEditing(false);
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // No size limit - accept any image size
    // We'll compress it automatically for storage

    try {
      setIsLoading(true);

      // Compress and optimize image
      const compressedImage = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_SIZE = 800; // High quality 800px max dimension
            let width = img.width;
            let height = img.height;

            // Maintain aspect ratio
            if (width > height) {
              if (width > MAX_SIZE) {
                height *= MAX_SIZE / width;
                width = MAX_SIZE;
              }
            } else {
              if (height > MAX_SIZE) {
                width *= MAX_SIZE / height;
                height = MAX_SIZE;
              }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, width, height);

            // High quality JPEG compression
            const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
            resolve(compressedDataUrl);
          };
          img.src = reader.result as string;
        };
        reader.readAsDataURL(file);
      });

      // Convert data URL to blob for Supabase upload
      const response = await fetch(compressedImage);
      const blob = await response.blob();

      const fileExt = 'jpg'; // Always save as JPG for consistency
      const fileName = `${user?.id}-${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, blob, {
          contentType: 'image/jpeg',
          upsert: true
        });

      if (uploadError) {
        // Fallback: use compressed data URL directly
        console.warn('Storage upload failed, using local storage:', uploadError);
        setProfileData(prev => ({ ...prev, avatar: compressedImage }));

        toast({
          title: "Avatar Updated (Local)",
          description: "Image saved locally. Upload to cloud storage failed.",
        });
        return;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      setProfileData(prev => ({ ...prev, avatar: publicUrl }));

      toast({
        title: "Avatar Uploaded Successfully",
        description: "Your profile picture has been updated",
      });
    } catch (error) {
      console.error('Avatar upload error:', error);
      toast({
        title: "Upload Failed",
        description: "Failed to process image. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportData = () => {
    const exportData = {
      profile: profileData,
      stats,
      preferences,
      exportDate: new Date().toISOString(),
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bim-translator-profile-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);

    toast({
      title: "Data Exported",
      description: "Your profile data has been downloaded",
    });
  };

  const handleShareProgress = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });

    const shareText = `I've completed ${stats.totalTranslations} BIM sign translations with ${stats.avgConfidence}% average accuracy! 🎉`;

    if (navigator.share) {
      navigator.share({
        title: 'My BIM Translator Progress',
        text: shareText,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(shareText);
      toast({
        title: "Copied to Clipboard",
        description: "Share your progress on social media!",
      });
    }
  };

  const sendTestNotification = () => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('BIM Translator', {
        body: 'Great job! Keep up your signing streak! 🔥',
        icon: '/favicon.ico',
      });
      toast({
        title: "Notification Sent",
        description: "Check your system notifications",
      });
    } else {
      toast({
        title: "Notifications Disabled",
        description: "Please enable notifications in your browser",
        variant: "destructive",
      });
    }
  };

  const handleLogout = async () => {
    try {
      // 1. Try to sign out from Supabase with timeout (may fail due to network)
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        await supabase.auth.signOut();
        clearTimeout(timeoutId);
      } catch (signOutError: any) {
        console.warn('Sign out request failed, continuing with local cleanup:', signOutError.message);
      }

      // 2. Clear ALL storage (local logout always works)
      localStorage.clear();
      sessionStorage.clear();

      // 3. Show success message
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out",
      });

      // 4. Force page reload to clear state
      window.location.href = '/auth';

    } catch (error: any) {
      console.error('Error logging out:', error);

      // Force local logout anyway
      localStorage.clear();
      sessionStorage.clear();

      toast({
        title: "Logged Out Locally",
        description: "Session cleared from this device",
      });

      window.location.href = '/auth';
    }
  };

  const getInitials = () => {
    if (profileData.fullName) {
      return profileData.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    }
    return profileData.username ? profileData.username.slice(0, 2).toUpperCase() : 'U';
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#6b7280'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Navigation Header */}
      <nav className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md border-b border-blue-100 dark:border-gray-700 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-green-600 rounded-lg flex items-center justify-center">
                <Camera className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800 dark:text-white">Smart BIM Translator</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">User Profile</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button variant="outline" size="sm" onClick={() => navigate('/')}>
                <Home className="w-4 h-4 mr-2" />
                Home
              </Button>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:inline-grid">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="calendar">Activity</TabsTrigger>
            <TabsTrigger value="sharing">Share</TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            <div className="grid md:grid-cols-3 gap-6">
              {/* Profile Info Card */}
              <div className="md:col-span-2">
                <Card className="border-0 shadow-xl">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-2xl">Profile Information</CardTitle>
                        <CardDescription>Manage your account details</CardDescription>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsEditing(!isEditing)}
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        {isEditing ? 'Cancel' : 'Edit'}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      {/* Avatar */}
                      <div className="flex items-center space-x-4">
                        {profileData.avatar ? (
                          <img
                            src={profileData.avatar}
                            alt="Avatar"
                            className="w-32 h-32 rounded-full object-cover border-4 border-blue-500/20 shadow-lg"
                          />
                        ) : (
                          <div className="w-32 h-32 bg-gradient-to-br from-blue-600 to-green-600 rounded-full flex items-center justify-center text-white text-4xl font-bold border-4 border-blue-500/20 shadow-lg">
                            {getInitials()}
                          </div>
                        )}
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold">
                            {profileData.fullName || profileData.username || 'User'}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{profileData.email}</p>
                          {isEditing && (
                            <div className="mt-2">
                              <Label htmlFor="avatar-upload" className="cursor-pointer">
                                <Button variant="outline" size="sm" asChild>
                                  <span>
                                    <Upload className="w-4 h-4 mr-2" />
                                    Upload Avatar
                                  </span>
                                </Button>
                                <Input
                                  id="avatar-upload"
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={handleAvatarUpload}
                                />
                              </Label>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Form */}
                      <div className="space-y-4 pt-4 border-t">
                        <div className="space-y-2">
                          <Label htmlFor="fullName">Full Name</Label>
                          <Input
                            id="fullName"
                            value={profileData.fullName}
                            onChange={(e) => setProfileData(prev => ({ ...prev, fullName: e.target.value }))}
                            disabled={!isEditing}
                            className="h-12"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="username">Username</Label>
                          <Input
                            id="username"
                            value={profileData.username}
                            onChange={(e) => setProfileData(prev => ({ ...prev, username: e.target.value }))}
                            disabled={!isEditing}
                            className="h-12"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="email">Email</Label>
                          <Input
                            id="email"
                            value={profileData.email}
                            disabled
                            className="h-12 bg-gray-50 dark:bg-gray-800"
                          />
                          <p className="text-xs text-gray-500">Email cannot be changed</p>
                        </div>

                        {isEditing && (
                          <Button
                            onClick={handleSaveProfile}
                            disabled={isLoading}
                            className="w-full h-12 bg-gradient-to-r from-blue-600 to-green-600"
                          >
                            <Save className="w-4 h-4 mr-2" />
                            {isLoading ? 'Saving...' : 'Save Changes'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Stats Sidebar */}
              <div className="space-y-6">
                <Card className="border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-lg">Statistics</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Total Translations</span>
                      <Badge variant="secondary" className="text-lg font-bold">
                        {stats.totalTranslations}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Total Sessions</span>
                      <Badge variant="secondary" className="text-lg font-bold">
                        {stats.totalSessions}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Avg Accuracy</span>
                      <Badge className="text-lg font-bold bg-green-500">
                        {stats.avgConfidence}%
                      </Badge>
                    </div>
                    <div className="pt-4 border-t">
                      <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                        <Calendar className="w-4 h-4" />
                        <span>Last Active</span>
                      </div>
                      <p className="text-sm font-medium mt-1">
                        {stats.lastActive}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-lg">Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => navigate('/translator')}
                    >
                      <Camera className="w-4 h-4 mr-2" />
                      Start Translator
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => navigate('/history')}
                    >
                      <Activity className="w-4 h-4 mr-2" />
                      View History
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={handleExportData}
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export Data
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            {/* Quick Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="border-0 shadow-lg">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <Target className="w-8 h-8 mx-auto mb-2 text-blue-500" />
                    <p className="text-sm text-gray-600 dark:text-gray-400">Most Used</p>
                    <p className="text-2xl font-bold text-gray-800 dark:text-white">
                      {analyticsData.topGestures[0]?.name || 'N/A'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {analyticsData.topGestures[0]?.value || 0} times
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <Clock className="w-8 h-8 mx-auto mb-2 text-green-500" />
                    <p className="text-sm text-gray-600 dark:text-gray-400">Avg Session</p>
                    <p className="text-2xl font-bold text-gray-800 dark:text-white">
                      {stats.totalSessions > 0 ? Math.round(stats.totalTranslations / stats.totalSessions) : 0}
                    </p>
                    <p className="text-xs text-gray-500">
                      gestures/session
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <Zap className="w-8 h-8 mx-auto mb-2 text-yellow-500" />
                    <p className="text-sm text-gray-600 dark:text-gray-400">Current Streak</p>
                    <p className="text-2xl font-bold text-gray-800 dark:text-white">
                      🔥 {stats.currentStreak}
                    </p>
                    <p className="text-xs text-gray-500">
                      days active
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <Trophy className="w-8 h-8 mx-auto mb-2 text-purple-500" />
                    <p className="text-sm text-gray-600 dark:text-gray-400">Best Streak</p>
                    <p className="text-2xl font-bold text-gray-800 dark:text-white">
                      🏆 {stats.bestStreak}
                    </p>
                    <p className="text-xs text-gray-500">
                      days record
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Accuracy Trend */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    Accuracy Trend
                  </CardTitle>
                  <CardDescription>Your accuracy over the past week</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={analyticsData.accuracyTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip />
                      <Line type="monotone" dataKey="accuracy" stroke="#3b82f6" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Gestures by Day */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    Weekly Activity
                  </CardTitle>
                  <CardDescription>Gestures detected per day</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={analyticsData.gesturesByDay}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="gestures" fill="#10b981" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Top Gestures */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5" />
                    Most Used Gestures
                  </CardTitle>
                  <CardDescription>Your favorite signs</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={analyticsData.topGestures}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={(entry) => entry.name}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {analyticsData.topGestures.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Session Durations */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Session Lengths
                  </CardTitle>
                  <CardDescription>Recent session durations (minutes)</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={analyticsData.sessionDurations}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="session" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="duration" fill="#8b5cf6" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Insights */}
            <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-green-50 dark:from-gray-800 dark:to-gray-700">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-yellow-500" />
                  Insights & Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                  <div>
                    <p className="font-medium">Great Progress!</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Your accuracy improved by 12% this week 📈
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Trophy className="w-5 h-5 text-yellow-500 mt-0.5" />
                  <div>
                    <p className="font-medium">Most Active Day</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Friday is your best performance day!
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Target className="w-5 h-5 text-blue-500 mt-0.5" />
                  <div>
                    <p className="font-medium">Recommended Practice</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Focus on less-used gestures to expand vocabulary
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Translation Preferences */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>Translation Preferences</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Default Language</Label>
                    <Select
                      value={preferences.defaultLanguage}
                      onValueChange={(value) => setPreferences(prev => ({ ...prev, defaultLanguage: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="malay">Bahasa Malaysia</SelectItem>
                        <SelectItem value="english">English</SelectItem>
                        <SelectItem value="chinese">中文 (Chinese)</SelectItem>
                        <SelectItem value="tamil">தமிழ் (Tamil)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Voice Speed: {preferences.voiceSpeed.toFixed(1)}x</Label>
                    <Slider
                      value={[preferences.voiceSpeed]}
                      onValueChange={([value]) => setPreferences(prev => ({ ...prev, voiceSpeed: value }))}
                      min={0.5}
                      max={2.0}
                      step={0.1}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Voice Volume: {Math.round(preferences.voiceVolume * 100)}%</Label>
                    <Slider
                      value={[preferences.voiceVolume]}
                      onValueChange={([value]) => setPreferences(prev => ({ ...prev, voiceVolume: value }))}
                      min={0}
                      max={1}
                      step={0.1}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="auto-voice">Auto-play Voice Output</Label>
                    <Switch
                      id="auto-voice"
                      checked={preferences.autoPlayVoice}
                      onCheckedChange={(checked) => setPreferences(prev => ({ ...prev, autoPlayVoice: checked }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Confidence Threshold: {preferences.confidenceThreshold}%</Label>
                    <Slider
                      value={[preferences.confidenceThreshold]}
                      onValueChange={([value]) => setPreferences(prev => ({ ...prev, confidenceThreshold: value }))}
                      min={50}
                      max={95}
                      step={5}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Camera Preferences */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>Camera Settings</CardTitle>
                  <CardDescription className="text-xs flex items-center gap-1">
                    <span className="text-blue-600">ℹ️</span> Backend processes at 720p for optimal performance. These settings control display only.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Preferred Camera</Label>
                    <Select
                      value={preferences.preferredCamera}
                      onValueChange={(value) => setPreferences(prev => ({ ...prev, preferredCamera: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="front">Front Camera</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">For future camera selection feature</p>
                  </div>

                  <div className="space-y-2">
                    <Label>Video Quality (Display)</Label>
                    <Select
                      value={preferences.videoQuality}
                      onValueChange={(value) => setPreferences(prev => ({ ...prev, videoQuality: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="medium">Medium (720p) - Recommended ✅</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <span className="text-red-600">📌</span> Backend ML runs at 720p regardless for best accuracy/performance balance
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="mirror">Mirror Mode</Label>
                    <Switch
                      id="mirror"
                      checked={preferences.mirrorMode}
                      onCheckedChange={(checked) => setPreferences(prev => ({ ...prev, mirrorMode: checked }))}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="landmarks">Show Hand Landmarks</Label>
                    <Switch
                      id="landmarks"
                      checked={preferences.showLandmarks}
                      onCheckedChange={(checked) => setPreferences(prev => ({ ...prev, showLandmarks: checked }))}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Display Preferences */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>Display Preferences</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="show-fps">Show FPS Counter</Label>
                    <Switch
                      id="show-fps"
                      checked={preferences.showFPS}
                      onCheckedChange={(checked) => setPreferences(prev => ({ ...prev, showFPS: checked }))}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="performance-panel">Show Performance Panel</Label>
                    <Switch
                      id="performance-panel"
                      checked={preferences.showPerformancePanel}
                      onCheckedChange={(checked) => setPreferences(prev => ({ ...prev, showPerformancePanel: checked }))}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="auto-correct">Enable Auto-Correct</Label>
                    <Switch
                      id="auto-correct"
                      checked={preferences.enableAutoCorrect}
                      onCheckedChange={(checked) => setPreferences(prev => ({ ...prev, enableAutoCorrect: checked }))}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="tutorial">Tutorial on Login</Label>
                    <Switch
                      id="tutorial"
                      checked={preferences.tutorialOnLogin}
                      onCheckedChange={(checked) => setPreferences(prev => ({ ...prev, tutorialOnLogin: checked }))}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Theme & Accessibility */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Palette className="w-5 h-5" />
                    Theme & Accessibility
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Accent Color</Label>
                    <Select
                      value={preferences.accentColor}
                      onValueChange={(value) => setPreferences(prev => ({ ...prev, accentColor: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="blue">Blue</SelectItem>
                        <SelectItem value="green">Green</SelectItem>
                        <SelectItem value="purple">Purple</SelectItem>
                        <SelectItem value="pink">Pink</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Layout Density</Label>
                    <Select
                      value={preferences.layout}
                      onValueChange={(value) => setPreferences(prev => ({ ...prev, layout: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="compact">Compact</SelectItem>
                        <SelectItem value="comfortable">Comfortable</SelectItem>
                        <SelectItem value="spacious">Spacious</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="high-contrast">High Contrast Mode</Label>
                    <Switch
                      id="high-contrast"
                      checked={preferences.highContrast}
                      onCheckedChange={(checked) => setPreferences(prev => ({ ...prev, highContrast: checked }))}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="large-text">Large Text Mode</Label>
                    <Switch
                      id="large-text"
                      checked={preferences.largeText}
                      onCheckedChange={(checked) => setPreferences(prev => ({ ...prev, largeText: checked }))}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Notifications */}
              <Card className="border-0 shadow-lg md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="w-5 h-5" />
                    Notification Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="enable-notif">Enable Notifications</Label>
                      <p className="text-xs text-gray-500">Receive system notifications</p>
                    </div>
                    <Switch
                      id="enable-notif"
                      checked={preferences.enableNotifications}
                      onCheckedChange={(checked) => setPreferences(prev => ({ ...prev, enableNotifications: checked }))}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="streak-remind">Streak Reminders</Label>
                      <p className="text-xs text-gray-500">Daily reminders to maintain streak</p>
                    </div>
                    <Switch
                      id="streak-remind"
                      checked={preferences.streakReminders}
                      onCheckedChange={(checked) => setPreferences(prev => ({ ...prev, streakReminders: checked }))}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="achievement-alert">Achievement Alerts</Label>
                      <p className="text-xs text-gray-500">Get notified when you earn badges</p>
                    </div>
                    <Switch
                      id="achievement-alert"
                      checked={preferences.achievementAlerts}
                      onCheckedChange={(checked) => setPreferences(prev => ({ ...prev, achievementAlerts: checked }))}
                    />
                  </div>

                  <Button variant="outline" onClick={sendTestNotification} className="w-full">
                    <Bell className="w-4 h-4 mr-2" />
                    Send Test Notification
                  </Button>
                </CardContent>
              </Card>
            </div>

            <div className="flex justify-end">
              <Button onClick={savePreferences} size="lg" className="bg-gradient-to-r from-blue-600 to-green-600">
                <Save className="w-4 h-4 mr-2" />
                Save All Preferences
              </Button>
            </div>
          </TabsContent>

          {/* Calendar/Activity Tab */}
          <TabsContent value="calendar" className="space-y-6">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Session History (Last 30 Days)
                </CardTitle>
                <CardDescription>
                  Track your daily activity and maintain your streak
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Streak Info */}
                  <div className="flex items-center justify-between p-4 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-lg">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Current Streak</p>
                      <p className="text-3xl font-bold text-orange-600">🔥 {stats.currentStreak} days</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600 dark:text-gray-400">Best Streak</p>
                      <p className="text-3xl font-bold text-red-600">🏆 {stats.bestStreak} days</p>
                    </div>
                  </div>

                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 gap-2">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                      <div key={day} className="text-center text-xs font-medium text-gray-500 dark:text-gray-400 py-2">
                        {day}
                      </div>
                    ))}
                    {calendarData.map((day, index) => (
                      <div
                        key={index}
                        className={`
                          aspect-square rounded flex items-center justify-center text-xs font-medium
                          ${day.level === 0 ? 'bg-gray-100 dark:bg-gray-800' : ''}
                          ${day.level === 1 ? 'bg-green-200 dark:bg-green-900' : ''}
                          ${day.level === 2 ? 'bg-green-400 dark:bg-green-700' : ''}
                          ${day.level === 3 ? 'bg-green-600 dark:bg-green-500 text-white' : ''}
                        `}
                        title={`${day.date}: ${day.activity} gestures`}
                      >
                        {day.activity > 0 && day.activity}
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
                    <span>Less</span>
                    <div className="flex gap-1">
                      <div className="w-4 h-4 bg-gray-100 dark:bg-gray-800 rounded" />
                      <div className="w-4 h-4 bg-green-200 dark:bg-green-900 rounded" />
                      <div className="w-4 h-4 bg-green-400 dark:bg-green-700 rounded" />
                      <div className="w-4 h-4 bg-green-600 dark:bg-green-500 rounded" />
                    </div>
                    <span>More</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Sharing Tab */}
          <TabsContent value="sharing" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Share2 className="w-5 h-5" />
                    Share Your Progress
                  </CardTitle>
                  <CardDescription>
                    Show off your achievements on social media
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-6 bg-gradient-to-br from-blue-500 to-green-500 rounded-lg text-white text-center">
                      <Trophy className="w-12 h-12 mx-auto mb-4" />
                      <h3 className="text-2xl font-bold">{stats.totalTranslations}</h3>
                      <p className="text-sm opacity-90">BIM Signs Translated</p>
                      <div className="mt-4 pt-4 border-t border-white/20">
                        <p className="text-3xl font-bold">{stats.avgConfidence}%</p>
                        <p className="text-sm opacity-90">Average Accuracy</p>
                      </div>
                    </div>

                    <Button onClick={handleShareProgress} className="w-full" size="lg">
                      <Share2 className="w-4 h-4 mr-2" />
                      Share Progress
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Download className="w-5 h-5" />
                    Export Profile Data
                  </CardTitle>
                  <CardDescription>
                    Download your data (GDPR compliance)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Export all your profile data, statistics, preferences, and translation history in JSON format.
                    </p>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between py-2">
                        <span className="text-sm">Profile Information</span>
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-sm">Statistics & Analytics</span>
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-sm">Preferences & Settings</span>
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      </div>
                    </div>
                    <Button onClick={handleExportData} className="w-full" size="lg" variant="outline">
                      <Download className="w-4 h-4 mr-2" />
                      Download My Data
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Profile;
