import React, { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import LogoBackdrop from './LogoBackdrop.jsx';
import IntroLoader from './IntroLoader.jsx';
import PortfolioNav from './PortfolioNav.jsx';
import AsciiPortrait from './AsciiPortrait.jsx';
import ProjectReel from './ProjectReel.jsx';
import { caseStudySlug } from './caseStudyLinks.js';
import Experience from './Experience.jsx';
import TechStack from './TechStack.jsx';
import Starfield from './Starfield.jsx';
import DroneChat from './DroneChat.jsx';
import ContactForm from './ContactForm.jsx';
import PortfolioFooter from './PortfolioFooter.jsx';
import useGentleScroll from './useGentleScroll.js';
import './style.css';

const CursorDrone = lazy(() => import('./CursorDrone.jsx'));
const CaseStudy = lazy(() => import('./CaseStudy.jsx'));
const CaseLoader = lazy(() => import('./CaseLoader.jsx'));

const A='/assets/';
const projects=[
 ['iLoveTOOLS','A privacy-first, 100% client-side suite of 20+ image, PDF, Office, audio/video, and developer tools powered by WebAssembly—files never leave your device.','JavaScript · WebAssembly · ONNX Runtime · FFmpeg · LibreOffice WASM · Cloudflare Pages & R2','ilovetools-mark.svg','https://i-love-tools.online',null],
 ['SpendWise','A personal finance app for importing transactions, tracking budgets, and asking questions about spending with AI.','Next.js · TypeScript · PostgreSQL · Gemini','spendwise.webp','https://spendwise-finance1.vercel.app/','https://github.com/KumnegerB/spendwise'],
 ['WebOS','An AI-native desktop environment in the browser with a persistent file system, built-in apps, and live web browsing.','React · TypeScript · Vite · Tailwind CSS · IndexedDB · Playwright · Gemini','webos.jpg','https://web-os-drab.vercel.app/','https://github.com/KumnegerB/Web-OS'],
 ['Sira','A neighborhood gigs platform for discovering and posting tasks, with maps, real-time chat, and ratings.','React Native · Expo · PostgreSQL','sira-logo.png','https://sira-download-web.vercel.app/','https://github.com/KumnegerB/localearn-mobile'],
 ['Ha-hu Lä-Ləje','An Amharic literacy platform with interactive lessons and quizzes for children and progress tracking for parents.','React Native · Expo · TypeScript · AWS','hahu.webp','https://drive.google.com/file/d/19cT_UBs_op0jB0o-7rm_YItNTmzDxYsu/view?usp=sharing','https://github.com/Hahu-le-lije'],
 ['Bus Tracker','A real-time web app for tracking buses and drivers on an interactive map.','Next.js · Supabase · Leaflet.js','BusTracker.png','https://bustracker-et.vercel.app','https://github.com/KumnegerB/Bus-Tracker'],
 ['I Chat','A real-time chat app with authentication, live messages, and conversation history.','Next.js · Supabase · Tailwind CSS','Ichat.webp','https://ichat-kb.vercel.app','https://github.com/KumnegerB/ChatApp']
];
const caseRoutePrefix = '#/case-study/';

function getCaseProject(route) {
 return projects.find(project => caseRoutePrefix + caseStudySlug(project[0]) === route);
}

function App(){
 useGentleScroll();
 const [intro,setIntro]=useState(()=>!window.location.hash.startsWith('#/case-study/')),[theme,setTheme]=useState(()=>{try{return localStorage.getItem('portfolio-theme')==='light'?'light':'dark'}catch{return 'dark'}}),[mobileView,setMobileView]=useState(()=>matchMedia('(max-width: 800px), (hover: none) and (pointer: coarse)').matches),[chatOpen,setChatOpen]=useState(false);
 useEffect(()=>{const query=matchMedia('(max-width: 800px), (hover: none) and (pointer: coarse)');const sync=()=>setMobileView(query.matches);sync();query.addEventListener('change',sync);return()=>query.removeEventListener('change',sync)},[]);
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('portfolio-theme',theme)}catch{}},[theme]);
 const flight = useRef(null);
 const heroBeam = useRef({ active: false, sourceX: 0, sourceY: 0, targetX: 0, targetY: 0, spread: 0 });
 const [{ route, transition }, setNavigation] = useState(() => {
  const route = window.location.hash;
  const project = getCaseProject(route);
  return { route, transition: project ? { route, name: project[0], hasPreviousPage: false } : null };
 });

 useEffect(() => {
  const update = () => {
   const nextRoute = window.location.hash;
   const project = getCaseProject(nextRoute);
   setNavigation(current => {
    if (nextRoute === current.transition?.route) return current;
    const returningToProjects = nextRoute === '#projects' && current.route.startsWith(caseRoutePrefix);
    const name = project?.[0] ?? (returningToProjects ? 'Projects' : null);
    if (name && nextRoute !== current.route) {
     return {
      route: current.route,
      transition: { route: nextRoute, name, hasPreviousPage: true },
     };
    }
    return { route: nextRoute, transition: null };
   });
  };
  window.addEventListener('hashchange', update);
  return () => window.removeEventListener('hashchange', update);
 }, []);

 const revealRoute = useCallback(entry => {
  setNavigation(current => current.transition === entry ? { ...current, route: entry.route } : current);
 }, []);
 const completeTransition = useCallback(entry => {
  setNavigation(current => current.transition === entry ? { route: entry.route, transition: null } : current);
  requestAnimationFrame(() => {
   if (window.location.hash === entry.route) {
    const focusTarget = entry.route === '#projects' ? '#projects' : '.case-hero h1';
    document.querySelector(focusTarget)?.focus({ preventScroll: true });
   }
  });
 }, []);
 const caseRoute = route.startsWith(caseRoutePrefix);
 const caseProject = getCaseProject(route);
 useLayoutEffect(() => {
  if (route === '#projects') {
   document.getElementById('projects')?.scrollIntoView({ behavior: 'instant' });
  }
 }, [route]);
 return <>
 <div className="theme-wash" aria-hidden="true"/>
 <Starfield theme={theme}/>
 {!mobileView&&(!intro||Boolean(transition))&&<Suspense fallback={null}><CursorDrone intro={intro&&!caseRoute} scanning={Boolean(transition)} flight={flight} heroBeam={heroBeam}/></Suspense>}
 <DroneChat open={chatOpen&&!transition} hidden={Boolean((intro&&!caseRoute)||transition)} onOpen={()=>setChatOpen(true)} onClose={()=>setChatOpen(false)}/>
 <div className="celestial-light" aria-hidden="true"/>
 {intro&&!caseRoute&&<IntroLoader onComplete={()=>setIntro(false)}/>}
 {transition&&<Suspense fallback={null}><CaseLoader key={transition.route} transition={transition} name={transition.name} flight={flight} onReveal={revealRoute} onComplete={completeTransition}/></Suspense>}
 <div className="portfolio-route-content" inert={transition ? true : undefined}>
 {!caseRoute&&<LogoBackdrop theme={theme} heroBeam={heroBeam} mobile={mobileView} intro={intro&&!caseRoute}/>}
 <PortfolioNav theme={theme} intro={intro&&!caseRoute} caseMode={caseRoute} onToggleTheme={()=>setTheme(theme==='dark'?'light':'dark')}/>
 {caseRoute?<Suspense fallback={null}><CaseStudy project={caseProject} projects={projects}/></Suspense>:<><main className="app" id="home"><div className="universe"><div className="hero-copy"><h1>Hey, I’m<br/><em>Kumneger.</em></h1><p>Full-stack developer from Ethiopia. I build web and mobile apps—from interactive frontends to the APIs and databases behind them.</p><div className="hero-actions"><a className="hero-cta-primary" href="#projects">View work <span aria-hidden="true">↓</span></a><a className="hero-cta-secondary" href="#contact">Contact <span aria-hidden="true">→</span></a></div></div><div className="earth-wrap" id="logo-anchor" data-drone-focus/><div className="bottom-note"><span>SCROLL TO EXPLORE ↓</span></div></div></main>
 <section id="about" className="story-section about-section"><div className="story-copy"><span className="mini-label">ABOUT ME</span><h2 data-drone-focus>Software engineer.<br/><em>Full-stack builder.</em></h2><p>I’m Kumneger, a software engineering graduate from AASTU in Ethiopia. I work across the stack—mostly with React, Next.js, React Native, Node.js, and PostgreSQL.</p><p>Right now I’m a frontend developer at Jirtuu Software Labs. Outside of work, I build side projects ranging from browser-based OS environments and finance tools to mobile apps—and occasionally play competitive chess.</p><div className="tags">{['React','Next.js','TypeScript','Node.js','PostgreSQL','Supabase','Docker'].map(x=><span key={x}>{x}</span>)}</div></div><AsciiPortrait/></section>
 <ProjectReel projects={projects}/><div className="projects-more"><a href="https://github.com/KumnegerB" target="_blank" rel="noreferrer">See more on GitHub <span aria-hidden="true">↗</span></a></div>
 <TechStack/>
 <Experience/>
 <section id="contact" className="end-section"><span className="mini-label">GET IN TOUCH</span><h2>Let’s work <em>together.</em></h2><p>Open to full-time roles, freelance work, or interesting projects. Drop a message below.</p><div className="contact-stage"><ContactForm/><div className="drone-projection-space" aria-hidden="true">{mobileView&&<div className="drone-projection is-inline">{[...'THANK YOU!'].map((character,index)=><span key={index} className={character===' '?undefined:'drone-projection-letter'} style={character===' '?undefined:{'--flicker-time':`${5.5+(index*2.37)%7}s`,'--flicker-delay':`${-(index*1.73)%8}s`}}>{character===' '?'\u00a0':character}</span>)}</div>}</div></div><PortfolioFooter/></section></>}
 </div>
 </>
};

createRoot(document.getElementById('root')).render(<App/>);

