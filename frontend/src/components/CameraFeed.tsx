
import { forwardRef, useImperativeHandle, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Camera, Play, Pause } from "lucide-react";

interface CameraFeedProps {
  isCameraActive: boolean;
  isTranslating: boolean;
  onStartCamera: () => void;
  onStopCamera: () => void;
  onStartTranslation: () => void;
}

export interface CameraFeedRef {
  getVideoElement: () => HTMLImageElement | null;
}

const CameraFeed = forwardRef<CameraFeedRef, CameraFeedProps>(({
  isCameraActive,
  isTranslating,
  onStartCamera,
  onStopCamera,
  onStartTranslation
}, ref) => {
  const videoRef = useRef<HTMLImageElement>(null);

  useImperativeHandle(ref, () => ({
    getVideoElement: () => videoRef.current
  }));

  return (
    <div className="lg:col-span-2">
      <div className="border-0 shadow-xl bg-card dark:bg-card rounded-lg">
        <div className="px-3 pt-2 pb-3">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-lg font-bold text-foreground">Camera Feed</h2>
              <p className="text-xs text-muted-foreground">Position your hands clearly in the camera view</p>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant={isCameraActive ? "default" : "secondary"} className="text-xs px-2 py-0.5">
                {isCameraActive ? "Camera On" : "Camera Off"}
              </Badge>
              <Badge variant={isTranslating ? "default" : "secondary"} className="text-xs px-2 py-0.5">
                {isTranslating ? "Translating" : "Stopped"}
              </Badge>
            </div>
          </div>

          <div className="relative">
            <div className="aspect-video bg-gray-900 dark:bg-gray-950 rounded-xl flex items-center justify-center relative overflow-visible">
              <img
                ref={videoRef}
                className={`w-full h-full rounded-xl object-cover ${isCameraActive ? 'block' : 'hidden'}`}
                alt="Camera feed"
                style={{ objectPosition: 'center' }}
              />
              
              {!isCameraActive && (
                <div className="text-center text-white">
                  <Camera className="w-16 h-16 mx-auto mb-4 opacity-70" />
                  <p className="text-lg font-medium">
                    Camera is not active
                  </p>
                  <p className="text-sm opacity-70 mt-2">
                    Click "Start Camera" button below
                  </p>
                </div>
              )}

              {isCameraActive && isTranslating && (
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-green-600/20 animate-pulse pointer-events-none" />
              )}

              {isCameraActive && isTranslating && (
                <div className="absolute top-4 right-4">
                  <div className="inline-flex items-center space-x-2 bg-red-600/80 rounded-full px-3 py-1">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    <span className="text-white text-sm font-medium">Recording</span>
                  </div>
                </div>
              )}
            </div>
            
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center space-x-4">
              {/* Camera Toggle Button */}
              <Button
                size="lg"
                variant="outline"
                onClick={isCameraActive ? onStopCamera : onStartCamera}
                className="h-12 px-6 bg-background/90 hover:bg-background dark:bg-background/90 dark:hover:bg-background font-semibold"
              >
                <Camera className="w-4 h-4 mr-2" />
                {isCameraActive ? "Stop Camera" : "Start Camera"}
              </Button>

              {/* Translation Button - only show when camera is active */}
              {isCameraActive && (
                <Button
                  size="lg"
                  onClick={onStartTranslation}
                  className={`h-16 w-16 rounded-full shadow-lg transition-all duration-300 ${
                    isTranslating
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700"
                  }`}
                >
                  {isTranslating ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

CameraFeed.displayName = "CameraFeed";

export default CameraFeed;
