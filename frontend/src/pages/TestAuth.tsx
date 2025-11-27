import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle, XCircle, AlertCircle } from "lucide-react";

const TestAuth = () => {
  const navigate = useNavigate();
  const [results, setResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const addResult = (test: string, status: 'success' | 'error' | 'warning', message: string) => {
    setResults(prev => [...prev, { test, status, message }]);
  };

  const runTests = async () => {
    setResults([]);
    setIsLoading(true);

    try {
      // Test 1: Check environment variables
      addResult(
        "Environment Variables",
        import.meta.env.VITE_SUPABASE_URL ? 'success' : 'error',
        import.meta.env.VITE_SUPABASE_URL
          ? `URL: ${import.meta.env.VITE_SUPABASE_URL}`
          : 'VITE_SUPABASE_URL not found in .env'
      );

      addResult(
        "API Key",
        import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ? 'success' : 'error',
        import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
          ? 'API key is configured'
          : 'VITE_SUPABASE_PUBLISHABLE_KEY not found in .env'
      );

      // Test 2: Check current session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError) {
        addResult("Session Check", 'error', `Error: ${sessionError.message}`);
      } else if (session) {
        addResult("Session Check", 'success', `User logged in: ${session.user.email}`);
      } else {
        addResult("Session Check", 'warning', 'No active session (not logged in)');
      }

      // Test 3: Test database connection - profiles table
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('count')
        .limit(1);

      if (profilesError) {
        addResult(
          "Profiles Table",
          'error',
          `Error: ${profilesError.message}. You may need to create the table (see SUPABASE_SETUP.md)`
        );
      } else {
        addResult("Profiles Table", 'success', 'Table exists and is accessible');
      }

      // Test 4: Test translation_history table
      const { data: translations, error: translationsError } = await supabase
        .from('translation_history')
        .select('count')
        .limit(1);

      if (translationsError) {
        addResult(
          "Translation History Table",
          'error',
          `Error: ${translationsError.message}. You may need to create the table`
        );
      } else {
        addResult("Translation History Table", 'success', 'Table exists and is accessible');
      }

      // Test 5: Test translation_sessions table
      const { data: sessions, error: sessionsError } = await supabase
        .from('translation_sessions')
        .select('count')
        .limit(1);

      if (sessionsError) {
        addResult(
          "Translation Sessions Table",
          'error',
          `Error: ${sessionsError.message}. You may need to create the table`
        );
      } else {
        addResult("Translation Sessions Table", 'success', 'Table exists and is accessible');
      }

      // Test 6: Test user_preferences table
      const { data: preferences, error: preferencesError } = await supabase
        .from('user_preferences')
        .select('count')
        .limit(1);

      if (preferencesError) {
        addResult(
          "User Preferences Table",
          'error',
          `Error: ${preferencesError.message}. You may need to create the table`
        );
      } else {
        addResult("User Preferences Table", 'success', 'Table exists and is accessible');
      }

    } catch (error: any) {
      addResult("Unexpected Error", 'error', error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const getIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-600" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 p-8">
      <div className="max-w-4xl mx-auto">
        <Card className="border-0 shadow-xl">
          <CardHeader>
            <CardTitle className="text-2xl">Supabase Connection Test</CardTitle>
            <p className="text-gray-600 mt-2">
              This page tests your Supabase configuration and database connection
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex gap-4">
                <Button onClick={runTests} disabled={isLoading} className="bg-blue-600">
                  {isLoading ? 'Running Tests...' : 'Run Tests'}
                </Button>
                <Button variant="outline" onClick={() => navigate('/')}>
                  Back to Home
                </Button>
                <Button variant="outline" onClick={() => navigate('/auth')}>
                  Go to Login
                </Button>
              </div>

              {results.length > 0 && (
                <div className="mt-6 space-y-3">
                  <h3 className="font-semibold text-lg">Test Results:</h3>
                  {results.map((result, index) => (
                    <div
                      key={index}
                      className={`flex items-start gap-3 p-4 rounded-lg border ${
                        result.status === 'success'
                          ? 'bg-green-50 border-green-200'
                          : result.status === 'error'
                          ? 'bg-red-50 border-red-200'
                          : 'bg-yellow-50 border-yellow-200'
                      }`}
                    >
                      {getIcon(result.status)}
                      <div className="flex-1">
                        <h4 className="font-medium">{result.test}</h4>
                        <p className="text-sm text-gray-700 mt-1">{result.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-8 p-6 bg-blue-50 rounded-lg border border-blue-200">
                <h3 className="font-semibold text-lg mb-3">Setup Instructions</h3>
                <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                  <li>Go to your Supabase Dashboard: <br/>
                    <a
                      href="https://supabase.com/dashboard/project/mgdsyhmmxrpldoizyhph"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 underline"
                    >
                      https://supabase.com/dashboard/project/mgdsyhmmxrpldoizyhph
                    </a>
                  </li>
                  <li>Enable Email Authentication (disable email confirmation for dev)</li>
                  <li>Create database tables using SQL in SUPABASE_SETUP.md</li>
                  <li>Run these tests again to verify</li>
                  <li>Try registering a new account at <a href="/auth" className="text-blue-600 underline">/auth</a></li>
                </ol>
                <div className="mt-4 text-xs text-gray-600">
                  See <code className="bg-white px-2 py-1 rounded">SUPABASE_SETUP.md</code> for detailed instructions
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TestAuth;
