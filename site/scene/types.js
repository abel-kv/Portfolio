                           
          
             
          
             
             
         
             
            

                             
             
                       
                
                   
                  
                                
                         
                    
                  
                      
                                                                                     
                                        
                                              
            
                    
                 
                        
      
                 
                     
 

                                
             
               
             
              
                                                                 
                                                       
                    
                    
                    
 

export const PALETTE_PRESETS                  = [
  {
    id: 'obsidian-gold',
    name: 'Champagne & Ice',
    bg: '#070a0f',
    fog: '#070a0f',
    primary: '#f0b95e',
    secondary: '#38bdf8',
    gridMajor: '#1e2c3e',
    gridMinor: '#121b28',
    coreLight: '#f6c873',
  },
  {
    id: 'arctic-cyan',
    name: 'Arctic Telemetry',
    bg: '#060b12',
    fog: '#060b12',
    primary: '#38bdf8',
    secondary: '#818cf8',
    gridMajor: '#172b42',
    gridMinor: '#0f1c2b',
    coreLight: '#38bdf8',
  },
  {
    id: 'copper-lab',
    name: 'Anodized Copper',
    bg: '#090809',
    fog: '#090809',
    primary: '#fb923c',
    secondary: '#5eead4',
    gridMajor: '#2d2320',
    gridMinor: '#1a1514',
    coreLight: '#f97316',
  },
  {
    id: 'emerald-rack',
    name: 'Emerald Rack',
    bg: '#060c0a',
    fog: '#060c0a',
    primary: '#34d399',
    secondary: '#38bdf8',
    gridMajor: '#152b26',
    gridMinor: '#0d1b18',
    coreLight: '#34d399',
  },
];

export const PORTFOLIO_NODES               = [
  {
    id: 'about-core',
    label: null,
    title: 'Core Architecture',
    subtitle: 'Full-Stack Systems & Creative WebGL',
    summary:
      'Central processor hub connecting every discipline—systems engineering, interactive 3D graphics, cloud infrastructure, and product craft.',
    pos: [0, 0, 0],
    builder: 'core',
    actionId: 'about',
    haloRadius: 2.35,
    focusOffset: [4.8, 3.8, 5.2],
    focusTargetOffset: [0, 0.45, 0],
    tags: ['TypeScript', 'React', 'Three.js', 'WebGL', 'Node.js'],
    details: [
      {
        heading: 'Design Engineering Philosophy',
        meta: 'Architecture · Performance',
        description:
          'Building tactile, high-framerate interfaces where precision geometry, restrained lighting, and resilient backend systems work as a single instrument.',
      },
      {
        heading: 'Core Stack',
        meta: 'Production · 2020–2026',
        description:
          'Real-time WebGL scenes, low-latency APIs, distributed event pipelines, and accessible component systems.',
      },
    ],
  },
  {
    id: 'works',
    label: 'WORKS',
    title: 'Selected Works',
    subtitle: 'Data Center & Production Systems',
    summary:
      'Flagship web applications, interactive 3D experiences, and distributed backend platforms running in production.',
    pos: [0, 0, -7.8],
    builder: 'servers',
    labelY: 3.15,
    haloRadius: 2.9,
    focusOffset: [5.4, 3.6, 5.8],
    focusTargetOffset: [0, 1.0, -0.1],
    tags: ['WebGL', 'Next.js', 'Distributed Systems', 'Shaders'],
    details: [
      {
        heading: 'Telemetry Mesh Engine',
        meta: '2026 · Lead Engineer',
        description:
          'Real-time browser visualization rendering 120k streaming infrastructure metrics at 60 FPS using instanced WebGL buffers.',
      },
      {
        heading: 'Atelier Commerce Platform',
        meta: '2025 · Full-Stack & 3D',
        description:
          'Interactive product configurator with physically based studio materials, custom anodized shaders, and sub-second checkout.',
      },
      {
        heading: 'Pulse Orchestrator',
        meta: '2024 · Backend Architecture',
        description:
          'Fault-tolerant job scheduler processing multi-region workloads with deterministic retry queues and audit logs.',
      },
    ],
    linkLabel: 'Inspect Case Studies',
  },
  {
    id: 'contact',
    label: 'CONTACT',
    title: 'Direct Uplink',
    subtitle: 'Available for Select Commissions',
    summary:
      'Deep-space comms array for project inquiries, creative engineering collaborations, technical advisory, and speaking invitations.',
    pos: [7.6, 0, -4.6],
    builder: 'dish',
    labelY: 3.45,
    haloRadius: 1.95,
    focusOffset: [4.8, 3.2, 5.0],
    focusTargetOffset: [0, 1.5, 0],
    tags: ['Email', 'GitHub', 'LinkedIn', 'Advisory'],
    details: [
      {
        heading: 'Direct Mail',
        meta: 'Response within 24h',
        description: 'hello@abel.dev — best for engineering roles, freelance builds, and interactive prototypes.',
      },
      {
        heading: 'Collaboration Scope',
        meta: 'Remote · Worldwide',
        description: 'Custom 3D landing pages, design systems, frontend architecture audits, and full-stack product launches.',
      },
    ],
    linkLabel: 'Copy Email Address',
  },
  {
    id: 'resume',
    label: 'RESUME',
    title: 'Curriculum Vitae',
    subtitle: 'Diagnostic Bay & Credentials',
    summary:
      'Structured overview of engineering tenure, shipped architectures, open-source contributions, and technical leadership.',
    pos: [8.4, 0, 1.9],
    builder: 'station',
    labelY: 3.0,
    haloRadius: 2.35,
    focusOffset: [4.8, 3.0, 5.6],
    focusTargetOffset: [0.1, 1.0, 0.1],
    tags: ['6+ Years', 'Full-Stack', '3D Graphics', 'Systems'],
    details: [
      {
        heading: 'Senior Creative Engineer',
        meta: '2024 – Present · Studio Meridian',
        description:
          'Architected flagship interactive web experiences, reusable WebGL scene pipelines, and high-throughput API gateways.',
      },
      {
        heading: 'Software Engineer',
        meta: '2021 – 2024 · Northstar Cloud',
        description:
          'Led dashboard visualization systems, observability query builders, and design-token component libraries.',
      },
    ],
    linkLabel: 'View Printable Summary',
  },
  {
    id: 'about',
    label: 'ABOUT ME',
    title: 'About Me',
    subtitle: 'Studio Desk & Background',
    summary:
      'Creative full-stack developer obsessed with tactile hardware aesthetics, clean software architecture, and high-craft digital products.',
    pos: [5.4, 0, 7.2],
    builder: 'devdesk',
    labelY: 2.55,
    haloRadius: 2.1,
    focusOffset: [4.2, 2.7, 4.6],
    focusTargetOffset: [0, 0.9, 0],
    tags: ['Engineering', '3D Craft', 'UI Systems', 'Hardware'],
    details: [
      {
        heading: 'The Short Version',
        meta: 'Developer · Designer',
        description:
          'I enjoy bridging low-level technical constraints with expressive visual craft—turning complex data and engineering ideas into calm, interactive tools.',
      },
      {
        heading: 'Outside the Editor',
        meta: 'Industrial Design · Audio',
        description:
          'Studying analog synthesizers, machined enclosure design, mechanical keyboards, and procedural graphics shaders.',
      },
    ],
  },
  {
    id: 'stack',
    label: 'SKILLS',
    title: 'Technical Stack',
    subtitle: '6-Axis Robotics & Core Capabilities',
    summary:
      'Precision toolkit spanning interactive WebGL/Three.js rendering, modern React & TypeScript, cloud-native APIs, and UI engineering.',
    pos: [-1.8, 0, 7.8],
    builder: 'arm',
    labelY: 3.1,
    haloRadius: 2.35,
    focusOffset: [4.8, 3.0, 5.2],
    focusTargetOffset: [0.25, 1.25, 0.2],
    tags: ['React 19', 'Three.js', 'GLSL', 'PostgreSQL', 'Docker'],
    details: [
      {
        heading: 'Graphics & Interaction',
        meta: 'Primary Focus',
        description:
          'Three.js, custom GLSL shaders, procedural PBR geometry, post-processing pipelines, and spring-damped camera choreography.',
      },
      {
        heading: 'Full-Stack Engineering',
        meta: 'Production Grade',
        description:
          'TypeScript, React, Next.js, Node.js, Express, REST/WebSocket APIs, PostgreSQL, Redis, and CI/CD automation.',
      },
    ],
  },
  {
    id: 'work',
    label: 'EXPERIENCE',
    title: 'Global Experience',
    subtitle: 'Tactical Map & Career Timeline',
    summary:
      'Cross-functional product engineering across distributed teams in Europe, North America, and Asia-Pacific.',
    pos: [-8.0, 0, 3.6],
    builder: 'holomap',
    labelY: 2.9,
    haloRadius: 2.25,
    focusOffset: [4.5, 3.0, 5.2],
    focusTargetOffset: [0, 1.0, 0.1],
    tags: ['Remote Teams', 'Architecture', 'Mentorship'],
    details: [
      {
        heading: 'Multi-Region Product Delivery',
        meta: '2022 – 2026 · Distributed',
        description:
          'Partnered with founders, hardware engineers, and designers across four time zones to ship real-time web applications.',
      },
      {
        heading: 'Scale & Reliability',
        meta: 'Metrics · Uptime',
        description:
          'Reduced bundle sizes by 48% and improved WebGL frame pacing on integrated GPUs through instancing and procedural LODs.',
      },
    ],
  },
  {
    id: 'talks',
    label: 'CERTIFICATES',
    title: 'Certifications & Talks',
    subtitle: 'Verified Archive Vault',
    summary:
      'Cloud architecture certifications, graphics engineering credentials, and recorded technical talks on interactive 3D web performance.',
    pos: [-7.2, 0, -3.7],
    builder: 'certs',
    labelY: 2.65,
    haloRadius: 2.2,
    focusOffset: [4.1, 2.7, 4.9],
    focusTargetOffset: [0, 0.85, 0],
    tags: ['Cloud', 'Graphics', 'Security', 'Speaking'],
    details: [
      {
        heading: 'Cloud Solutions Architecture',
        meta: 'Certified · 2025',
        description:
          'Distributed infrastructure design, zero-trust networking, observability, and high-availability container orchestration.',
      },
      {
        heading: 'Real-Time WebGL Optimization',
        meta: 'Tech Talk · 2024',
        description:
          'Practical patterns for procedural geometry generation, shader pre-warming, and frame-rate-independent animation.',
      },
      {
        heading: 'Secure Full-Stack Systems',
        meta: 'Certified · 2023',
        description:
          'API hardening, cryptographic authentication flows, and automated vulnerability scanning.',
      },
    ],
  },
];
