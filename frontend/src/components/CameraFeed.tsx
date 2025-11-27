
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
  getVideoElement: () => HTMLVideoElement | null;
}

const CameraFeed = forwardRef<CameraFeedRef, CameraFeedProps>(({
  isCameraActive,
  isTranslating,
  onStartCamera,
  onStopCamera,
  onStartTranslation
}, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useImperativeHandle(ref, () => ({
    getVideoElement: () => videoRef.current
  }));

  return (
    <div className="lg:col-span-2">
      <div className="border-0 shadow-xl bg-white rounded-lg">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Camera Feed</h2>
              <p className="text-gray-600">Position your hands clearly in the camera view</p>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant={isCameraActive ? "default" : "secondary"} className="text-sm">
                {isCameraActive ? "Camera On" : "Camera Off"}
              </Badge>
              <Badge variant={isTranslating ? "default" : "secondary"} className="text-sm">
                {isTranslating ? "Translating" : "Stopped"}
              </Badge>
            </div>
          </div>
          
          <div className="relative">
            <div className="aspect-video bg-gray-900 rounded-xl flex items-center justify-center relative overflow-hidden">
              <img
                ref={videoRef as any}
                className={`w-full h-full object-cover rounded-xl ${isCameraActive ? 'block' : 'hidden'}`}
                alt="Camera feed"
              />
              
              {!isCameraActive && (
                <div className="text-center text-white">
                  <Camera className="w-16 h-16 mx-auto mb-4 opacity-70" />
                  <p className="text-lg font-medium mb-4">
                    Camera is not active
                  </p>
                  <Button onClick={onStartCamera} className="bg-blue-600 hover:bg-blue-700">
                    Start Camera
                  </Button>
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
              
              {isCameraActive && (
                <Button
                  size="lg"
                  variant="outline"
                  onClick={onStopCamera}
                  className="h-12 px-4 bg-white/90 hover:bg-white"
                >
                  Stop Camera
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
