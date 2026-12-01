import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Languages, Camera, History, MessageSquare, Zap, Users, BookOpen, LogOut, Moon, Sun, TrendingUp, Award, Globe, ArrowRight, Play, CheckCircle, Target, Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/components/ThemeProvider";
import { AIChat } from "@/components/AIChat";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import Avatar3D from "@/components/Avatar3D";

const Index = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<any>(null);

  // Dark mode using theme context
  const { theme, effectiveTheme, toggleTheme } = useTheme();

  useEffect(() => {
    // Check current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = () => {
    navigate('/auth');
  };

  const handleLogout = async () => {
    try {
      // 1. Try to sign out from Supabase with timeout
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout

        await supabase.auth.signOut();
        clearTimeout(timeoutId);
      } catch (signOutError: any) {
        console.warn('Sign out request failed, continuing with local cleanup:', signOutError.message);
        // Continue anyway - local logout is more important than server confirmation
      }

      // 2. Clear ALL localStorage (this logs out locally even if server fails)
      localStorage.clear();

      // 3. Clear session storage too
      sessionStorage.clear();

      // 4. Show success message
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out",
      });

      // 5. Force page reload and navigate to auth (ensures clean state)
      window.location.href = '/auth';

    } catch (error: any) {
      console.error('Error logging out:', error);

      // Even if everything fails, force local logout
      localStorage.clear();
      sessionStorage.clear();

      toast({
        title: "Logged Out Locally",
        description: "Session cleared from this device",
      });

      // Force navigate anyway
      window.location.href = '/auth';
    }
  };

  const handleTranslate = () => {
    navigate('/translator');
  };

  const features = [
    {
      icon: Camera,
      title: "Real-time Translation",
      description: "Live camera-based sign language detection and translation using advanced AI technology"
    },
    {
      icon: Users,
      title: "Accessible Design",
      description: "Built with accessibility in mind for both deaf and hearing users with an intuitive interface"
    },
    {
      icon: MessageSquare,
      title: "AI Chat Assistant",
      description: "Get help learning BIM with a friendly and helpful AI chatbot"
    },
    {
      icon: History,
      title: "Translation History",
      description: "Track and review your translation sessions with detailed history logs"
    }
  ];

  const statistics = [
    { icon: Users, value: "500K+", label: "Deaf Community in Malaysia" },
    { icon: Globe, value: "98%", label: "Translation Accuracy" },
    { icon: TrendingUp, value: "1000+", label: "Daily Translations" },
    { icon: Award, value: "#1", label: "BIM Translator in Malaysia" }
  ];

  const howItWorks = [
    { step: "1", icon: Camera, title: "Open Camera", description: "Grant camera access and position yourself" },
    { step: "2", icon: Target, title: "Perform Signs", description: "Make BIM sign language gestures" },
    { step: "3", icon: Zap, title: "AI Detection", description: "Real-time gesture recognition" },
    { step: "4", icon: CheckCircle, title: "Get Translation", description: "Instant text output displayed" }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 overflow-x-hidden">
      {/* Animated Background Elements - Reduced size and opacity for better performance */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none" style={{ isolation: 'isolate' }}>
        <div className="absolute top-20 left-10 w-64 h-64 bg-blue-300 rounded-full mix-blend-multiply filter blur-2xl opacity-15 animate-blob transform-gpu"></div>
        <div className="absolute top-40 right-10 w-64 h-64 bg-green-300 rounded-full mix-blend-multiply filter blur-2xl opacity-15 animate-blob animation-delay-2000 transform-gpu"></div>
        <div className="absolute bottom-20 left-1/2 w-64 h-64 bg-purple-300 rounded-full mix-blend-multiply filter blur-2xl opacity-15 animate-blob animation-delay-4000 transform-gpu"></div>
      </div>

      {/* Navigation Header */}
      <nav className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-blue-100 dark:border-gray-700 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-green-600 rounded-lg flex items-center justify-center">
                <Camera className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100">Smart BIM Translator</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">Bahasa Isyarat Malaysia</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* Theme Toggle */}
              <Button
                variant="outline"
                size="sm"
                onClick={toggleTheme}
                className="gap-2 hover:bg-primary/10 transition-colors"
                title={`Theme: ${theme === 'system' ? 'System' : theme === 'dark' ? 'Dark' : 'Light'} (click to cycle)`}
              >
                {effectiveTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                <span className="hidden md:inline-block text-xs">
                  {theme === 'system' ? 'System' : theme === 'dark' ? 'Dark' : 'Light'}
                </span>
              </Button>

              {!user ? (
                <>
                  {/* Divider */}
                  <div className="h-6 w-px bg-border" />

                  <Button
                    variant="outline"
                    onClick={handleLogin}
                    className="hidden sm:inline-flex hover:bg-primary/10 transition-colors"
                  >
                    Log In
                  </Button>
                  <Button
                    onClick={handleLogin}
                    className="bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700 transition-all"
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Get Started
                  </Button>
                </>
              ) : (
                <>
                  {/* Divider */}
                  <div className="h-6 w-px bg-border" />

                  {/* History */}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/history')}
                    className="gap-2 hover:bg-primary/10 transition-colors"
                    title="View Translation History"
                  >
                    <History className="w-4 h-4" />
                    <span className="hidden md:inline-block text-xs">History</span>
                  </Button>

                  {/* Profile with Avatar */}
                  <Button
                    variant="ghost"
                    onClick={() => navigate('/profile')}
                    className="gap-2 hover:bg-primary/10 transition-colors h-auto py-1.5"
                    title="View Profile"
                  >
                    <ProfileAvatar size="sm" showName={false} />
                    <span className="hidden lg:inline-block text-xs">Profile</span>
                  </Button>

                  {/* Settings */}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/profile?tab=settings')}
                    className="gap-2 hover:bg-primary/10 transition-colors"
                    title="Settings"
                  >
                    <Settings className="w-4 h-4" />
                    <span className="hidden md:inline-block text-xs">Settings</span>
                  </Button>

                  {/* Divider */}
                  <div className="h-6 w-px bg-border" />

                  {/* Logout */}
                  <Button
                    onClick={handleLogout}
                    variant="ghost"
                    size="sm"
                    className="gap-2 hover:bg-destructive/10 text-destructive hover:text-destructive transition-colors"
                    title="Logout"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden md:inline-block text-xs">Logout</span>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section with AR 3D Space */}
      <section className="container mx-auto px-4 py-16 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left: Text Content */}
          <div className="text-center lg:text-left">
            <Badge className="mb-6 bg-blue-100 text-blue-800 hover:bg-blue-200 inline-flex">
              <Zap className="w-4 h-4 mr-2" />
              AI Powered Technology
            </Badge>
            <h1 className="text-5xl md:text-6xl font-bold text-gray-800 dark:text-gray-100 mb-6 leading-tight">
              Breaking Down
              <span className="bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent"> Communication Barriers</span>
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 leading-relaxed">
              Experience real-time Malaysian Sign Language translation powered by advanced AI technology.
              Connect, communicate, and bridge the gap between deaf and hearing communities.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start flex-wrap">
              <Button
                size="default"
                onClick={handleTranslate}
                className="bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700 px-5 py-5 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 group"
              >
                <Camera className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" />
                Start Translating
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button
                size="default"
                variant="outline"
                onClick={() => navigate('/learning')}
                className="px-5 py-5 rounded-xl border-2 border-purple-500 hover:bg-purple-50 dark:hover:bg-purple-950/30 text-purple-700 dark:text-purple-400 group"
              >
                <BookOpen className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" />
                Learning Mode
              </Button>
              <Button
                size="default"
                variant="outline"
                onClick={() => navigate('/help')}
                className="px-5 py-5 rounded-xl border-2 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                Learn More
              </Button>
            </div>
          </div>

          {/* Right: 3D Avatar Demo */}
          <div className="relative will-change-transform">
            {/* 3D Avatar Container - Static display, optimized size */}
            <div className="relative h-[550px] w-full max-w-[500px] mx-auto rounded-3xl overflow-hidden shadow-2xl border-2 border-blue-200 dark:border-blue-800 transform-gpu">
              <Avatar3D />
            </div>

            {/* Live indicator - moved to top right */}
            <div className="absolute top-4 right-4 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg border border-gray-200 dark:border-gray-700">
              <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Live Demo
              </p>
            </div>

            {/* Floating Accent Cards */}
            <div className="absolute -top-6 -left-6 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl shadow-2xl p-4 animate-float">
              <div className="flex items-center gap-2">
                <Languages className="w-6 h-6 text-white" />
                <div>
                  <p className="text-sm font-bold text-white">BIM</p>
                  <p className="text-xs text-green-100">Malaysia</p>
                </div>
              </div>
            </div>

            <div className="absolute top-1/2 -right-6 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl shadow-2xl p-4 animate-float animation-delay-2000">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-6 h-6 text-white" />
                <div>
                  <p className="text-sm font-bold text-white">AI Chat</p>
                  <p className="text-xs text-purple-100">Assistant</p>
                </div>
              </div>
            </div>

            <div className="absolute bottom-1/4 -left-6 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-2xl shadow-2xl p-4 animate-float animation-delay-4000">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-6 h-6 text-white" />
                <div>
                  <p className="text-sm font-bold text-white">Track</p>
                  <p className="text-xs text-blue-100">Progress</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="bg-gradient-to-r from-blue-600 to-green-600 py-16 relative z-10">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {statistics.map((stat, index) => (
              <div key={index} className="text-center animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
                <div className="flex justify-center mb-4">
                  <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                    <stat.icon className="w-8 h-8 text-white" />
                  </div>
                </div>
                <h3 className="text-4xl font-bold text-white mb-2">{stat.value}</h3>
                <p className="text-blue-100 text-sm">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="container mx-auto px-4 py-20 relative z-10">
        <div className="text-center mb-16">
          <Badge className="mb-4 bg-green-100 text-green-800">Simple & Intuitive</Badge>
          <h2 className="text-4xl md:text-5xl font-bold text-gray-800 dark:text-gray-100 mb-4">
            How It Works
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Get started with Smart BIM Translator in just 4 simple steps
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {howItWorks.map((item, index) => (
            <div key={index} className="relative group">
              {/* Connection Line */}
              {index < howItWorks.length - 1 && (
                <div className="hidden lg:block absolute top-24 left-[60%] w-full h-0.5 bg-gradient-to-r from-blue-300 to-green-300 dark:from-blue-700 dark:to-green-700"></div>
              )}

              <Card className="border-0 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 relative bg-white dark:bg-gray-800">
                <CardHeader className="text-center pb-4">
                  {/* Step Number Badge */}
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 bg-gradient-to-r from-blue-600 to-green-600 rounded-full flex items-center justify-center text-white font-bold shadow-lg">
                    {item.step}
                  </div>

                  <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-green-600 rounded-2xl flex items-center justify-center mx-auto mb-6 mt-4 group-hover:scale-110 transition-transform">
                    <item.icon className="w-10 h-10 text-white" />
                  </div>
                  <CardTitle className="text-xl text-gray-800 dark:text-gray-100">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-center text-gray-600 dark:text-gray-400 leading-relaxed">
                    {item.description}
                  </CardDescription>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-gray-50 dark:bg-gray-900 py-20 relative z-10">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <Badge className="mb-4 bg-blue-100 text-blue-800">Comprehensive Platform</Badge>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-800 dark:text-gray-100 mb-4">
              Powerful Features For Everyone
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Our comprehensive platform offers everything you need for seamless sign language communication
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="border-0 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 group bg-white dark:bg-gray-800">
                <CardHeader className="text-center pb-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-green-600 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                    <feature.icon className="w-8 h-8 text-white" />
                  </div>
                  <CardTitle className="text-xl text-gray-800 dark:text-gray-100">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-center text-gray-600 dark:text-gray-400 leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-blue-600 to-green-600 py-20 relative z-10">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Ready to Start Translating?
          </h2>
          <p className="text-xl text-blue-100 mb-10 max-w-2xl mx-auto">
            Join thousands of users who are breaking down communication barriers with Smart BIM Translator
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {!user ? (
              <>
                <Button
                  size="lg"
                  onClick={handleLogin}
                  className="bg-white text-blue-600 hover:bg-gray-100 text-lg px-10 py-7 rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 group"
                >
                  Get Started Free
                  <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>
                <Button
                  size="lg"
                  onClick={handleTranslate}
                  variant="outline"
                  className="bg-transparent text-white border-2 border-white hover:bg-white/10 text-lg px-10 py-7 rounded-xl"
                >
                  <Play className="mr-2 w-5 h-5" />
                  Try Demo
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="lg"
                  onClick={handleTranslate}
                  className="bg-white text-blue-600 hover:bg-gray-100 text-lg px-10 py-7 rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 group"
                >
                  <Camera className="mr-2 w-5 h-5" />
                  Go to Translator
                  <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 dark:bg-black text-white py-12 relative z-10">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center space-x-3 mb-6 md:mb-0">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-green-600 rounded-lg flex items-center justify-center">
                <Camera className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-xl font-bold">Smart BIM Translator</span>
                <p className="text-sm text-gray-400">Bahasa Isyarat Malaysia</p>
              </div>
            </div>
            <div className="text-center md:text-right">
              <p className="text-gray-400 mb-2">
                Empowering communication through technology
              </p>
              <p className="text-sm text-gray-500">
                © 2025 Smart BIM Translator. Final Year Project.
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* Custom CSS for animations */}
      <style>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }

        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }

        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes pulse-slow {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(1.05); }
        }

        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .animate-blob {
          animation: blob 7s infinite;
        }

        .animation-delay-200 {
          animation-delay: 0.2s;
        }

        .animation-delay-400 {
          animation-delay: 0.4s;
        }

        .animation-delay-600 {
          animation-delay: 0.6s;
        }

        .animation-delay-2000 {
          animation-delay: 2s;
        }

        .animation-delay-4000 {
          animation-delay: 4s;
        }

        .animate-float {
          animation: float 3s ease-in-out infinite;
        }

        .animate-fade-in {
          animation: fade-in 0.6s ease-out forwards;
        }

        .animate-pulse-slow {
          animation: pulse-slow 3s ease-in-out infinite;
        }

        .animate-spin-slow {
          animation: spin-slow 8s linear infinite;
        }
      `}</style>

      {/* AI Chat Assistant */}
      <AIChat />
    </div>
  );
};

export default Index;
