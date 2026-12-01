
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Camera, Eye, EyeOff, Shield, CheckCircle, XCircle, Mail } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  validatePasswordStrength,
  getPasswordRequirements,
  getPasswordStrengthColor,
  getPasswordStrengthTextColor
} from "@/utils/passwordValidation";
import { sanitizeUsername, sanitizeText, validateEmail } from "@/utils/inputSanitization";

const Auth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  // Force light mode on auth page for beautiful gradient display
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    return () => {
      // Restore theme on unmount based on localStorage
      const theme = localStorage.getItem('theme');
      if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
      }
    };
  }, []);

  // Get the page user was trying to access before being redirected to login
  const from = (location.state as any)?.from?.pathname || '/translator';
  const [showPassword, setShowPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutTime, setLockoutTime] = useState<number | null>(null);
  const [showEmailVerification, setShowEmailVerification] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [isResetMode, setIsResetMode] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const [loginForm, setLoginForm] = useState({
    email: '',
    password: ''
  });

  const [registerForm, setRegisterForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  // Password strength state for registration
  const passwordStrength = validatePasswordStrength(registerForm.password);
  const passwordRequirements = getPasswordRequirements();

  // Password strength for reset password
  const resetPasswordStrength = validatePasswordStrength(newPassword);

  // Check for email verification token in URL (when user clicks verification link)
  useEffect(() => {
    const handleEmailVerification = async () => {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const accessToken = hashParams.get('access_token');
      const type = hashParams.get('type');
      const error = hashParams.get('error');
      const errorDescription = hashParams.get('error_description');

      // Handle password reset (recovery type)
      if (type === 'recovery' && accessToken) {
        setShowResetPassword(true);
        setIsResetMode(true);
        toast({
          title: "Reset Your Password",
          description: "Please enter your new password below.",
        });
        return;
      }

      // Handle verification errors (expired token, etc.)
      if (error) {
        if (error === 'access_denied' && errorDescription?.includes('expired')) {
          toast({
            title: "Verification Link Expired",
            description: "Your verification link has expired (24 hours). Please request a new one.",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Verification Failed",
            description: errorDescription || "Unable to verify your email. Please try again.",
            variant: "destructive",
          });
        }
        // Clear the hash from URL
        window.history.replaceState(null, '', window.location.pathname);
        return;
      }

      // Handle successful verification
      if (accessToken && type === 'signup') {
        // Don't create session automatically - require login after verification
        toast({
          title: "Email Verified Successfully! ✅",
          description: "Your email has been verified. Please log in to continue.",
        });

        // Ensure we're on the auth page
        if (window.location.pathname !== '/auth') {
          window.location.href = '/auth';
        } else {
          // Clear the hash from URL and stay on auth page (login tab)
          window.history.replaceState(null, '', window.location.pathname);
        }

        // Note: User must now log in manually with their credentials
        // This is more secure than auto-login after email verification
      }
    };

    handleEmailVerification();
  }, [toast]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    // Check if account is locked due to too many failed attempts
    if (isLocked && lockoutTime) {
      const remainingTime = Math.ceil((lockoutTime - Date.now()) / 1000);
      if (remainingTime > 0) {
        toast({
          title: "Account Temporarily Locked",
          description: `Too many failed login attempts. Please wait ${remainingTime} seconds.`,
          variant: "destructive",
        });
        return;
      } else {
        // Unlock account
        setIsLocked(false);
        setLockoutTime(null);
        setLoginAttempts(0);
      }
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginForm.email,
        password: loginForm.password,
      });

      if (error) {
        throw error;
      }

      if (data.session) {
        // Check if email is verified
        if (data.user && !data.user.email_confirmed_at) {
          toast({
            title: "Email Not Verified",
            description: "Please check your email and click the verification link before logging in.",
            variant: "destructive",
          });
          await supabase.auth.signOut();
          setIsLoading(false);
          return;
        }

        // Reset login attempts on successful login
        setLoginAttempts(0);
        setIsLocked(false);
        setLockoutTime(null);

        toast({
          title: "Login Successful",
          description: "Welcome back to Smart BIM Translator!",
        });
        navigate(from, { replace: true });
      }
    } catch (error: any) {
      console.error('Login error:', error);

      // Increment login attempts
      const newAttempts = loginAttempts + 1;
      setLoginAttempts(newAttempts);

      // Lock account after 5 failed attempts
      if (newAttempts >= 5) {
        const lockTime = Date.now() + 15 * 60 * 1000; // 15 minutes
        setIsLocked(true);
        setLockoutTime(lockTime);
        toast({
          title: "Account Locked",
          description: "Too many failed login attempts. Your account is locked for 15 minutes.",
          variant: "destructive",
        });
      } else {
        // Show remaining attempts
        const remainingAttempts = 5 - newAttempts;
        toast({
          title: "Login Failed",
          description: `Invalid email or password. ${remainingAttempts} ${remainingAttempts === 1 ? 'attempt' : 'attempts'} remaining.`,
          variant: "destructive",
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Validate email format
    if (!validateEmail(registerForm.email)) {
      toast({
        title: "Registration Failed",
        description: "Please enter a valid email address.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    // Validate password strength
    if (!passwordStrength.isValid) {
      toast({
        title: "Registration Failed",
        description: "Password does not meet security requirements.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    if (registerForm.password !== registerForm.confirmPassword) {
      toast({
        title: "Registration Failed",
        description: "Passwords do not match.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    try {
      // Sanitize inputs before sending to Supabase
      const sanitizedUsername = sanitizeUsername(registerForm.username);
      const sanitizedEmail = registerForm.email.trim().toLowerCase();

      if (!sanitizedUsername) {
        toast({
          title: "Registration Failed",
          description: "Username contains invalid characters. Use only letters, numbers, underscore, and hyphen.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: sanitizedEmail,
        password: registerForm.password,
        options: {
          data: {
            username: sanitizedUsername,
            full_name: sanitizedUsername,
          }
        }
      });

      if (error) {
        throw error;
      }

      if (data.user) {
        // If email confirmation is disabled, navigate to requested page
        if (data.session) {
          toast({
            title: "Registration Successful",
            description: "Welcome to Smart BIM Translator!",
          });
          navigate(from, { replace: true });
        } else {
          // Show email verification screen
          setRegisteredEmail(sanitizedEmail);
          setShowEmailVerification(true);
        }
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      toast({
        title: "Registration Failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: `${window.location.origin}/auth`,
      });

      if (error) {
        throw error;
      }

      toast({
        title: "Password Reset Email Sent",
        description: "Please check your email for the password reset link.",
      });

      setShowForgotPassword(false);
      setResetEmail('');
    } catch (error: any) {
      console.error('Password reset error:', error);
      toast({
        title: "Password Reset Failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Validate password strength
    if (!resetPasswordStrength.isValid) {
      toast({
        title: "Password Reset Failed",
        description: "Password does not meet security requirements.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    // Validate passwords match
    if (newPassword !== confirmNewPassword) {
      toast({
        title: "Password Reset Failed",
        description: "Passwords do not match.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;

      toast({
        title: "Password Updated Successfully! ✅",
        description: "Your password has been changed. You can now log in with your new password.",
      });

      // Reset states
      setShowResetPassword(false);
      setIsResetMode(false);
      setNewPassword('');
      setConfirmNewPassword('');

      // Clear URL hash
      window.history.replaceState(null, '', window.location.pathname);

      // Sign out to require login with new password
      await supabase.auth.signOut();

    } catch (error: any) {
      console.error('Password update error:', error);
      toast({
        title: "Password Update Failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // If showing reset password screen
  if (showResetPassword) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md border-0 shadow-2xl">
          <CardContent className="pt-10 pb-8 px-8">
            {/* Shield Icon */}
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-green-600 rounded-full flex items-center justify-center">
                <Shield className="w-10 h-10 text-white" />
              </div>
            </div>

            {/* Title */}
            <h2 className="text-3xl font-bold text-center text-gray-800 mb-2">
              Reset Your Password
            </h2>
            <p className="text-center text-gray-600 mb-8">
              Enter your new password below
            </p>

            {/* Reset Password Form */}
            <form onSubmit={handleUpdatePassword} className="space-y-6">
              {/* New Password Field */}
              <div className="space-y-2">
                <Label htmlFor="newPassword">New Password</Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="pr-10"
                    placeholder="Enter new password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Password Strength Indicator */}
              {newPassword && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Password Strength:</span>
                    <span className={getPasswordStrengthTextColor(resetPasswordStrength.strength)}>
                      {resetPasswordStrength.message}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${getPasswordStrengthColor(resetPasswordStrength.strength)}`}
                      style={{ width: `${resetPasswordStrength.score}%` }}
                    />
                  </div>

                  {/* Password Requirements Checklist */}
                  <div className="mt-3 space-y-1.5 text-sm">
                    <div className="flex items-center gap-2">
                      {resetPasswordStrength.checks.minLength ? (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-gray-400" />
                      )}
                      <span className={resetPasswordStrength.checks.minLength ? "text-green-600" : "text-gray-500"}>
                        At least 8 characters
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {resetPasswordStrength.checks.hasUppercase ? (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-gray-400" />
                      )}
                      <span className={resetPasswordStrength.checks.hasUppercase ? "text-green-600" : "text-gray-500"}>
                        At least 1 uppercase letter (A-Z)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {resetPasswordStrength.checks.hasNumber ? (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-gray-400" />
                      )}
                      <span className={resetPasswordStrength.checks.hasNumber ? "text-green-600" : "text-gray-500"}>
                        At least 1 number (0-9)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {resetPasswordStrength.checks.hasSpecialChar ? (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-gray-400" />
                      )}
                      <span className={resetPasswordStrength.checks.hasSpecialChar ? "text-green-600" : "text-gray-500"}>
                        At least 1 special character (!@#$%^&*)
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Confirm Password Field */}
              <div className="space-y-2">
                <Label htmlFor="confirmNewPassword">Confirm New Password</Label>
                <div className="relative">
                  <Input
                    id="confirmNewPassword"
                    type={showConfirmNewPassword ? "text" : "password"}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className="pr-10"
                    placeholder="Confirm new password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showConfirmNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {confirmNewPassword && newPassword !== confirmNewPassword && (
                  <p className="text-sm text-red-600 flex items-center gap-1">
                    <XCircle className="w-4 h-4" />
                    Passwords do not match
                  </p>
                )}
              </div>

              {/* Security Info */}
              <div className="bg-blue-50 border-l-4 border-blue-500 p-3 rounded">
                <p className="text-sm text-blue-800 flex items-start gap-2">
                  <Shield className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>
                    Your new password must meet all security requirements listed above.
                  </span>
                </p>
              </div>

              {/* Update Password Button */}
              <Button
                type="submit"
                disabled={isLoading || !resetPasswordStrength.isValid || newPassword !== confirmNewPassword}
                className="w-full h-12 bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700"
              >
                {isLoading ? "Updating Password..." : "Update Password"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // If showing email verification screen
  if (showEmailVerification) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md border-0 shadow-2xl">
          <CardContent className="pt-10 pb-8 px-8">
            {/* Email Icon */}
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-green-600 rounded-full flex items-center justify-center">
                <Mail className="w-10 h-10 text-white" />
              </div>
            </div>

            {/* Title */}
            <h2 className="text-3xl font-bold text-center text-gray-800 mb-4">
              Check Your Email
            </h2>

            {/* Description */}
            <p className="text-center text-gray-600 mb-2">
              We've sent a verification link to
            </p>
            <p className="text-center text-blue-600 font-semibold mb-8">
              {registeredEmail}
            </p>

            {/* Next Steps */}
            <div className="bg-blue-50 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-3 mb-3">
                <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-gray-800 mb-2">Next steps:</p>
                  <ol className="space-y-1 text-gray-700 text-sm">
                    <li>1. Open your email inbox</li>
                    <li>2. Click the verification link</li>
                    <li>3. Return here to log in</li>
                  </ol>
                </div>
              </div>
            </div>

            {/* Resend / Spam Note */}
            <p className="text-center text-sm text-gray-500 mb-4">
              Didn't receive the email? Check your spam folder or{' '}
              <button
                onClick={async () => {
                  try {
                    await supabase.auth.resend({
                      type: 'signup',
                      email: registeredEmail,
                    });
                    toast({
                      title: "Email Resent ✅",
                      description: "A new verification link has been sent. This link will expire in 24 hours.",
                    });
                  } catch (error: any) {
                    toast({
                      title: "Failed to Resend",
                      description: error.message,
                      variant: "destructive",
                    });
                  }
                }}
                className="text-blue-600 hover:text-blue-700 font-semibold hover:underline"
              >
                resend email
              </button>
            </p>

            {/* Expiry Warning */}
            <div className="bg-amber-50 border-l-4 border-amber-500 p-3 mb-6 rounded">
              <p className="text-sm text-amber-800 flex items-start gap-2">
                <span className="text-amber-600 mt-0.5">⚠️</span>
                <span>
                  <strong>Important:</strong> The verification link expires in 24 hours.
                  If expired, click "resend email" above to get a new link.
                </span>
              </p>
            </div>

            {/* Back to Login Button */}
            <Button
              onClick={() => setShowEmailVerification(false)}
              className="w-full h-12 bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700"
            >
              Back to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
              <Camera className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Smart BIM Translator</h1>
          </div>
          <p className="text-gray-600 dark:text-gray-300">Access your account to start translating</p>
        </div>

        <Card className="border-0 shadow-2xl dark:bg-gray-800">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl text-gray-800 dark:text-white">Welcome</CardTitle>
            <CardDescription className="dark:text-gray-400">Sign in to your account or create a new one</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login">Login</TabsTrigger>
                <TabsTrigger value="register">Register</TabsTrigger>
              </TabsList>
              
              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="Enter your email"
                      value={loginForm.email}
                      onChange={(e) => setLoginForm(prev => ({ ...prev, email: e.target.value }))}
                      className="h-12"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        value={loginForm.password}
                        onChange={(e) => setLoginForm(prev => ({ ...prev, password: e.target.value }))}
                        className="h-12 pr-12"
                        required
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>

                  {/* Forgot Password Link */}
                  <div className="text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setShowForgotPassword(true);
                        setResetEmail(loginForm.email);
                      }}
                      className="text-sm text-blue-600 hover:text-blue-700 hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>

                  <Button
                    type="submit"
                    className="w-full h-12 bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700 text-lg"
                    disabled={isLoading || isLocked}
                  >
                    {isLoading ? "Logging in..." : isLocked ? "Account Locked" : "Login"}
                  </Button>

                  {/* Login Attempts Warning */}
                  {loginAttempts > 0 && loginAttempts < 5 && (
                    <div className="text-sm text-amber-600 text-center">
                      ⚠️ {5 - loginAttempts} login {loginAttempts === 4 ? 'attempt' : 'attempts'} remaining
                    </div>
                  )}
                </form>
              </TabsContent>
              
              <TabsContent value="register">
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-username">Username</Label>
                    <Input
                      id="register-username"
                      type="text"
                      placeholder="Choose a username"
                      value={registerForm.username}
                      onChange={(e) => setRegisterForm(prev => ({ ...prev, username: e.target.value }))}
                      className="h-12"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-email">Email</Label>
                    <Input
                      id="register-email"
                      type="email"
                      placeholder="Enter your email"
                      value={registerForm.email}
                      onChange={(e) => setRegisterForm(prev => ({ ...prev, email: e.target.value }))}
                      className="h-12"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="register-password"
                        type={showRegisterPassword ? "text" : "password"}
                        placeholder="Create a password"
                        value={registerForm.password}
                        onChange={(e) => setRegisterForm(prev => ({ ...prev, password: e.target.value }))}
                        className="h-12 pr-12"
                        required
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                        onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                      >
                        {showRegisterPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </Button>
                    </div>

                    {/* Password Strength Indicator */}
                    {registerForm.password && (
                      <div className="space-y-2">
                        {/* Strength Bar */}
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${getPasswordStrengthColor(passwordStrength.strength)}`}
                              style={{ width: `${passwordStrength.score}%` }}
                            />
                          </div>
                          <span className={`text-sm font-medium ${getPasswordStrengthTextColor(passwordStrength.strength)}`}>
                            {passwordStrength.message}
                          </span>
                        </div>

                        {/* Requirements Checklist */}
                        <div className="text-xs space-y-1">
                          <div className="flex items-center gap-1">
                            {passwordStrength.checks.minLength ? (
                              <CheckCircle className="w-3 h-3 text-green-600" />
                            ) : (
                              <XCircle className="w-3 h-3 text-gray-400" />
                            )}
                            <span className={passwordStrength.checks.minLength ? "text-green-600" : "text-gray-500"}>
                              At least 8 characters
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            {passwordStrength.checks.hasUppercase ? (
                              <CheckCircle className="w-3 h-3 text-green-600" />
                            ) : (
                              <XCircle className="w-3 h-3 text-gray-400" />
                            )}
                            <span className={passwordStrength.checks.hasUppercase ? "text-green-600" : "text-gray-500"}>
                              At least 1 uppercase letter (A-Z)
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            {passwordStrength.checks.hasNumber ? (
                              <CheckCircle className="w-3 h-3 text-green-600" />
                            ) : (
                              <XCircle className="w-3 h-3 text-gray-400" />
                            )}
                            <span className={passwordStrength.checks.hasNumber ? "text-green-600" : "text-gray-500"}>
                              At least 1 number (0-9)
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            {passwordStrength.checks.hasSpecialChar ? (
                              <CheckCircle className="w-3 h-3 text-green-600" />
                            ) : (
                              <XCircle className="w-3 h-3 text-gray-400" />
                            )}
                            <span className={passwordStrength.checks.hasSpecialChar ? "text-green-600" : "text-gray-500"}>
                              At least 1 special character (!@#$%^&*)
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm Password</Label>
                    <div className="relative">
                      <Input
                        id="confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm your password"
                        value={registerForm.confirmPassword}
                        onChange={(e) => setRegisterForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                        className="h-12 pr-12"
                        required
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>
                  <Button 
                    type="submit" 
                    className="w-full h-12 bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700 text-lg"
                    disabled={isLoading}
                  >
                    {isLoading ? "Creating Account..." : "Create Account"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
            
            <div className="mt-6 flex items-center justify-center space-x-2 text-sm text-gray-600">
              <Shield className="w-4 h-4" />
              <span>Your data is secured with enterprise-grade encryption</span>
            </div>
          </CardContent>
        </Card>
        
        <div className="text-center mt-6">
          <Button variant="ghost" onClick={() => navigate('/')}>
            ← Back to Home
          </Button>
        </div>
      </div>

      {/* Forgot Password Dialog */}
      <Dialog open={showForgotPassword} onOpenChange={setShowForgotPassword}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-blue-600" />
              Reset Your Password
            </DialogTitle>
            <DialogDescription>
              Enter your email address and we'll send you a link to reset your password.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleForgotPassword} className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="reset-email">Email Address</Label>
              <Input
                id="reset-email"
                type="email"
                placeholder="Enter your email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                required
                className="h-12"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForgotPassword(false);
                  setResetEmail('');
                }}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700"
                disabled={isLoading}
              >
                {isLoading ? "Sending..." : "Send Reset Link"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Auth;
