import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Languages, Camera, History, MessageSquare, Zap, Users, BookOpen, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<any>(null);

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
    await supabase.auth.signOut();
    toast({
      title: "Logged out successfully",
      description: "You have been logged out of the system.",
    });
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      {/* Navigation Header */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-blue-100 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-green-600 rounded-lg flex items-center justify-center">
                <Camera className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">Smart BIM Translator</h1>
                <p className="text-sm text-gray-600">Bahasa Isyarat Malaysia</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              {!user ? (
                <>
                  <Button variant="outline" onClick={handleLogin} className="hidden sm:inline-flex">
                    Log In
                  </Button>
                  <Button onClick={handleLogin} className="bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700">
                    Get Started
                  </Button>
                </>
              ) : (
                <>
                  <Button onClick={handleTranslate} className="bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700">
                    Start Translating
                  </Button>
                  <Button variant="outline" onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Log Out
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center max-w-4xl mx-auto">
          <Badge className="mb-6 bg-blue-100 text-blue-800 hover:bg-blue-200">
            <Zap className="w-4 h-4 mr-2" />
            AI Powered
          </Badge>
          <h1 className="text-5xl md:text-6xl font-bold text-gray-800 mb-6 leading-tight">
            Breaking Down
            <span className="bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent"> Communication Barriers</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 leading-relaxed">
            Experience real-time Malaysian Sign Language translation powered by advanced AI technology.
            Connect, communicate, and bridge the gap between deaf and hearing communities.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button
              size="lg"
              onClick={handleTranslate}
              className="bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700 text-lg px-8 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <Camera className="w-5 h-5 mr-2" />
              Start Translating Now
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate('/help')}
              className="text-lg px-8 py-6 rounded-xl border-2 hover:bg-gray-50"
            >
              <BookOpen className="w-5 h-5 mr-2" />
              How to Use
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            Powerful Features For Everyone
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Our comprehensive platform offers everything you need for seamless sign language communication
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <Card key={index} className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
              <CardHeader className="text-center pb-4">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-green-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <feature.icon className="w-8 h-8 text-white" />
                </div>
                <CardTitle className="text-xl text-gray-800">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center text-gray-600 leading-relaxed">
                  {feature.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-blue-600 to-green-600 py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
            Ready to Start Translating?
          </h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Join thousands of users who are breaking down communication barriers with Smart BIM Translator
          </p>
          <div className="flex gap-3 justify-center">
            {!user ? (
              <>
                <Button
                  size="lg"
                  onClick={handleLogin}
                  className="bg-white text-blue-600 hover:bg-gray-100 text-lg px-8 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  Log In
                </Button>
                <Button
                  size="lg"
                  onClick={handleTranslate}
                  variant="outline"
                  className="bg-transparent text-white border-white hover:bg-white/10 text-lg px-8 py-6 rounded-xl"
                >
                  Start Translating
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="lg"
                  onClick={handleTranslate}
                  className="bg-white text-blue-600 hover:bg-gray-100 text-lg px-8 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  Go to Translator
                </Button>
                <Button
                  size="lg"
                  onClick={handleLogout}
                  variant="outline"
                  className="bg-transparent text-white border-white hover:bg-white/10 text-lg px-8 py-6 rounded-xl"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Log Out
                </Button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-800 text-white py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center space-x-3 mb-4 md:mb-0">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-green-600 rounded-lg flex items-center justify-center">
                <Camera className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-semibold">Smart BIM Translator</span>
            </div>
            <div className="text-center md:text-right">
              <p className="text-gray-400">
                Empowering communication through technology
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
