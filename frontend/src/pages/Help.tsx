
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Camera, HandMetal, Volume2, Shield, ArrowLeft, Play, Settings, History } from "lucide-react";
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
      title: "Start Translation",
      description: "Click the play button to begin real-time gesture detection",
      details: "The system will analyze your hand movements and provide translations"
    },
    {
      icon: Volume2,
      title: "Listen to Output",
      description: "Enable voice output to hear translations spoken aloud",
      details: "Toggle voice settings in the control panel as needed"
    }
  ];

  const faqs = [
    {
      question: "Why is my sign not being detected?",
      answer: "Make sure you have good lighting, your hands are clearly visible, and you're performing the gestures slowly and distinctly. Check that your camera is working properly and positioned correctly."
    },
    {
      question: "How accurate is the translation?",
      answer: "Our AI model achieves high accuracy rates, typically 85-95% depending on lighting conditions and gesture clarity. The confidence score is displayed with each translation."
    },
    {
      question: "Can I use this system in low light conditions?",
      answer: "For best results, use the system in well-lit conditions. Poor lighting can significantly affect detection accuracy. Consider using additional lighting if needed."
    },
    {
      question: "Is my data secure and private?",
      answer: "Yes, all translation data is encrypted and stored securely. We follow strict privacy guidelines and your video feed is processed locally when possible."
    },
    {
      question: "What sign language variants are supported?",
      answer: "Currently, the system supports Bahasa Isyarat Malaysia (BIM). We're working on expanding support for additional sign language variants."
    },
    {
      question: "How do I improve translation accuracy?",
      answer: "Ensure good lighting, maintain steady hand positions, perform gestures slowly and clearly, and keep your hands within the camera frame at all times."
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
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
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
