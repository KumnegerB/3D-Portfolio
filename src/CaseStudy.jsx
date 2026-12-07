import React, {useEffect} from 'react';

export const caseStudySlug=name=>name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const caseStudyHref=name=>`#/case-study/${caseStudySlug(name)}`;

const studies={
 'SpendWise':{
  category:'PERSONAL FINANCE', headline:'A clearer picture of everyday spending.',
  logo:'/assets/case-studies/spendwise/logo.png', hero:'/assets/case-studies/spendwise/dashboard.png', galleryPath:'/assets/case-studies/spendwise/', screenshots:[['Dashboard','dashboard.png','An overview of balances, income, expenses, and spending trends.'],['Transactions','transactions.png','A searchable ledger of income and expenses.'],['Budgets','budgets.png','Monthly spending targets and remaining balances.'],['AI assistant','assistant.png','A conversation about transactions and spending habits.']],
  context:'SpendWise brings transactions, budgets, and spending questions into one place. It is designed to make financial information easier to explore than a collection of disconnected records.',
  highlights:[['Transactions in context','Import transaction records from CSV and review them alongside manually added entries.'],['Budgets and trends','Organize spending by category and follow how it changes through the dashboard.'],['A conversational assistant','Ask questions about spending using an assistant that draws on transaction and budget information.']],
  architecture:[['Experience','Next.js interface for the dashboard, transactions, budgets, and chat.'],['Application','Server actions and API routes handle account, transaction, budget, and assistant workflows.'],['Data & AI','Prisma connects to PostgreSQL; the assistant uses Gemini with relevant financial context.']],
 },
 'Sira':{
  category:'MOBILE APPLICATION', headline:'Connecting neighbors through useful work.',
  hero:'/assets/case-studies/sira/discover.png', galleryPath:'/assets/case-studies/sira/', galleryType:'promo', screenshots:[['Discover','discover.png','Find nearby gigs on the map.'],['Post a gig','post.png','Share a task with your community.'],['Profiles','profile.png','Get to know the people behind the work.'],['Chat','chat.png','Connect through direct messages.']],
  context:'Sira is a neighborhood gigs platform where people can discover tasks, post opportunities, and communicate with one another.',
  highlights:[['Discover nearby work','Browse and filter tasks or explore opportunities on a map.'],['From posting to completion','Create tasks, accept work, and follow its progress.'],['Conversations and trust','Task-based chat and reviews support communication between participants.']],
  architecture:[['Mobile experience','A React Native and Expo app provides task discovery, maps, profiles, and chat.'],['Application services','The mobile app communicates with a Python API and uses WebSockets for task conversations.'],['Data','PostgreSQL stores users, tasks, reviews, and messages.']],
 },
 'Ha-hu Lä-Ləje':{
  category:'EDUCATION · MOBILE', headline:'Making Amharic literacy more engaging.',
  logo:'/assets/case-studies/hahu/logo-enhanced.png', galleryPath:'/assets/case-studies/hahu/', galleryType:'phone', stack:['React Native','Expo','Zustand','SQLite','Laravel','Node.js','Express','PostgreSQL','Redis','Clerk','Docker'], screenshots:[['Story quiz','story-quiz.jpg','A story and questions for reading practice.'],['Speaking','speaking.jpg','Listen and practice pronunciation.'],['Progress','progress.jpg','A view of learning progress across skills.'],['Offline content','offline-content.jpg','Learning content available for offline use.']],
  context:'Ha-hu Lä-Ləje is an educational mobile platform for children learning Amharic, with tools for parents to follow their progress.',
  highlights:[['Learn through interaction','Lessons and quizzes turn practice into an active experience.'],['Built for families','The platform includes experiences for both children and parents.'],['Progress over time','Learning progress can be tracked as children work through educational content.']],
  architecture:[['Child & parent apps','React Native and Expo power separate learning and parent experiences. The child app uses SQLite for offline data.'],['Backend services','Laravel services and a Node.js game service support learning content, child accounts, synchronization, subscriptions, and analytics.'],['Data & sync','PostgreSQL and Redis support backend services, while local child progress can be synchronized when connectivity returns. Clerk manages parent authentication.']],
 },
 'iLoveTOOLS':{
  category:'WEB TOOLKIT', headline:'Small tools for everyday tasks.',
  logo:'/assets/case-studies/ilovetools/logo.svg', galleryPath:'/assets/case-studies/ilovetools/', screenshots:[['Toolkit','home.png','Browse the available image, PDF, and everyday tools.'],['Image resizing','resize.png','Choose dimensions for an image.'],['Merge PDF','pdf.png','Bring PDF documents together in a chosen order.']],
  context:'iLoveTOOLS brings practical image and PDF utilities together in a browser-based toolkit, making common file tasks easier to find.',
  highlights:[['A focused toolkit','Find file utilities together rather than moving between unrelated tools.'],['Image workflows','Resize, crop, compress, and convert images in the browser.'],['PDF utilities','Merge, split, and organize PDF files without leaving the browser.']],
  architecture:[['Browser interface','HTML, CSS, and JavaScript provide the toolkit experience.'],['Tool workflows','Individual utilities organize image and PDF operations around specific tasks.'],['Processing','Image and PDF operations run in the browser using bundled tools.']],
 },
 'Bus Tracker':{
  category:'REAL-TIME WEB APP', headline:'Making the journey easier to follow.',
  logo:'/assets/case-studies/bus-tracker/logo.png', galleryPath:'/assets/case-studies/bus-tracker/', screenshots:[['Live driver map','driver-map.png','Passengers can find an active driver on the map.']],
  context:'Bus Tracker helps passengers see drivers on an interactive map, with separate experiences for the people sharing and viewing locations.',
  highlights:[['Driver view','Drivers share their location and control whether they are active.'],['Passenger view','Passengers can view available drivers on a Leaflet map.'],['Location updates','The application updates locations as drivers move and refreshes the passenger view.']],
  architecture:[['Driver browser','The driver view uses browser geolocation and sends location updates.'],['Supabase','Authentication and location records connect the driver and passenger experiences.'],['Passenger browser','A Next.js view retrieves locations and displays them with Leaflet.']],
 },
 'I Chat':{
  category:'MESSAGING · WEB', headline:'A straightforward space to connect.',
  wordmark:'I Chat',
  context:'I Chat is a web messaging app centered on conversations, authentication, and access to message history.',
  highlights:[['Account access','Users sign in before entering the messaging experience.'],['Direct conversations','Choose another user and send messages from the chat interface.'],['Conversation history','Messages are stored so conversations can be revisited.']],
  architecture:[['Web interface','Next.js renders sign-in, user selection, and the chat interface.'],['Authentication','Supabase Auth manages the user session.'],['Messages','The application reads and writes user and message records through Supabase.']],
 },
 'KB Productions':{
  category:'STUDIO WEBSITE', headline:'A digital home for a creative studio.',
  logo:'/assets/case-studies/kb-productions/logo.svg',
  context:'KB Productions is a responsive studio website that introduces its work through a visual, interactive web experience.',
  highlights:[['Studio presence','A dedicated site presents the studio and its work.'],['Interactive presentation','Visual elements and motion bring the experience to life.'],['Responsive experience','The layout adapts to different screen sizes and supports theme-aware navigation.']],
  architecture:[['Interface','React components organize the website and its interactive sections.'],['Presentation','Responsive styling and theme-aware navigation shape the browsing experience.'],['Build','Vite powers the frontend development and production build.']],
 }
};

export default function CaseStudy({project,projects}){
 const study=project&&studies[project[0]];
 useEffect(()=>{window.scrollTo({top:0,behavior:'instant'});document.title=project?`${project[0]} — Case Study | Kumneger Bekele`:'Case Study | Kumneger Bekele';return()=>{document.title='Kumneger Bekele — Developer Portfolio'}},[project]);
 if(!study)return <main className="case-page"><div className="case-shell"><a className="case-back" href="#projects">← Back to projects</a><h1>Case study not found.</h1></div></main>;
 const index=projects.findIndex(item=>item[0]===project[0]),next=projects[(index+1)%projects.length];
 const artClass=study.galleryType==='promo'?' is-brand is-sira':study.logo?' is-brand is-'+caseStudySlug(project[0]):study.wordmark?' is-wordmark':'';
 return <main className="case-page"><div className="case-shell"><header className="case-header"><a href="#projects" className="case-back">← <span>Back to projects</span></a></header><section className="case-hero"><div className="case-kicker"><span>CASE STUDY</span><span>{String(index+1).padStart(2,'0')} / {String(projects.length).padStart(2,'0')}</span></div><div className="case-hero-grid"><div><p className="case-category">{study.category}</p><h1 data-drone-focus tabIndex={-1}>{project[0]}<span>.</span></h1><p className="case-headline">{study.headline}</p><p className="case-lede">{project[1]}</p><div className="case-actions">{project[4]&&<a href={project[4]} target="_blank" rel="noreferrer">View project <span>↗</span></a>}{project[5]&&<a href={project[5]} target="_blank" rel="noreferrer">View source <span>↗</span></a>}</div></div>{(study.hero||study.logo||study.wordmark)?<div className={'case-art'+artClass}>{study.wordmark?<strong className="case-wordmark">{study.wordmark}</strong>:study.galleryType==='promo'?<img src="/assets/case-studies/sira/logo.svg" alt="Sira logo"/>:<img src={study.logo||study.hero} alt={`${project[0]} ${study.logo?'logo':'project preview'}`}/>}</div>:<div className="case-visual" aria-hidden="true"><span>SELECTED WORK</span><strong>{String(index+1).padStart(2,'0')}</strong><div><i/><i/><i/></div><small>{study.category}</small></div>}</div></section><section className="case-section case-overview"><div><span className="case-section-index">01 / THE IDEA</span><h2 data-drone-focus>What it’s <em>about.</em></h2></div><div><p className="case-intro">{study.context}</p><div className="case-stack-label">BUILT WITH</div><div className="case-tags">{(study.stack||project[2].split(' · ')).map(tech=><span key={tech}>{tech}</span>)}</div></div></section><section className="case-section"><div className="case-section-heading"><span className="case-section-index">02 / THE EXPERIENCE</span><h2 data-drone-focus>What it <em>does.</em></h2></div><div className="case-features">{study.highlights.map(([title,description],i)=><article key={title}><span>{String(i+1).padStart(2,'0')}</span><h3>{title}</h3><p>{description}</p></article>)}</div></section>{study.screenshots&&<section className={"case-section case-gallery"+(study.galleryType==='promo'?' is-promo':study.galleryType==='phone'?' is-phone':'')}><div className="case-section-heading"><span className="case-section-index">03 / IN THE APP</span><h2 data-drone-focus>A closer <em>look.</em></h2></div><div className="case-gallery-grid">{study.screenshots.map(([title,file,caption],i)=><figure className="case-gallery-item" key={file}><div className="case-gallery-image"><img src={study.galleryPath+file} alt={`${project[0]} ${title.toLowerCase()} ${study.galleryType==='promo'?'promotional mockup':'screen'}`} loading="lazy"/></div><figcaption><span>{String(i+1).padStart(2,'0')} / {title}</span><p>{caption}</p></figcaption></figure>)}</div></section>}<section className="case-section"><div className="case-section-heading"><span className="case-section-index">{study.screenshots?'04':'03'} / HOW IT WORKS</span><h2 data-drone-focus>Under the <em>hood.</em></h2></div><div className="case-architecture" aria-label="High-level project architecture">{study.architecture.map(([title,description],i)=><React.Fragment key={title}><article className="case-node"><span>{String(i+1).padStart(2,'0')}</span><h3>{title}</h3><p>{description}</p></article>{i<study.architecture.length-1&&<div className="case-connector" aria-hidden="true"><span>→</span></div>}</React.Fragment>)}</div></section><footer className="case-footer"><a href="#projects">← Back to all projects</a><a href={caseStudyHref(next[0])}><span>NEXT CASE STUDY</span><strong>{next[0]} ↗</strong></a></footer></div></main>;
}
