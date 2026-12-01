import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ChevronLeft, ChevronRight, CheckCircle2, X, Camera, Info } from "lucide-react";

interface Lesson {
  id: string;
  title: string;
  description: string;
  duration: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  signs: string[];
}

interface LessonViewerProps {
  lesson: Lesson;
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
  isCompleted: boolean;
}

// Helper function to get sign image path
// STRATEGY: All images in ONE folder, supports both PNG and JPG
const getSignImagePath = (signName: string): string => {
  // Clean the sign name (remove parentheses and extra text)
  const cleanName = signName.split('(')[0].trim().toUpperCase();

  // All images in single folder: /sign-images/
  // Expected filename format: A.png/jpg, SAYA.png/jpg, TERIMA KASIH.png/jpg, etc.
  // System tries PNG first, then JPG automatically via onError handler
  return `/sign-images/${cleanName}.png`;
};

// Alternative: Get video demo path for dynamic gestures
const getSignVideoPath = (signName: string): string | null => {
  const dynamicGestures = ['SALAM', 'TERIMA KASIH', 'TOLONG', 'YA', 'TIDAK'];
  const cleanName = signName.split('(')[0].trim().toUpperCase();

  if (dynamicGestures.some(g => cleanName.includes(g))) {
    // Return video path for dynamic gestures
    // Example: return `/sign-videos/${cleanName}.mp4`;
    return null; // Set to null for now until you add videos
  }

  return null;
};

const LessonViewer = ({ lesson, isOpen, onClose, onComplete, isCompleted }: LessonViewerProps) => {
  const [currentSignIndex, setCurrentSignIndex] = useState(0);
  const [viewedSigns, setViewedSigns] = useState<Set<number>>(new Set([0]));

  const currentSign = lesson.signs[currentSignIndex];
  const progress = ((currentSignIndex + 1) / lesson.signs.length) * 100;
  const canComplete = viewedSigns.size === lesson.signs.length;

  const handleNext = () => {
    if (currentSignIndex < lesson.signs.length - 1) {
      const nextIndex = currentSignIndex + 1;
      setCurrentSignIndex(nextIndex);
      setViewedSigns(prev => new Set([...prev, nextIndex]));
    }
  };

  const handlePrevious = () => {
    if (currentSignIndex > 0) {
      setCurrentSignIndex(currentSignIndex - 1);
    }
  };

  const handleComplete = () => {
    onComplete();
  };

  const videoPath = getSignVideoPath(currentSign);
  const imagePath = getSignImagePath(currentSign);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[80vh] overflow-y-auto">
        <DialogHeader className="pb-1">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <DialogTitle className="text-lg">{lesson.title}</DialogTitle>
              <DialogDescription className="text-xs">{lesson.description}</DialogDescription>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-2 py-1">
          {/* Progress Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                Sign {currentSignIndex + 1} of {lesson.signs.length}
              </span>
              <span className="text-muted-foreground">
                {Math.round(progress)}% Complete
              </span>
            </div>
            <Progress value={progress} className="h-1.5" />
          </div>

          {/* Current Sign Display */}
          <Card className="border-2 border-primary/20">
            <CardContent className="p-3">
              <div className="grid md:grid-cols-[1fr,280px] gap-3">
                {/* Left: Sign Image/Video */}
                <div>
                  <div className="text-center mb-1.5">
                    <h3 className="text-xl font-bold text-foreground mb-0.5">
                      {currentSign}
                    </h3>
                    <Badge variant="outline" className="text-[10px] h-5">
                      {videoPath ? 'Dynamic (Motion)' : 'Static (Position)'}
                    </Badge>
                  </div>

                  <div className="relative bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-950 dark:to-purple-950 rounded-lg overflow-hidden">
                    {videoPath ? (
                      <div className="aspect-video flex items-center justify-center">
                        <video
                          src={videoPath}
                          controls
                          loop
                          className="w-full h-full object-cover"
                          autoPlay
                        />
                      </div>
                    ) : (
                      <div className="h-48 flex items-center justify-center p-2">
                        <img
                          src={imagePath}
                          alt={`BIM sign for ${currentSign}`}
                          className="max-w-full max-h-full object-contain rounded-lg"
                          onError={(e) => {
                            // Try JPG if PNG fails
                            const currentSrc = e.currentTarget.src;
                            if (currentSrc.endsWith('.png')) {
                              e.currentTarget.src = currentSrc.replace('.png', '.jpg');
                            } else if (currentSrc.endsWith('.jpg')) {
                              // If both PNG and JPG fail, show placeholder
                              e.currentTarget.src = `https://via.placeholder.com/160x192/6366f1/ffffff?text=${encodeURIComponent(currentSign.split('(')[0].trim())}`;
                            }
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Instructions & Actions */}
                <div className="flex flex-col gap-2">
                  <div className="p-2.5 bg-blue-50 dark:bg-blue-950/30 rounded-lg flex-1">
                    <div className="flex items-start gap-1.5">
                      <Info className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <h4 className="font-semibold text-blue-800 dark:text-blue-300 mb-1.5 text-xs">
                          How to Practice:
                        </h4>
                        <ol className="text-[10px] text-blue-700 dark:text-blue-400 space-y-0.5 leading-tight">
                          <li>1. Study hand shape carefully</li>
                          <li>2. {videoPath ? 'Watch & repeat motion' : 'Hold same position'}</li>
                          <li>3. Practice with mirror</li>
                          <li>4. Verify with translator</li>
                        </ol>
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full h-8 text-xs"
                    onClick={() => {
                      onClose();
                      window.location.href = '/translator';
                    }}
                  >
                    <Camera className="mr-1.5 h-3 w-3" />
                    Practice in Translator
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Sign List Navigation */}
          <Card>
            <CardContent className="p-2">
              <h4 className="font-semibold text-[10px] text-muted-foreground mb-1.5">
                All Signs in This Lesson:
              </h4>
              <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-1.5">
                {lesson.signs.map((sign, index) => (
                  <Button
                    key={index}
                    variant={currentSignIndex === index ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setCurrentSignIndex(index);
                      setViewedSigns(prev => new Set([...prev, index]));
                    }}
                    className="relative h-7 px-1.5 text-[10px]"
                  >
                    {viewedSigns.has(index) && (
                      <CheckCircle2 className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 text-green-500" />
                    )}
                    {sign.split('(')[0].trim()}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrevious}
              disabled={currentSignIndex === 0}
              className="h-8 px-3"
            >
              <ChevronLeft className="mr-1 h-3 w-3" />
              <span className="text-xs">Prev</span>
            </Button>

            <div className="text-[10px] text-muted-foreground text-center flex-1">
              {canComplete ? (
                <span className="text-green-600 font-semibold">
                  ✓ Ready
                </span>
              ) : (
                <span>
                  View all {lesson.signs.length}
                </span>
              )}
            </div>

            {currentSignIndex < lesson.signs.length - 1 ? (
              <Button size="sm" onClick={handleNext} className="h-8 px-3">
                <span className="text-xs">Next</span>
                <ChevronRight className="ml-1 h-3 w-3" />
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={handleComplete}
                disabled={!canComplete}
                className="bg-green-600 hover:bg-green-700 h-8 px-3"
              >
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                <span className="text-xs">{isCompleted ? 'Close' : 'Complete'}</span>
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LessonViewer;
