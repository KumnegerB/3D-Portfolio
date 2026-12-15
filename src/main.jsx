import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import AssetWorld from './AssetWorld.jsx';
import LogoBackdrop from './LogoBackdrop.jsx';
import IntroLoader from './IntroLoader.jsx';
import PortfolioNav from './PortfolioNav.jsx';
import AsciiPortrait from './AsciiPortrait.jsx';
import ProjectReel from './ProjectReel.jsx';
import CaseStudy, {caseStudySlug} from './CaseStudy.jsx';
import CaseLoader from './CaseLoader.jsx';
import Experience from './Experience.jsx';
import TechStack from './TechStack.jsx';
import Starfield from './Starfield.jsx';
import CursorDrone from './CursorDrone.jsx';
import DroneChat from './DroneChat.jsx';
import ContactForm from './ContactForm.jsx';
import PortfolioFooter from './PortfolioFooter.jsx';
import useGentleScroll from './useGentleScroll.js';
import './style.css';

const A='/assets/';
const projects=[
 ['SpendWise','A personal finance app for importing transactions, tracking budgets, and asking questions about spending with AI.','Next.js · TypeScript · PostgreSQL · Gemini','spendwise.png','https://spendwise-finance1.vercel.app/','https://github.com/KumnegerB/spendwise'],
 ['WebOS','An AI-native desktop environment in the browser with a persistent file system, built-in apps, and live web browsing.','React · TypeScript · Vite · Tailwind CSS · IndexedDB · Playwright · Gemini','webos.jpg','https://web-os-drab.vercel.app/','https://github.com/KumnegerB/Web-OS'],
 ['Sira','A neighborhood gigs platform for discovering and posting tasks, with maps, real-time chat, and ratings.','React Native · Expo · PostgreSQL','sira-logo.png','https://sira-download-web.vercel.app/','https://github.com/KumnegerB/localearn-mobile'],
 ['Ha-hu Lä-Ləje','An Amharic literacy platform with interactive lessons and quizzes for children and progress tracking for parents.','React Native · Expo · TypeScript · AWS','hahu.png','https://drive.google.com/file/d/19cT_UBs_op0jB0o-7rm_YItNTmzDxYsu/view?usp=sharing','https://github.com/Hahu-le-lije'],
 ['iLoveTOOLS','A browser-based toolkit for working with images and PDFs, including resizing, conversion, and file organization.','JavaScript · HTML · CSS · PDF tools','ilovetools-mark.svg','https://ilovetools-rust.vercel.app/',null],
 ['Bus Tracker','A real-time web app for tracking buses and drivers on an interactive map.','Next.js · Supabase · Leaflet.js','BusTracker.png','https://bustracker-et.vercel.app','https://github.com/KumnegerB/Bus-Tracker'],
 ['I Chat','A real-time chat app with authentication, live messages, and conversation history.','Next.js · Supabase · Tailwind CSS','Ichat.png','https://ichat-kb.vercel.app','https://github.com/KumnegerB/ChatApp']
];
const places=[{id:'about',label:'About',color:'#b8f1d0',symbol:'✳'},{id:'projects',label:'Projects',color:'#a4c6ff',symbol:'▦'},{id:'journey',label:'Journey',color:'#f2ce94',symbol:'✦'},{id:'contact',label:'Contact',color:'#f2b9ac',symbol:'✉'}];
function Panel({active,onClose}){const place=places.find(p=>p.id===active);if(!place)return null;return <aside className="panel" aria-label={place.label}><div className="panel-header"><div><span className="mini-label">EXPLORE THE WORLD</span><h2>{place.label}</h2></div><button className="close" onClick={onClose} aria-label="Close panel">×</button></div><div className="panel-content" key={active}>
{active==='about'&&<><div className="about-card"><img src={A+'meUpdated.png'} alt="Kumneger Bekele"/><div><span className="mini-label">THE PERSON BEHIND THE PIXELS</span><h3>Hey, I’m<br/>Kumneger.</h3><p>Full-stack developer & curious mind.</p></div></div><p className="intro">I’m a full-stack developer and software engineering graduate from Ethiopia who enjoys building thoughtful, reliable digital experiences.</p><p>From the interface to the systems behind it, I love turning ideas into useful products.</p><h4>MY TOOLKIT</h4><div className="tags">{['React','Next.js','TypeScript','Node.js','PostgreSQL','Supabase','Docker'].map(x=><span key={x}>{x}</span>)}</div></>}
{active==='projects'&&<><p className="intro">A few ideas I’ve brought to life, from finance and education to real-time apps.</p><div className="project-list">{projects.map(p=><article className="project-card" key={p[0]}><img className={p[0]==='iLoveTOOLS'||p[0]==='Sira'?'project-logo-art':p[0]==='Ha-hu Lä-Ləje'?'project-image-hahu':p[0]==='Bus Tracker'?'project-image-bus':''} src={A+p[3]} alt={p[0]+' project image'} loading="lazy"/><div><h3>{p[0]}</h3><p>{p[1]}</p><span className="project-stack">{p[2]}</span><div className="project-links">{p[4]&&<a href={p[4]} target="_blank" rel="noreferrer">View project ↗</a>}{p[5]&&<a href={p[5]} target="_blank" rel="noreferrer">Source ↗</a>}</div></div></article>)}</div></>}
{active==='journey'&&<><p className="intro">Learning by doing, staying curious, and enjoying the journey along the way.</p><div className="timeline"><article><span className="mini-label">JUL 2025 — SEP 2025</span><h3>Frontend Developer</h3><strong>INSA · INTERNSHIP</strong><p>Built responsive frontend features with Next.js and Tailwind, and performed penetration testing with actionable security findings.</p></article><article><span className="mini-label">BEYOND THE SCREEN</span><h3>Bronze on the chessboard.</h3><strong>NATIONAL INTER-UNIVERSITY CHESS COMPETITION</strong><p>Represented AASTU and earned a bronze medal at the competition in Jimma.</p><img className="achievement" src={A+'chess_award.jpg'} alt="Kumneger receiving a chess award" loading="lazy"/></article></div></>}
{active==='contact'&&<><div className="contact-icon">✳</div><h3 className="contact-title">Let’s make something <em>matter.</em></h3><p className="intro">Have an idea, an opportunity, or just want to say hello? My inbox is open.</p><a className="mail-button" href="mailto:kumneger.work@gmail.com">Say hello <span>↗</span></a><div className="contact-links"><a href="https://github.com/KumnegerB" target="_blank" rel="noreferrer">GitHub ↗</a><a href="https://www.linkedin.com/in/kumneger-bekele-1b3773394/" target="_blank" rel="noreferrer">LinkedIn ↗</a><a href="https://instagram.com/kumneger_b" target="_blank" rel="noreferrer">Instagram ↗</a><a href="https://kb-blog-gold.vercel.app" target="_blank" rel="noreferrer">My blog ↗</a></div></>}
</div></aside>}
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
 {!mobileView&&<CursorDrone intro={intro&&!caseRoute} scanning={Boolean(transition)} flight={flight} heroBeam={heroBeam}/>}
 <DroneChat open={chatOpen&&!transition} hidden={Boolean((intro&&!caseRoute)||transition)} onOpen={()=>setChatOpen(true)} onClose={()=>setChatOpen(false)}/>
 <div className="celestial-light" aria-hidden="true"/>
 {intro&&!caseRoute&&<IntroLoader onComplete={()=>setIntro(false)}/>}
 {transition&&<CaseLoader key={transition.route} transition={transition} name={transition.name} flight={flight} onReveal={revealRoute} onComplete={completeTransition}/>}
 <div className="portfolio-route-content" inert={transition ? true : undefined}>
 {!caseRoute&&<LogoBackdrop theme={theme} heroBeam={heroBeam} mobile={mobileView}/>}
 <PortfolioNav theme={theme} intro={intro&&!caseRoute} caseMode={caseRoute} onToggleTheme={()=>setTheme(theme==='dark'?'light':'dark')}/>
 {caseRoute?<CaseStudy project={caseProject} projects={projects}/>:<><main className="app" id="home"><div className="universe"><div className="hero-copy"><h1>Hey, I’m<br/><em>Kumneger.</em></h1><p>Full-stack developer, curious mind, and builder of things for the web. Come explore my work and the story behind it.</p><div className="hero-actions"><a className="hero-cta-primary" href="#projects">View work <span aria-hidden="true">↓</span></a><a className="hero-cta-secondary" href="#contact">Contact <span aria-hidden="true">→</span></a></div></div><div className="earth-wrap" id="logo-anchor" data-drone-focus/><div className="bottom-note"><span>SCROLL TO EXPLORE ↓</span></div></div></main>
 <section id="about" className="story-section about-section"><div className="story-copy"><span className="mini-label">THE PERSON BEHIND THE PIXELS</span><h2 data-drone-focus>Curious by nature.<br/><em>Builder by choice.</em></h2><p>I’m a full-stack developer and software engineering graduate from Ethiopia who enjoys building thoughtful, reliable digital experiences.</p><p>From the interface to the systems behind it, I love turning ideas into useful products.</p><div className="tags">{['React','Next.js','TypeScript','Node.js','PostgreSQL','Supabase','Docker'].map(x=><span key={x}>{x}</span>)}</div></div><AsciiPortrait/></section>
 <ProjectReel projects={projects}/><div className="projects-more"><a href="https://github.com/KumnegerB" target="_blank" rel="noreferrer">See more on GitHub <span aria-hidden="true">↗</span></a></div>
 <TechStack/>
 <Experience/>
 <section id="contact" className="end-section"><span className="mini-label">WHAT’S NEXT?</span><h2>Let’s make something <em>matter.</em></h2><p>Have an idea, an opportunity, or just want to say hello? My inbox is open.</p><div className="contact-stage"><ContactForm/><div className="drone-projection-space" aria-hidden="true">{mobileView&&<div className="drone-projection is-inline">{[...'THANK YOU!'].map((character,index)=><span key={index} className={character===' '?undefined:'drone-projection-letter'} style={character===' '?undefined:{'--flicker-time':`${5.5+(index*2.37)%7}s`,'--flicker-delay':`${-(index*1.73)%8}s`}}>{character===' '?'\u00a0':character}</span>)}</div>}</div></div><PortfolioFooter/></section></>}
 </div>
 </>
};

createRoot(document.getElementById('root')).render(<App/>);

