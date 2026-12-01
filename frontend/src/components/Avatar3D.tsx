import { Suspense, useRef, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';

// Avatar Model Component with Animation Support
function AvatarModel({ url, onAnimationLoop, onAnimationReady }: {
  url: string;
  onAnimationLoop: () => void;
  onAnimationReady: (duration: number) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);

  // Load the animated character (Sloyd character with DeepMotion animation)
  const gltf = useGLTF(url);
  const { scene, animations } = gltf;
  const { actions, mixer } = useAnimations(animations || [], groupRef);

  // Play animations automatically with 60% slower speed
  useEffect(() => {
    if (actions && Object.keys(actions).length > 0) {
      // Play the first animation found
      const firstAction = Object.values(actions)[0];
      if (firstAction) {
        firstAction.reset().play();
        firstAction.setLoop(THREE.LoopRepeat, Infinity); // Loop forever
        firstAction.timeScale = 0.4; // Slow down animation by 60% (40% speed)

        // Get animation duration and pass it to parent
        const clip = firstAction.getClip();
        const adjustedDuration = clip.duration / 0.4; // Account for timeScale
        onAnimationReady(adjustedDuration);

        // Listen for loop events to sync subtitle
        mixer?.addEventListener('loop', onAnimationLoop);
      }
      console.log('Available animations:', Object.keys(actions));
      console.log('Playing avatar animation at 40% speed');
    }

    return () => {
      // Cleanup event listener
      mixer?.removeEventListener('loop', onAnimationLoop);
    };
  }, [actions, mixer, onAnimationLoop, onAnimationReady]);

  // Update animation mixer
  useFrame((state, delta) => {
    if (mixer) {
      // Limit delta to prevent animation speed-up on slow frames
      const cappedDelta = Math.min(delta, 0.1);
      mixer.update(cappedDelta);
    }
  });

  return (
    <group ref={groupRef}>
      {/* Larger scale (2.8) to show upper body prominently */}
      <primitive object={scene} scale={2.8} position={[0, -3.7, 0]} />
    </group>
  );
}

// Loading Fallback
function Loader() {
  return (
    <mesh>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#3b82f6" />
    </mesh>
  );
}

// Preload the model for better performance
useGLTF.preload("/models/avatar.glb");

// Typewriter Subtitle Component
function TypewriterSubtitle({ text, isActive, animationDuration }: {
  text: string;
  isActive: boolean;
  animationDuration: number;
}) {
  const [displayedText, setDisplayedText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (isActive) {
      setDisplayedText('');
      setCurrentIndex(0);
    }
  }, [isActive]);

  useEffect(() => {
    if (!isActive || currentIndex >= text.length) return;

    // Calculate delay per character to match animation duration
    // Use 50% of animation duration for typing (faster, synced with 16s animation)
    const typingDuration = animationDuration * 0.5 * 1000; // Convert to ms
    const delayPerChar = typingDuration / text.length;

    const timer = setTimeout(() => {
      setDisplayedText(prev => prev + text[currentIndex]);
      setCurrentIndex(prev => prev + 1);
    }, delayPerChar);

    return () => clearTimeout(timer);
  }, [currentIndex, text, isActive, animationDuration]);

  return (
    <div className="absolute bottom-4 left-0 right-0 px-6 pointer-events-none z-20">
      <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 py-4 px-6">
        <p className="text-center text-base font-semibold text-gray-800 dark:text-gray-200 min-h-[24px]">
          {displayedText}
          {currentIndex < text.length && (
            <span className="inline-block w-0.5 h-5 bg-blue-500 ml-1 animate-pulse"></span>
          )}
        </p>
      </div>
    </div>
  );
}

// Main Avatar3D Component
export default function Avatar3D() {
  // Using new petal avatar model
  const modelUrl = "/models/avatar.glb";
  const subtitleText = 'Assalamualaikum datang ke Website Smart "Bahasa Isyarat Malaysia (BIM)" Translator';

  const [loopCount, setLoopCount] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [animationDuration, setAnimationDuration] = useState(10); // Default 10 seconds

  const handleAnimationLoop = () => {
    setLoopCount(prev => prev + 1);
  };

  const handleAnimationReady = (duration: number) => {
    setAnimationDuration(duration);
  };

  // Start subtitle immediately when component mounts
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsReady(true);
    }, 500); // Small delay to ensure model is loaded

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="w-full h-full rounded-3xl overflow-hidden bg-gradient-to-br from-blue-100/50 to-green-100/50 dark:from-blue-900/20 dark:to-green-900/20 touch-none relative">
      <Canvas
        camera={{ position: [0, 0.5, 3.3], fov: 55 }}
        gl={{
          antialias: false,
          powerPreference: "high-performance",
          alpha: true,
          stencil: false,
          depth: true
        }}
        dpr={[1, 1.2]}
        frameloop="always"
        performance={{ min: 0.5, max: 1 }}
        style={{ pointerEvents: 'auto' }}
      >
        <Suspense fallback={<Loader />}>
          {/* Very Bright Lighting - increased for better visibility */}
          <ambientLight intensity={2.0} />
          <directionalLight position={[5, 5, 5]} intensity={2.5} castShadow={false} />
          <directionalLight position={[-5, 3, 5]} intensity={1.5} castShadow={false} />
          <pointLight position={[0, 5, 3]} intensity={1.0} />

          {/* Static model - no drag interaction for better performance */}
          <AvatarModel
            url={modelUrl}
            onAnimationLoop={handleAnimationLoop}
            onAnimationReady={handleAnimationReady}
          />
        </Suspense>
      </Canvas>

      {/* Typewriter Subtitle - synced with animation loop */}
      {isReady && (
        <TypewriterSubtitle
          text={subtitleText}
          isActive={true}
          animationDuration={animationDuration}
          key={loopCount}
        />
      )}
    </div>
  );
}
