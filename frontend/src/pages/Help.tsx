
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Camera, HandMetal, Volume2, Shield, ArrowLeft, Play, Settings, History, Home } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Help = () => {
  const navigate = useNavigate();

  const steps = [
    {
      icon: Camera,
      title: "Enable Camera Access",
      description: "Allow the application to access your camera for gesture detection",
      details: "Position yourself in good lighting with your hands visible in the camera frame"
    },
    {
      icon: HandMetal,
      title: "Position Your Hands",
      description: "Hold your hands clearly in view of the camera",
      details: "Keep hands steady and ensure good contrast against the background"
    },
    {
      icon: Play,
      title: "Choose Gesture Mode",
      description: "Select Static mode (A-Z letter signs) or Dynamic mode (motion gestures)",
      details: "Static mode recognizes 25 hand positions. Dynamic mode detects motion gestures like Salam, Terima Kasih, Tolong, Ya, and Tidak"
    },
    {
      icon: Settings,
      title: "Adjust Settings (Optional)",
      description: "Fine-tune confidence thresholds and motion sensitivity for optimal accuracy",
      details: "Use the sliders in the Translator page to adjust detection sensitivity in real-time"
    },
    {
      icon: Play,
      title: "Start Translation",
      description: "Click the play button to begin real-time gesture detection",
      details: "The system will analyze your hand movements and provide translations with confidence scores"
    },
    {
      icon: History,
      title: "View Translation History",
      description: "Check your past translations and save important ones",
      details: "Access your translation history anytime from the History page"
    }
  ];

  const faqs = [
    {
      question: "What's the difference between Static and Dynamic modes?",
      answer: "Static mode recognizes 25 hand position gestures (A-Z alphabet signs). Dynamic mode detects motion-based gestures like Salam, Terima Kasih, Tolong, Ya, and Tidak. Choose the mode based on the type of gesture you want to perform."
    },
    {
      question: "How do I adjust detection sensitivity?",
      answer: "Use the confidence threshold sliders in the Translator page. Static Confidence (50-95%) controls letter sign detection. LSTM Confidence (10-60%) controls dynamic gesture detection. Higher values require more certainty before showing results. Motion Sensitivity (3-15 pixels) controls how much hand movement is needed to trigger dynamic gesture analysis."
    },
    {
      question: "Why is motion detection slow or not triggering?",
      answer: "If 'Analyzing motion...' appears slowly, lower the Motion Sensitivity threshold in settings. The system requires clear hand movement to detect dynamic gestures. Try making larger, more deliberate motions, or reduce the sensitivity to 4-6 pixels for faster response."
    },
    {
      question: "How can I improve gesture accuracy?",
      answer: "1) Ensure good lighting and clear background. 2) Adjust confidence thresholds - increase for fewer false positives, decrease for more detections. 3) For static gestures, hold hand positions steady. 4) For dynamic gestures, perform clear, deliberate motions. 5) Keep hands within camera frame at all times."
    },
    {
      question: "How many gestures are supported?",
      answer: "The system supports 25 static gestures (A-Z alphabet signs, excluding duplicate J) and 5 dynamic motion gestures (Salam, Terima Kasih, Tolong, Ya, Tidak). All gestures are based on Bahasa Isyarat Malaysia (BIM) sign language."
    },
    {
      question: "What do the confidence scores mean?",
      answer: "Confidence scores (0-100%) indicate how certain the AI is about the detected gesture. Higher scores mean more accurate detection. You can adjust the minimum confidence threshold in settings - higher thresholds reduce false positives but may miss some gestures."
    },
    {
      question: "Can I use this system in low light conditions?",
      answer: "For best results, use the system in well-lit conditions. Poor lighting can significantly affect detection accuracy. Consider using additional lighting if needed. You can also lower confidence thresholds to compensate for difficult lighting, but this may increase false positives."
    },
    {
      question: "Is my data secure and private?",
      answer: "Yes, all translation data is encrypted and stored securely. We follow strict privacy guidelines and your video feed is processed locally when possible. The backend uses MediaPipe for hand tracking and TensorFlow Lite models for gesture recognition."
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      {/* Navigation Header */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-blue-100 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
                <Home className="w-4 h-4 mr-2" />
                Home
              </Button>
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-green-600 rounded-lg flex items-center justify-center">
                <Camera className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">Help & Tutorial</h1>
                <p className="text-sm text-gray-600">Learn how to use Smart BIM Translator</p>
              </div>
            </div>
            <Button onClick={() => navigate('/translator')} className="bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700">
              Start Translating
            </Button>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Getting Started Section */}
          <Card className="border-0 shadow-xl mb-8">
            <CardHeader className="text-center">
              <CardTitle className="text-3xl text-gray-800 mb-2">Getting Started</CardTitle>
              <CardDescription className="text-lg">
                Follow these simple steps to start translating sign language
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6">
                {steps.map((step, index) => (
                  <div key={index} className="flex items-start space-x-4 p-4 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-green-600 rounded-xl flex items-center justify-center">
                        <step.icon className="w-6 h-6 text-white" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <Badge variant="outline" className="text-xs">
                          Step {index + 1}
                        </Badge>
                      </div>
                      <h3 className="text-lg font-semibold text-gray-800 mb-2">{step.title}</h3>
                      <p className="text-gray-600 mb-2">{step.description}</p>
                      <p className="text-sm text-gray-500">{step.details}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Camera Setup Tips */}
          <Card className="border-0 shadow-lg mb-8">
            <CardHeader>
              <CardTitle className="text-2xl text-gray-800">Camera Setup Tips</CardTitle>
              <CardDescription>Optimize your setup for the best translation experience</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Camera className="w-8 h-8 text-blue-600" />
                  </div>
                  <h3 className="font-semibold text-gray-800 mb-2">Good Lighting</h3>
                  <p className="text-sm text-gray-600">Ensure you have bright, even lighting on your hands and face</p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <HandMetal className="w-8 h-8 text-green-600" />
                  </div>
                  <h3 className="font-semibold text-gray-800 mb-2">Clear Background</h3>
                  <p className="text-sm text-gray-600">Use a plain background to help the AI detect your hands better</p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Settings className="w-8 h-8 text-purple-600" />
                  </div>
                  <h3 className="font-semibold text-gray-800 mb-2">Camera Position</h3>
                  <p className="text-sm text-gray-600">Position camera at chest level for optimal hand tracking</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Gesture Modes Section */}
          <Card className="border-0 shadow-lg mb-8">
            <CardHeader>
              <CardTitle className="text-2xl text-gray-800">Understanding Gesture Modes</CardTitle>
              <CardDescription>Learn about static and dynamic gesture detection</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-blue-50 p-6 rounded-lg border-2 border-blue-200">
                  <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mb-4">
                    <HandMetal className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-semibold text-gray-800 mb-3 text-lg">Static Mode</h3>
                  <p className="text-sm text-gray-600 mb-3">Recognizes hand position gestures - alphabet letters and symbols</p>
                  <div className="space-y-2 text-sm text-gray-700">
                    <p><strong>Supported Gestures:</strong> 25 hand positions (A-Z alphabet signs, excluding duplicate J)</p>
                    <p><strong>How it works:</strong> Hold your hand in the sign position steadily</p>
                    <p><strong>Use for:</strong> Spelling words letter by letter</p>
                    <p><strong>Detection:</strong> Uses Keypoint Classifier analyzing hand landmark positions</p>
                  </div>
                </div>

                <div className="bg-green-50 p-6 rounded-lg border-2 border-green-200">
                  <div className="w-12 h-12 bg-green-600 rounded-xl flex items-center justify-center mb-4">
                    <Play className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-semibold text-gray-800 mb-3 text-lg">Dynamic Mode</h3>
                  <p className="text-sm text-gray-600 mb-3">Recognizes motion-based gestures - complete words or phrases</p>
                  <div className="space-y-2 text-sm text-gray-700">
                    <p><strong>Supported Gestures:</strong> 5 motion gestures (Salam, Terima Kasih, Tolong, Ya, Tidak)</p>
                    <p><strong>How it works:</strong> Perform the gesture motion - system shows "Analyzing motion..." when detecting</p>
                    <p><strong>Use for:</strong> Common phrases and greetings</p>
                    <p><strong>Detection:</strong> Uses LSTM Classifier analyzing fingertip movement trajectory over time</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-800 mb-2">Switching Between Modes</h3>
                <p className="text-sm text-gray-600">In the Translator page, use the mode toggle button to switch between Static and Dynamic modes. Each mode uses different AI models optimized for that specific type of gesture detection.</p>
              </div>
            </CardContent>
          </Card>

          {/* Settings & Calibration Section */}
          <Card className="border-0 shadow-lg mb-8">
            <CardHeader>
              <CardTitle className="text-2xl text-gray-800">Settings & Calibration</CardTitle>
              <CardDescription>Fine-tune detection sensitivity for optimal performance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
                    <Settings className="w-5 h-5 mr-2 text-blue-600" />
                    Static Confidence Threshold (50-95%)
                  </h3>
                  <p className="text-sm text-gray-600 mb-2">Controls detection sensitivity for static hand position gestures (A-Z alphabet signs).</p>
                  <ul className="text-sm text-gray-600 space-y-1 ml-4">
                    <li>• <strong>Higher (80-95%):</strong> More accurate, fewer false positives, may miss some gestures</li>
                    <li>• <strong>Lower (50-70%):</strong> More detections, may have false positives</li>
                    <li>• <strong>Recommended:</strong> 80% for balanced performance</li>
                  </ul>
                </div>

                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
                    <Settings className="w-5 h-5 mr-2 text-green-600" />
                    LSTM Confidence Threshold (10-60%)
                  </h3>
                  <p className="text-sm text-gray-600 mb-2">Controls detection sensitivity for dynamic motion gestures (Salam, Terima Kasih, etc.).</p>
                  <ul className="text-sm text-gray-600 space-y-1 ml-4">
                    <li>• <strong>Higher (40-60%):</strong> More confident predictions, fewer false positives</li>
                    <li>• <strong>Lower (10-25%):</strong> More sensitive, catches more gestures, may have false positives</li>
                    <li>• <strong>Recommended:</strong> 30% for balanced performance</li>
                  </ul>
                </div>

                <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                  <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
                    <Settings className="w-5 h-5 mr-2 text-purple-600" />
                    Motion Sensitivity (3-15 pixels)
                  </h3>
                  <p className="text-sm text-gray-600 mb-2">Controls how much hand movement is needed to trigger dynamic gesture analysis.</p>
                  <ul className="text-sm text-gray-600 space-y-1 ml-4">
                    <li>• <strong>Lower (4-6px):</strong> Very responsive, detects quick movements, optimized for fast gestures</li>
                    <li>• <strong>Higher (8-12px):</strong> Requires larger movements, reduces false triggers from hand tremors</li>
                    <li>• <strong>Recommended:</strong> 6 pixels for optimal response time (~133ms)</li>
                  </ul>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-800 mb-2">How to Adjust Settings</h3>
                  <p className="text-sm text-gray-600 mb-2">You can adjust these settings in two ways:</p>
                  <ol className="text-sm text-gray-600 space-y-1 ml-4">
                    <li><strong>1. In Translator Page:</strong> Use the sliders in the control panel while translating (settings sync to backend automatically)</li>
                    <li><strong>2. In Settings Page:</strong> Open backend/settings_test.html for a dedicated settings interface</li>
                  </ol>
                  <p className="text-sm text-gray-500 mt-3 italic">💡 Tip: Adjustments take effect immediately without restarting!</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* FAQ Section */}
          <Card className="border-0 shadow-lg mb-8">
            <CardHeader>
              <CardTitle className="text-2xl text-gray-800">Frequently Asked Questions</CardTitle>
              <CardDescription>Find answers to common questions about the system</CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {faqs.map((faq, index) => (
                  <AccordionItem key={index} value={`item-${index}`}>
                    <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
                    <AccordionContent className="text-gray-600">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>

          {/* Privacy & Security */}
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl text-gray-800 flex items-center space-x-2">
                <Shield className="w-6 h-6" />
                <span>Privacy & Security</span>
              </CardTitle>
              <CardDescription>Learn about how we protect your data and privacy</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-800">Data Protection</h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• All translation data is encrypted with AES-256</li>
                    <li>• Video feed processing is done locally when possible</li>
                    <li>• No personal data is shared with third parties</li>
                    <li>• User authentication uses bcrypt hashing</li>
                  </ul>
                </div>
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-800">Your Rights</h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• You can delete your translation history anytime</li>
                    <li>• Camera access can be revoked at any time</li>
                    <li>• Account data can be exported or deleted</li>
                    <li>• Full transparency in data usage</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Help;
