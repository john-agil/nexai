// import React, { useState, useEffect, useRef } from "react";

// const AISEOBanner = () => {
//   const [progress, setProgress] = useState(100);
//   const textRef = useRef(null);
//   const [textWidth, setTextWidth] = useState(220); // default width

//   // Measure text width dynamically
//   useEffect(() => {
//     if (textRef.current) {
//       setTextWidth(textRef.current.offsetWidth + 35); // text width + padding
//     }
//   }, []);

//   // Scroll effect
//   useEffect(() => {
//     const handleScroll = () => {
//       const scrollY = window.scrollY;
//       const windowH = window.innerHeight;

//       if (scrollY < windowH * 0.6) {
//         const percent = (scrollY / (windowH * 0.6)) * 100;
//         setProgress(100 - percent);
//       } else {
//         setProgress(0);
//       }
//     };

//     window.addEventListener("scroll", handleScroll);
//     return () => window.removeEventListener("scroll", handleScroll);
//   }, []);

//   // Load animation (left → right)
//   useEffect(() => {
//     let start = 0;
//     const animate = setInterval(() => {
//       start += 2;
//       if (start >= 100) {
//         start = 100;
//         clearInterval(animate);
//       }
//       setProgress(start);
//     }, 20);

//     return () => clearInterval(animate);
//   }, []);

//   return (
//     <>
//       <div className="brand-page common">
//         <div className="content-box">
//           {/* Badge */}
//           <div className="badge">
//             <span className="dot"></span>
//             WORLD'S BEST AI MCP 
//           </div>

//           {/* Main Heading */}
//           <h1 className="main-heading">
//            NexAI Automation for<br />
//             your{" "}
//             <span className="highlight" ref={textRef}>
//               AI Business
//               {/* Curved underline */}
//               <svg
//                 className="underline"
//                 viewBox={`0 0 ${textWidth} 25`}
//                 style={{ width: textWidth }}
//               >
//                 <path
//                   d={`M5,20 Q${textWidth / 2},8 ${textWidth - 5},20`}
//                   stroke="#48bb78"
//                   strokeWidth="8"
//                   fill="none"
//                   strokeLinecap="round"
//                   pathLength="100"
//                   strokeDasharray="100"
//                   strokeDashoffset={100 - progress}
//                 />
//               </svg>
//             </span>
//           </h1>

//           {/* Description */}
//           <p className="description">
//             Keyword research. Content generation. SEO optimization. All done by
//             AI. Choose from 3k+ ready-made awesome video templates
//           </p>
//         </div>
//       </div>



//       <style>{`
//         .brand-page.common {
//           background: linear-gradient(135deg, #e8f4f8 0%, #d4f1d4 100%);
//           height: 100vh;
//           display: flex;
//           align-items: center;
//           justify-content: center;
//           padding: 20px;
//           font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
//         }

//         .content-box {
//           text-align: center;
//           max-width: 900px;
//           width: 100%;
//         }

//         /* Badge */
//         .badge {
//           display: inline-flex;
//           align-items: center;
//           background-color: rgba(72, 187, 120, 0.1);
//           border: 1px solid rgba(72, 187, 120, 0.3);
//           border-radius: 20px;
//           padding: 8px 16px;
//           margin-bottom: 40px;
//           font-size: 14px;
//           color: #2d3748;
//         }
//         .dot {
//           width: 6px;
//           height: 6px;
//           background-color: #48bb78;
//           border-radius: 50%;
//           margin-right: 8px;
//         }

//         /* Heading */
//         .main-heading {
//           font-size: clamp(48px, 8vw, 72px);
//           font-weight: 800;
//           color: #2d3748;
//           margin: 0 0 30px 0;
//           line-height: 1.1;
//           letter-spacing: -0.02em;
//         }

//         .highlight {
//           color: #48bb78;
//           position: relative;
//           display: inline-block;
//         }

//         .underline {
//           position: absolute;
//           bottom: -20px;
//           left: 0;
//           height: 25px;
//           overflow: visible;
//           filter: drop-shadow(0 2px 4px rgba(72, 187, 120, 0.3));
//         }

//         /* Description */
//         .description {
//           font-size: 18px;
//           color: #4a5568;
//           max-width: 600px;
//           margin: 0 auto 50px auto;
//           line-height: 1.6;
//           font-weight: 400;
//         }

//         /* Next Section */
//         .next-section {
//           height: 100vh;
//           display: flex;
//           flex-direction: column;
//           align-items: center;
//           justify-content: center;
//           background: #f7fafc;
//           color: #2d3748;
//           font-size: 24px;
//         }
//       `}</style>
//     </>
//   );
// };

// export default AISEOBanner;
