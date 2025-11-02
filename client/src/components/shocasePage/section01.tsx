import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Register ScrollTrigger plugin
gsap.registerPlugin(ScrollTrigger);

interface ToolIcon {
  id: number;
  name: string;
  icon: string;
  color: string;
}

const ToolsAnimationSection: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const iconsRef = useRef<(HTMLDivElement | null)[]>([]);

  // Generate 200 tool icons with different categories
  const generateTools = (): ToolIcon[] => {
    const categories = [
      { name: 'React', icon: '⚛️', color: '#61DAFB' },
      { name: 'TypeScript', icon: '📘', color: '#3178C6' },
      { name: 'JavaScript', icon: '🟨', color: '#F7DF1E' },
      { name: 'HTML', icon: '🌐', color: '#E34F26' },
      { name: 'CSS', icon: '🎨', color: '#1572B6' },
      { name: 'Node.js', icon: '🟢', color: '#339933' },
      { name: 'Python', icon: '🐍', color: '#3776AB' },
      { name: 'Git', icon: '📦', color: '#F05032' },
      { name: 'Docker', icon: '🐳', color: '#2496ED' },
      { name: 'AWS', icon: '☁️', color: '#FF9900' },
      { name: 'MongoDB', icon: '🍃', color: '#47A248' },
      { name: 'PostgreSQL', icon: '🐘', color: '#336791' },
      { name: 'Firebase', icon: '🔥', color: '#FFCA28' },
      { name: 'GraphQL', icon: '📊', color: '#E10098' },
      { name: 'Vue.js', icon: '💚', color: '#4FC08D' },
      { name: 'Angular', icon: '🅰️', color: '#DD0031' },
      { name: 'Svelte', icon: '🧡', color: '#FF3E00' },
      { name: 'Next.js', icon: '▲', color: '#000000' },
      { name: 'Nuxt.js', icon: '💚', color: '#00C58E' },
      { name: 'Express', icon: '🚂', color: '#000000' },
      { name: 'FastAPI', icon: '⚡', color: '#009688' },
      { name: 'Django', icon: '🎯', color: '#092E20' },
      { name: 'Flask', icon: '🌶️', color: '#000000' },
      { name: 'Spring', icon: '🌱', color: '#6DB33F' },
      { name: 'Laravel', icon: '🎭', color: '#FF2D20' },
      { name: 'Ruby', icon: '💎', color: '#CC342D' },
      { name: 'PHP', icon: '🐘', color: '#777BB4' },
      { name: 'Java', icon: '☕', color: '#007396' },
      { name: 'C++', icon: '⚙️', color: '#00599C' },
      { name: 'C#', icon: '🔷', color: '#239120' },
      { name: 'Go', icon: '🐹', color: '#00ADD8' },
      { name: 'Rust', icon: '🦀', color: '#000000' },
      { name: 'Swift', icon: '🍎', color: '#FA7343' },
      { name: 'Kotlin', icon: '🎯', color: '#7F52FF' },
      { name: 'Flutter', icon: '🦋', color: '#02569B' },
      { name: 'React Native', icon: '📱', color: '#61DAFB' },
      { name: 'Unity', icon: '🎮', color: '#000000' },
      { name: 'Unreal', icon: '🎯', color: '#313131' },
      { name: 'Blender', icon: '🎨', color: '#F5792A' },
      { name: 'Figma', icon: '🎨', color: '#F24E1E' },
      { name: 'Adobe XD', icon: '🎨', color: '#FF61F6' },
      { name: 'Photoshop', icon: '🖼️', color: '#31A8FF' },
      { name: 'Illustrator', icon: '🎨', color: '#FF9A00' },
      { name: 'Sketch', icon: '💎', color: '#F7B500' },
      { name: 'InVision', icon: '👁️', color: '#FF3366' },
      { name: 'Zeplin', icon: '📐', color: '#FDBD39' },
      { name: 'Framer', icon: '🎯', color: '#0055FF' },
      { name: 'Principle', icon: '⚡', color: '#9013FE' },
      { name: 'Webflow', icon: '🌊', color: '#4353FF' },
      { name: 'Wordpress', icon: '📝', color: '#21759B' }
    ];

    const tools: ToolIcon[] = [];
    for (let i = 0; i < 200; i++) {
      const category = categories[i % categories.length];
      tools.push({
        id: i,
        name: `${category.name} ${Math.floor(i / categories.length) + 1}`,
        icon: category.icon,
        color: category.color
      });
    }
    return tools;
  };

  const tools = generateTools();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Set initial state - all icons at center
    gsap.set(iconsRef.current, {
      x: 0,
      y: 0,
      opacity: 0,
      scale: 0.3,
    });

    // Create the scroll trigger animation


    return () => {
      ScrollTrigger.getAll().forEach(trigger => trigger.kill());
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Header Section */}
      <div className="h-screen flex items-center justify-center bg-gradient-to-b from-slate-800 to-slate-900">
        <div className="text-center text-white">
          <h1 className="text-6xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
            Developer Tools
          </h1>
          <p className="text-xl text-slate-300 mb-8">Scroll down to see the magic ✨</p>
          <div className="animate-bounce">
            <svg className="w-8 h-8 mx-auto text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </div>
        </div>
      </div>

      {/* Tools Animation Section */}
      <div 
        ref={containerRef}
        className="relative h-screen flex items-center justify-center overflow-hidden bg-slate-900"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-blue-900/20 via-purple-900/20 to-blue-900/20" />
        
        {/* Center point indicator */}
        <div className="absolute w-4 h-4 bg-white rounded-full z-10 animate-pulse" />
        
        {/* Icons container */}
        <div className="relative w-full h-full flex items-center justify-center">
          {tools.map((tool, index) => (
            <div
              key={tool.id}
              ref={(el) => (iconsRef.current[index] = el)}
              className="absolute w-12 h-12 flex items-center justify-center rounded-lg shadow-lg cursor-pointer transition-all duration-300 hover:scale-110 hover:z-20"
              style={{
                backgroundColor: tool.color + '20',
                border: `2px solid ${tool.color}40`,
              }}
              title={tool.name}
            >
              <span className="text-2xl filter drop-shadow-sm">
                {tool.icon}
              </span>
            </div>
          ))}
        </div>

        {/* Background pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500" 
               style={{
                 backgroundImage: `radial-gradient(circle at 25% 25%, rgba(255,255,255,0.1) 0%, transparent 50%),
                                   radial-gradient(circle at 75% 75%, rgba(255,255,255,0.1) 0%, transparent 50%)`
               }} />
        </div>
      </div>

      {/* Footer Section */}
      <div className="h-screen flex items-center justify-center bg-gradient-to-t from-slate-800 to-slate-900">
        <div className="text-center text-white">
          <h2 className="text-4xl font-bold mb-6">Amazing Animation Complete!</h2>
          <p className="text-lg text-slate-300">Built with React, TypeScript & GSAP</p>
        </div>
      </div>
    </div>
  );
};

export default ToolsAnimationSection;



