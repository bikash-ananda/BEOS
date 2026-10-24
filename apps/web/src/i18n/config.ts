import { PUBLIC_TRANSLATIONS } from "./public-translations";

export const SUPPORTED_LANGUAGES = [
  "en",
  "ne",
  "zh",
  "ja",
  "ko",
  "ru",
  "de",
  "fr",
  "es",
  "it",
  "pt",
  "ar",
  "hi",
] as const;

export type Language = (typeof SUPPORTED_LANGUAGES)[number];
export const PUBLIC_LANGUAGES = SUPPORTED_LANGUAGES;
export type PublicLanguage = Language;

export function isPublicLanguage(value: string): value is PublicLanguage {
  return PUBLIC_LANGUAGES.some((language) => language === value);
}

export type Locale = "en" | "ne";
export const defaultLocale: Locale = "en";

export function isLocale(value: string | null): value is Locale {
  return value === "en" || value === "ne";
}

export const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  ne: "नेपाली",
  zh: "中文",
  ja: "日本語",
  ko: "한국어",
  ru: "Русский",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  it: "Italiano",
  pt: "Português",
  ar: "العربية",
  hi: "हिन्दी",
};

export const RTL_LANGUAGES: Language[] = ["ar"];

export function isRTL(language: Language): boolean {
  return RTL_LANGUAGES.includes(language);
}

export type PublicMessages = {
  brand: {
    subtitle: string;
    meaning: string;
  };
  nav: {
    home: string;
    about: string;
    capabilities: string;
    projects: string;
    services: string;
    team: string;
    innovation: string;
    contact: string;
    company: string;
    login: string;
    menu: string;
    solutions: string;
    industries: string;
    technology: string;
    process: string;
    products: string;
    resources: string;
    support: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    explore: string;
    contact: string;
    primary: string;
    secondary: string;
    intelligence: string;
    connected: string;
    engineered: string;
  };
  language: string;
  about: {
    eyebrow: string;
    title: string;
    text: string;
    missionLabel: string;
    mission: string;
    visionLabel: string;
    vision: string;
  };
  capabilities: {
    eyebrow: string;
    title: string;
    electrical: string;
    electronics: string;
    software: string;
    ai: string;
    automation: string;
    robotics: string;
    agriculture: string;
    civil: string;
  };
  projects: {
    eyebrow: string;
    title: string;
    running: string;
    upcoming: string;
    smartFarming: string;
    wildlife: string;
    humanAssistance: string;
    remoteJob: string;
    engineering: string;
    robotics: string;
    energy: string;
    dataCenter: string;
    notice: string;
    direction: string;
    focusAreas: string[];
  };
  services: {
    eyebrow: string;
    title: string;
    description: string;
    items: { title: string; description: string }[];
  };
  solutions: {
    eyebrow: string;
    title: string;
    description: string;
    items: { title: string; description: string }[];
  };
  industries: {
    eyebrow: string;
    title: string;
    description: string;
    items: string[];
  };
  technology: {
    eyebrow: string;
    title: string;
    description: string;
    items: string[];
    productNote: string;
  };
  process: {
    eyebrow: string;
    title: string;
    description: string;
    steps: { title: string; description: string }[];
  };
  products: {
    eyebrow: string;
    title: string;
    description: string;
    availability: string;
    request: string;
  };
  support: {
    eyebrow: string;
    title: string;
    description: string;
    installation: string;
    maintenance: string;
    troubleshooting: string;
    amc: string;
    terms: string;
  };
  resources: {
    eyebrow: string;
    title: string;
    description: string;
    notice: string;
  };
  trust: {
    eyebrow: string;
    title: string;
    description: string;
    company: string;
    location: string;
    established: string;
    proof: string;
  };
  enquiry: {
    eyebrow: string;
    title: string;
    description: string;
    name: string;
    email: string;
    company: string;
    project: string;
    submit: string;
    emailLink: string;
    privacy: string;
    country: string;
    need: string;
    message: string;
    sending: string;
    sent: string;
    submitError: string;
    submissionDescription: string;
    submissionNote: string;
  };
  team: {
    eyebrow: string;
    title: string;
    description: string;
    roles: {
      mechanical: string;
      softwareLead: string;
      electronics: string;
      computer: string;
      civil: string;
      electrical: string;
      robotics: string;
      manager: string;
    };
  };
  innovation: {
    eyebrow: string;
    title: string;
    text: string;
    ai: string;
    iot: string;
    green: string;
  };
  contact: {
    eyebrow: string;
    title: string;
    text: string;
    button: string;
  };
  footer: {
    company: string;
    rights: string;
  };
  chat: {
    open: string;
    title: string;
    subtitle: string;
    close: string;
    placeholder: string;
    send: string;
    upload: string;
    voice: string;
    stopVoice: string;
    greeting: string;
    accessibility: string;
    language: string;
    privacyNotice: string;
    unsupportedVoice: string;
    increaseText: string;
    decreaseText: string;
    attachment: string;
    footer: string;
  };
  sections: {
    projects: string;
    projectsDescription: string;
    team: string;
    teamDescription: string;
    capabilities: string;
    capabilitiesDescription: string;
  };
  common: {
    language: string;
    learnMore: string;
    viewAll: string;
    contactUs: string;
  };
};

type PublicMessageOverrides = {
  [Section in keyof PublicMessages]?: Partial<PublicMessages[Section]>;
} & { language?: string };

const EN_MESSAGES: PublicMessages = {
  brand: {
    subtitle: "Engineering · Technology",
    meaning: "A friend for engineering ideas",
  },
  nav: {
    home: "Home",
    about: "About",
    capabilities: "Capabilities",
    solutions: "Solutions",
    projects: "Projects",
    services: "Services",
    team: "Team",
    innovation: "Innovation",
    industries: "Industries",
    technology: "Technology",
    process: "Our process",
    products: "Products",
    resources: "Resources",
    support: "Support",
    contact: "Contact",
    company: "Company",
    login: "Mitra sign in",
    menu: "Open navigation",
  },
  hero: {
    eyebrow: "MITRA · Engineering · Technology · Innovation",
    title: "Engineering ideas into real-world solutions.",
    description:
      "Mitra brings engineering and technology together to solve practical challenges.",
    explore: "Explore MITRA",
    contact: "Start a conversation",
    primary: "Explore projects",
    secondary: "Contact us",
    intelligence: "INTELLIGENCE",
    connected: "CONNECTED",
    engineered: "ENGINEERED",
  },
  language: "Languages",
  about: {
    eyebrow: "About MITRA",
    title: "Engineering with purpose.",
    text: "We bring together engineering, technology and innovation to solve practical challenges for businesses and communities.",
    missionLabel: "Our mission",
    mission: "Bring engineering and technology disciplines together to address practical needs through thoughtful, requirement-led work.",
    visionLabel: "Our vision",
    vision: "Make useful engineering and technology more accessible to businesses and communities.",
  },
  capabilities: {
    eyebrow: "What we do",
    title: "Our capabilities",
    electrical: "Electrical Engineering",
    electronics: "Electronics",
    software: "Software Engineering",
    ai: "Artificial Intelligence",
    automation: "Automation",
    robotics: "Robotics",
    agriculture: "Agriculture Technology",
    civil: "Civil Engineering",
  },
  projects: {
    eyebrow: "Selected work",
    title: "Projects & initiatives",
    running: "In progress",
    upcoming: "Coming soon",
    smartFarming: "Smart Farming",
    wildlife: "Wildlife Monitoring",
    humanAssistance: "Assistive Technology",
    remoteJob: "Remote Job System",
    engineering: "Engineering Solutions",
    robotics: "Humanoid Robotics",
    energy: "Energy Systems",
    dataCenter: "Data Center",
    notice:
      "These are engineering and research directions, not customer case studies. Verified project outcomes will be published when approved.",
    direction: "Project direction",
    focusAreas: [
      "Smart farming & connected agriculture",
      "Wildlife monitoring & community protection",
      "AI-assisted human services",
      "Remote job & digital service platforms",
      "Electrical power, control & installation",
      "Electronics, embedded systems & sensors",
      "Civil, structural & infrastructure engineering",
      "Mechanical engineering, machines & automation",
      "Software, IT & digital systems",
      "Power, energy & renewable energy research",
      "Data center engineering",
      "Robotics & humanoid systems research",
    ],
  },
  services: {
    eyebrow: "Engineering services",
    title: "From physical systems to digital products.",
    description:
      "Multidisciplinary engineering and technology services shaped around your requirements.",
    items: [
      { title: "Civil & structural", description: "Civil, structural and infrastructure engineering support." },
      { title: "Electrical & power", description: "Power, wiring, control, installation and maintenance work." },
      { title: "Electronics & embedded", description: "Circuit development, PCB design, embedded systems and sensors." },
      { title: "Mechanical & fabrication", description: "Machine design, mechanisms, fabrication and automation." },
      { title: "Automation & robotics", description: "Connected devices, robotics and practical control systems." },
      { title: "IoT & monitoring", description: "Sensor-based monitoring and connected engineering systems." },
      { title: "Software & digital systems", description: "Web platforms, software and organizational digital systems." },
      { title: "AI & data", description: "AI-assisted systems and data-informed technology concepts." },
      { title: "Energy systems", description: "Engineering support for power and energy system requirements." },
      { title: "Agriculture & specialist R&D", description: "Agriculture, livestock and wildlife-related technology projects." },
    ],
  },
  solutions: {
    eyebrow: "Solutions",
    title: "Technology that addresses real needs.",
    description:
      "Example problem areas drawn from MITRA's existing engineering and project descriptions.",
    items: [
      { title: "Observe field conditions", description: "Connect sensors and monitoring tools to help make field conditions visible." },
      { title: "Automate repeatable tasks", description: "Bring control, electronics and mechanical systems together for practical automation." },
      { title: "Connect physical and digital work", description: "Combine devices, software and data in a single engineering solution." },
      { title: "Support agricultural decisions", description: "Explore connected agriculture, livestock and wildlife-support concepts." },
      { title: "Build useful digital services", description: "Design software and AI-assisted interactions around a defined user need." },
      { title: "Improve power and control systems", description: "Apply electrical, embedded and monitoring expertise to system requirements." },
    ],
  },
  industries: {
    eyebrow: "Industries & application areas",
    title: "One team, multiple disciplines.",
    description: "Application areas represented in MITRA's existing engineering and project work.",
    items: [
      "Agriculture & livestock",
      "Wildlife & environmental monitoring",
      "Industry, machines & automation",
      "Energy & electrical systems",
      "Construction & infrastructure",
      "Software & digital technology",
      "Research & development",
    ],
  },
  technology: {
    eyebrow: "Technology",
    title: "The right tools for the requirement.",
    description:
      "MITRA's existing project descriptions cover connected devices, physical systems and software. Specific components are selected per project.",
    items: [
      "IoT & connected devices",
      "Sensors & monitoring",
      "Electronics & PCB design",
      "Embedded systems & controllers",
      "Automation & control",
      "Robotics & machine systems",
      "AI & computer vision concepts",
      "Web software & digital platforms",
      "Power & energy systems",
      "Agricultural technology",
    ],
    productNote:
      "Specific board models, sensor part numbers and performance specifications have not been verified for public publication.",
  },
  process: {
    eyebrow: "How we work",
    title: "A clear path from need to handover.",
    description:
      "A project-shaped engineering process, with scope and deliverables agreed before work begins.",
    steps: [
      { title: "Understand", description: "Discuss the requirement, users, site and constraints." },
      { title: "Design", description: "Define the system approach, components and scope." },
      { title: "Develop", description: "Build the agreed mechanical, electrical or digital solution." },
      { title: "Test", description: "Check function and fit against the agreed requirements." },
      { title: "Implement", description: "Install and integrate the solution where included in scope." },
      { title: "Commission & support", description: "Handover, commissioning and follow-up support as agreed." },
    ],
  },
  products: {
    eyebrow: "Products",
    title: "Solutions built around the problem.",
    description:
      "MITRA's published work describes project-based engineering and digital systems.",
    availability:
      "There is no verified public catalog of standardized products or product specifications yet. We will publish one when product details are ready to confirm.",
    request: "Discuss a custom requirement",
  },
  support: {
    eyebrow: "After implementation",
    title: "Support shaped around the project.",
    description:
      "Technical support is scoped with the work, site and equipment involved.",
    installation: "Installation & integration",
    maintenance: "Preventive & corrective maintenance",
    troubleshooting: "Troubleshooting & technical support",
    amc: "Annual maintenance arrangements (AMC), when agreed for the project.",
    terms:
      "Service availability, response times and AMC coverage are agreed per engagement; no standard SLA or fixed plan is advertised.",
  },
  resources: {
    eyebrow: "Resources",
    title: "Useful information, published responsibly.",
    description:
      "Technical notes, project stories and documentation should be grounded in work that is ready to share.",
    notice:
      "No public case studies, downloadable documents or news articles have been approved for this page yet.",
  },
  trust: {
    eyebrow: "About the company",
    title: "Local engineering. Practical collaboration.",
    description:
      "Mitra is an engineering and technology company based in Pokhara, Nepal.",
    company: "Mitra",
    location: "Pokhara, Nepal",
    established: "Established 2023",
    proof:
      "Certifications, customer testimonials and partner endorsements are not listed without verified publication details.",
  },
  enquiry: {
    eyebrow: "Project enquiry",
    title: "Tell us what you want to solve.",
    description:
      "Share a few details and your email app will prepare a message directly to MITRA.",
    name: "Your name",
    email: "Your email",
    company: "Organization (optional)",
    project: "What do you need help with?",
    submit: "Send enquiry",
    emailLink: "Or email us directly",
    privacy:
      "This form opens your email app. Nothing is submitted to or stored by this website.",
    country: "Country",
    need: "Type of help needed",
    message: "Tell us more about your project",
    sending: "Sending enquiry…",
    sent: "Thanks. Your enquiry has been sent to our team.",
    submitError: "We could not send your enquiry. Please try again.",
    submissionDescription:
      "Share a few details and our team will follow up about your engineering or technology needs.",
    submissionNote:
      "Your enquiry is sent to our team and stored for follow-up. Share only information needed to assess your request.",
  },
  team: {
    eyebrow: "People behind the work",
    title: "Our team",
    description: "Engineers and specialists working across technical disciplines.",
    roles: {
      mechanical: "Mechanical Engineer",
      softwareLead: "Head of Software",
      electronics: "Electronics Engineer",
      computer: "Computer Engineer",
      civil: "Civil & Structural Engineer",
      electrical: "Electrical Engineer",
      robotics: "IoT & Robotics Engineer",
      manager: "Manager",
    },
  },
  innovation: {
    eyebrow: "Built for what's next",
    title: "Innovation in action",
    text: "We combine emerging technology with engineering expertise to build solutions for a changing world.",
    ai: "Artificial intelligence",
    iot: "Connected systems",
    green: "Sustainable engineering",
  },
  contact: {
    eyebrow: "Let's work together",
    title: "Have a project in mind?",
    text: "Tell us about your engineering or technology challenge.",
    button: "Start a conversation",
  },
  footer: {
    company: "Mitra",
    rights: "All rights reserved.",
  },
  chat: {
    open: "Ask MITRA",
    title: "Ask MITRA",
    subtitle: "Engineering & technology assistant",
    close: "Close assistant",
    placeholder: "Describe your requirement...",
    send: "Send message",
    upload: "Attach a file",
    voice: "Voice input",
    stopVoice: "Stop listening",
    greeting:
      "Namaste! I’m MITRA, your engineering friend. What would you like to build or improve?",
    accessibility: "Accessibility",
    language: "Language",
    privacyNotice:
      "Messages and images are processed by MITRA’s configured AI service. If DeepSeek is enabled, they are sent to DeepSeek; avoid sharing sensitive information. Conversation history is kept in temporary server memory for up to 30 minutes; feedback is stored.",
    unsupportedVoice: "Voice input is not supported in this browser. Please type instead.",
    increaseText: "Increase text size",
    decreaseText: "Decrease text size",
    attachment: "Attached file",
    footer:
      "MITRA supports multilingual conversations and accessibility controls.",
  },
  sections: {
    projects: "Projects",
    projectsDescription:
      "Explore our engineering, technology, automation, AI, robotics and AgriTech work.",
    team: "Our Team",
    teamDescription:
      "Engineers and specialists working across multiple technical disciplines.",
    capabilities: "Capabilities",
    capabilitiesDescription:
      "Engineering, electronics, software, AI, IoT, automation, robotics, agriculture and more.",
  },
  common: {
    language: "Language",
    learnMore: "Learn more",
    viewAll: "View all",
    contactUs: "Contact us",
  },
};

const TRANSLATIONS: Partial<Record<Language, PublicMessageOverrides>> = {
  ne: {
    brand: {
      subtitle: "इन्जिनियरिङ · प्रविधि",
      meaning: "इन्जिनियरिङ विचारका लागि एक साथी",
    },
    nav: {
      home: "गृहपृष्ठ",
      about: "हाम्रो बारेमा",
      capabilities: "हाम्रा क्षमता",
      projects: "परियोजनाहरू",
      services: "सेवाहरू",
      solutions: "समाधान",
      team: "टोली",
      innovation: "नवप्रवर्तन",
      industries: "उद्योग",
      technology: "प्रविधि",
      process: "कार्यविधि",
      products: "उत्पादन",
      resources: "स्रोत सामग्री",
      support: "सहयोग",
      contact: "सम्पर्क",
      company: "कम्पनी",
      login: "Mitra मा प्रवेश",
      menu: "नेभिगेसन खोल्नुहोस्",
    },
    hero: {
      eyebrow: "MITRA · इन्जिनियरिङ · प्रविधि · नवप्रवर्तन",
      title: "विचारलाई वास्तविक समाधानमा रूपान्तरण गर्दै।",
      description:
        "MITRA भनेको मित्र वा साथी हो—इन्जिनियरिङ तथा प्रविधिका उपयोगी समाधानका लागि सँगै काम गर्ने टोली।",
      explore: "MITRA हेर्नुहोस्",
      contact: "सम्पर्क सुरु गर्नुहोस्",
      primary: "परियोजनाहरू हेर्नुहोस्",
      secondary: "सम्पर्क गर्नुहोस्",
      intelligence: "कृत्रिम बुद्धिमत्ता",
      connected: "जडित प्रणाली",
      engineered: "इन्जिनियरिङबाट निर्मित",
    },
    language: "भाषा",
    about: {
      eyebrow: "MITRA परिचय",
      title: "उद्देश्यसहितको इन्जिनियरिङ।",
      text: "व्यवसाय र समुदायका वास्तविक चुनौती समाधान गर्न हामी इन्जिनियरिङ, प्रविधि र नवप्रवर्तनलाई एकसाथ ल्याउँछौँ।",
      missionLabel: "हाम्रो उद्देश्य",
      mission: "व्यावहारिक आवश्यकतामा सोचविचारपूर्ण र आवश्यकतामा आधारित काममार्फत इन्जिनियरिङ तथा प्रविधिका विधालाई एकसाथ ल्याउने।",
      visionLabel: "हाम्रो दृष्टि",
      vision: "व्यवसाय तथा समुदायका लागि उपयोगी इन्जिनियरिङ र प्रविधिलाई अझ पहुँचयोग्य बनाउने।",
    },
    capabilities: {
      eyebrow: "हामी के गर्छौँ",
      title: "हाम्रा क्षमता",
      electrical: "विद्युत् इन्जिनियरिङ",
      electronics: "इलेक्ट्रोनिक्स",
      software: "सफ्टवेयर इन्जिनियरिङ",
      ai: "कृत्रिम बुद्धिमत्ता",
      automation: "स्वचालन",
      robotics: "रोबोटिक्स",
      agriculture: "कृषि प्रविधि",
      civil: "सिभिल इन्जिनियरिङ",
    },
    projects: {
      eyebrow: "छानिएका काम",
      title: "परियोजना तथा पहल",
      running: "कार्यरत",
      upcoming: "आगामी",
      smartFarming: "स्मार्ट कृषि",
      wildlife: "वन्यजन्तु अनुगमन",
      humanAssistance: "सहायक प्रविधि",
      remoteJob: "दूरस्थ रोजगार प्रणाली",
      engineering: "इन्जिनियरिङ समाधान",
      robotics: "मानवरूपी रोबोटिक्स",
      energy: "ऊर्जा प्रणाली",
      dataCenter: "डाटा केन्द्र",
      notice:
        "यी MITRA का इन्जिनियरिङ तथा अनुसन्धानका दिशा हुन्, ग्राहकका केस स्टडी होइनन्। प्रमाणित नतिजा स्वीकृत भएपछि मात्र प्रकाशित गरिनेछ।",
      direction: "परियोजनाको दिशा",
      focusAreas: [
        "स्मार्ट कृषि तथा जडित खेती",
        "वन्यजन्तु अनुगमन तथा समुदाय संरक्षण",
        "कृत्रिम बुद्धिमत्तामा आधारित मानव सेवा",
        "दूरस्थ रोजगार तथा डिजिटल सेवा प्लेटफर्म",
        "विद्युत् शक्ति, नियन्त्रण तथा जडान",
        "इलेक्ट्रोनिक्स, एम्बेडेड प्रणाली तथा सेन्सर",
        "सिभिल, संरचना तथा पूर्वाधार इन्जिनियरिङ",
        "यान्त्रिक इन्जिनियरिङ, मेसिन तथा स्वचालन",
        "सफ्टवेयर, IT तथा डिजिटल प्रणाली",
        "शक्ति, ऊर्जा तथा नवीकरणीय ऊर्जा अनुसन्धान",
        "डाटा केन्द्र इन्जिनियरिङ",
        "रोबोटिक्स तथा मानवाकार प्रणाली अनुसन्धान",
      ],
    },
    services: {
      eyebrow: "इन्जिनियरिङ सेवा",
      title: "भौतिक प्रणालीदेखि डिजिटल उत्पादनसम्म।",
      description:
        "तपाईंको आवश्यकताअनुसार बहुविषयक इन्जिनियरिङ तथा प्रविधि सेवा।",
      items: [
        { title: "सिभिल तथा संरचना", description: "सिभिल, संरचनात्मक तथा पूर्वाधार इन्जिनियरिङ सहयोग।" },
        { title: "विद्युत् तथा शक्ति", description: "विद्युत् शक्ति, वायरिङ, नियन्त्रण, जडान तथा मर्मत कार्य।" },
        { title: "इलेक्ट्रोनिक्स तथा एम्बेडेड", description: "सर्किट विकास, PCB डिजाइन, एम्बेडेड प्रणाली तथा सेन्सर।" },
        { title: "यान्त्रिक तथा निर्माण", description: "मेसिन डिजाइन, संयन्त्र, निर्माण तथा स्वचालन।" },
        { title: "स्वचालन तथा रोबोटिक्स", description: "जडित उपकरण, रोबोटिक्स तथा व्यावहारिक नियन्त्रण प्रणाली।" },
        { title: "IoT तथा अनुगमन", description: "सेन्सरमा आधारित अनुगमन तथा जडित इन्जिनियरिङ प्रणाली।" },
        { title: "सफ्टवेयर तथा डिजिटल प्रणाली", description: "वेब प्लेटफर्म, सफ्टवेयर तथा संस्थागत डिजिटल प्रणाली।" },
        { title: "AI तथा डाटा", description: "AI-सहायित प्रणाली तथा डाटामा आधारित प्रविधि अवधारणा।" },
        { title: "ऊर्जा प्रणाली", description: "विद्युत् तथा ऊर्जा प्रणालीका आवश्यकतामा इन्जिनियरिङ सहयोग।" },
        { title: "कृषि तथा विशेषज्ञ अनुसन्धान", description: "कृषि, पशुपालन तथा वन्यजन्तुसम्बन्धी प्रविधि परियोजना।" },
      ],
    },
    solutions: {
      eyebrow: "समाधान",
      title: "वास्तविक आवश्यकताका लागि प्रविधि।",
      description:
        "MITRA का विद्यमान इन्जिनियरिङ तथा परियोजना विवरणबाट लिइएका सम्भावित समस्या क्षेत्र।",
      items: [
        { title: "खेतको अवस्था बुझ्नुहोस्", description: "सेन्सर र अनुगमन उपकरण जोडेर खेतको अवस्थालाई बुझ्न सजिलो बनाउनुहोस्।" },
        { title: "दोहोरिने काम स्वचालित गर्नुहोस्", description: "व्यावहारिक स्वचालनका लागि नियन्त्रण, इलेक्ट्रोनिक्स र यान्त्रिक प्रणाली जोड्नुहोस्।" },
        { title: "भौतिक र डिजिटल काम जोड्नुहोस्", description: "उपकरण, सफ्टवेयर र डाटालाई एउटै इन्जिनियरिङ समाधानमा जोड्नुहोस्।" },
        { title: "कृषिसम्बन्धी निर्णयमा सहयोग गर्नुहोस्", description: "जडित कृषि, पशुपालन तथा वन्यजन्तु सहयोगका अवधारणा अन्वेषण गर्नुहोस्।" },
        { title: "उपयोगी डिजिटल सेवा बनाउनुहोस्", description: "स्पष्ट प्रयोगकर्ता आवश्यकताअनुसार सफ्टवेयर तथा AI-सहायित अन्तरक्रिया डिजाइन गर्नुहोस्।" },
        { title: "शक्ति तथा नियन्त्रण प्रणाली सुधार्नुहोस्", description: "प्रणालीका आवश्यकतामा विद्युत्, एम्बेडेड तथा अनुगमन सीप लागू गर्नुहोस्।" },
      ],
    },
    industries: {
      eyebrow: "उद्योग तथा प्रयोग क्षेत्र",
      title: "एक टोली, धेरै विधा।",
      description: "MITRA का विद्यमान इन्जिनियरिङ तथा परियोजना कार्यमा समेटिएका प्रयोग क्षेत्र।",
      items: [
        "कृषि तथा पशुपालन",
        "वन्यजन्तु तथा वातावरणीय अनुगमन",
        "उद्योग, मेसिन तथा स्वचालन",
        "ऊर्जा तथा विद्युत् प्रणाली",
        "निर्माण तथा पूर्वाधार",
        "सफ्टवेयर तथा डिजिटल प्रविधि",
        "अनुसन्धान तथा विकास",
      ],
    },
    technology: {
      eyebrow: "प्रविधि",
      title: "आवश्यकताअनुसार सही उपकरण।",
      description:
        "MITRA का विद्यमान परियोजना विवरणमा जडित उपकरण, भौतिक प्रणाली तथा सफ्टवेयर समेटिएका छन्। विशिष्ट अवयव परियोजनाअनुसार छानिन्छन्।",
      items: [
        "IoT तथा जडित उपकरण",
        "सेन्सर तथा अनुगमन",
        "इलेक्ट्रोनिक्स तथा PCB डिजाइन",
        "एम्बेडेड प्रणाली तथा कन्ट्रोलर",
        "स्वचालन तथा नियन्त्रण",
        "रोबोटिक्स तथा मेसिन प्रणाली",
        "AI तथा कम्प्युटर भिजन अवधारणा",
        "वेब सफ्टवेयर तथा डिजिटल प्लेटफर्म",
        "शक्ति तथा ऊर्जा प्रणाली",
        "कृषि प्रविधि",
      ],
      productNote:
        "विशिष्ट बोर्ड मोडेल, सेन्सर पार्ट नम्बर तथा कार्यसम्पादन विवरण सार्वजनिक प्रकाशनका लागि पुष्टि भएका छैनन्।",
    },
    process: {
      eyebrow: "हाम्रो कार्यविधि",
      title: "आवश्यकतादेखि हस्तान्तरणसम्मको स्पष्ट बाटो।",
      description: "काम सुरु हुनुअघि दायरा र उपलब्धि सहमत गरेर परियोजनाअनुसार अघि बढ्ने इन्जिनियरिङ प्रक्रिया।",
      steps: [
        { title: "बुझ्ने", description: "आवश्यकता, प्रयोगकर्ता, स्थान तथा सीमाबारे छलफल गर्ने।" },
        { title: "डिजाइन", description: "प्रणालीको तरिका, अवयव तथा दायरा परिभाषित गर्ने।" },
        { title: "विकास", description: "सहमत यान्त्रिक, विद्युत् वा डिजिटल समाधान बनाउने।" },
        { title: "परीक्षण", description: "सहमत आवश्यकताअनुसार कार्य तथा उपयुक्तता जाँच्ने।" },
        { title: "कार्यान्वयन", description: "दायरामा समावेश भए समाधान जडान तथा एकीकरण गर्ने।" },
        { title: "कमिसन तथा सहयोग", description: "सहमतिअनुसार हस्तान्तरण, कमिसन तथा अनुगमन सहयोग दिने।" },
      ],
    },
    products: {
      eyebrow: "उत्पादन",
      title: "समस्याअनुसार तयार समाधान।",
      description: "MITRA का प्रकाशित विवरणमा परियोजनामा आधारित इन्जिनियरिङ तथा डिजिटल प्रणाली समेटिएका छन्।",
      availability:
        "अहिले मानकीकृत उत्पादन वा त्यसका विशिष्ट विवरणको प्रमाणित सार्वजनिक सूची उपलब्ध छैन। विवरण पुष्टि भएपछि प्रकाशित गरिनेछ।",
      request: "आफ्नो आवश्यकता छलफल गर्नुहोस्",
    },
    support: {
      eyebrow: "कार्यान्वयनपछि",
      title: "परियोजनाअनुसार प्राविधिक सहयोग।",
      description: "सम्बन्धित काम, स्थान तथा उपकरणअनुसार प्राविधिक सहयोगको दायरा तय गरिन्छ।",
      installation: "जडान तथा एकीकरण",
      maintenance: "निवारक तथा सुधारात्मक मर्मत",
      troubleshooting: "समस्या पहिचान तथा प्राविधिक सहयोग",
      amc: "परियोजनाका लागि सहमति भए वार्षिक मर्मत व्यवस्था (AMC)।",
      terms:
        "सेवा उपलब्धता, प्रतिक्रिया समय तथा AMC दायरा प्रत्येक सम्झौतामा तय हुन्छ; कुनै मानक SLA वा निश्चित योजना घोषणा गरिएको छैन।",
    },
    resources: {
      eyebrow: "स्रोत सामग्री",
      title: "उपयोगी जानकारी, जिम्मेवारीपूर्वक प्रकाशित।",
      description: "प्राविधिक टिपोट, परियोजना कथा तथा कागजात साझा गर्न तयार काममै आधारित हुनुपर्छ।",
      notice:
        "अहिलेसम्म यस पृष्ठका लागि सार्वजनिक केस स्टडी, डाउनलोड गर्न मिल्ने कागजात वा समाचार स्वीकृत भएका छैनन्।",
    },
    trust: {
      eyebrow: "कम्पनी परिचय",
      title: "स्थानीय इन्जिनियरिङ। व्यावहारिक सहकार्य।",
      description: "MITRA पोखरामा आधारित इन्जिनियरिङ तथा प्रविधि ब्रान्ड हो।",
      company: "Mitra",
      location: "पोखरा, नेपाल",
      established: "स्थापना: सन् २०२३",
      proof:
        "प्रमाणित प्रकाशन विवरण नभएसम्म प्रमाणीकरण, ग्राहक प्रतिक्रिया तथा साझेदारको समर्थन सूचीमा राखिँदैन।",
    },
    enquiry: {
      eyebrow: "परियोजनाबारे सोधपुछ",
      title: "तपाईं के समाधान गर्न चाहनुहुन्छ?",
      description:
        "केही विवरण लेख्नुहोस्; तपाईंको इमेल एपले MITRA लाई पठाउन सन्देश तयार गर्नेछ।",
      name: "तपाईंको नाम",
      email: "तपाईंको इमेल",
      company: "संस्था (ऐच्छिक)",
      project: "तपाईंलाई के सहयोग चाहिन्छ?",
      submit: "सोधपुछ पठाउनुहोस्",
      emailLink: "वा सिधै इमेल गर्नुहोस्",
      privacy:
        "यो फारमले तपाईंको इमेल एप खोल्छ। यस वेबसाइटले जानकारी पठाउँदैन वा सुरक्षित गर्दैन।",
      country: "देश",
      need: "कस्तो सहयोग चाहिन्छ",
      message: "परियोजनाबारे थप जानकारी दिनुहोस्",
      sending: "सोधपुछ पठाउँदै…",
      sent: "धन्यवाद। तपाईंको सोधपुछ हाम्रो टोलीलाई पठाइएको छ।",
      submitError: "सोधपुछ पठाउन सकिएन। कृपया फेरि प्रयास गर्नुहोस्।",
      submissionDescription:
        "आफ्नो इन्जिनियरिङ वा प्रविधिसम्बन्धी आवश्यकताबारे केही विवरण दिनुहोस्; हाम्रो टोलीले सम्पर्क गर्नेछ।",
      submissionNote:
        "तपाईंको सोधपुछ टोलीलाई पठाइनेछ र पछि सम्पर्क गर्न सुरक्षित राखिनेछ। अनुरोध बुझ्न आवश्यक जानकारी मात्र साझा गर्नुहोस्।",
    },
    team: {
      eyebrow: "कामका पछाडि रहेका मानिस",
      title: "हाम्रो टोली",
      description: "विभिन्न प्राविधिक क्षेत्रमा काम गर्ने इन्जिनियर तथा विशेषज्ञहरू।",
      roles: {
        mechanical: "यान्त्रिक इन्जिनियर",
        softwareLead: "सफ्टवेयर प्रमुख",
        electronics: "इलेक्ट्रोनिक्स इन्जिनियर",
        computer: "कम्प्युटर इन्जिनियर",
        civil: "सिभिल तथा संरचना इन्जिनियर",
        electrical: "विद्युत् इन्जिनियर",
        robotics: "वस्तुहरूको इन्टरनेट तथा रोबोटिक्स इन्जिनियर",
        manager: "व्यवस्थापक",
      },
    },
    innovation: {
      eyebrow: "भोलिका लागि निर्माण",
      title: "नवप्रवर्तनलाई व्यवहारमा",
      text: "परिवर्तनशील संसारका लागि समाधान बनाउन हामी नयाँ प्रविधिलाई इन्जिनियरिङ अनुभवसँग जोड्छौँ।",
      ai: "कृत्रिम बुद्धिमत्ता",
      iot: "जडित प्रणाली",
      green: "दिगो इन्जिनियरिङ",
    },
    contact: {
      eyebrow: "सँगै काम गरौँ",
      title: "तपाईंसँग कुनै परियोजना छ?",
      text: "तपाईंको इन्जिनियरिङ वा प्रविधिसम्बन्धी चुनौतीबारे हामीलाई बताउनुहोस्।",
      button: "कुराकानी सुरु गर्नुहोस्",
    },
    footer: {
      company: "Mitra",
      rights: "सर्वाधिकार सुरक्षित।",
    },
    chat: {
      open: "MITRA लाई सोध्नुहोस्",
      title: "MITRA लाई सोध्नुहोस्",
      subtitle: "इन्जिनियरिङ तथा प्रविधि सहायक",
      close: "सहायक बन्द गर्नुहोस्",
      placeholder: "आफ्नो आवश्यकता लेख्नुहोस्...",
      send: "सन्देश पठाउनुहोस्",
      upload: "फाइल संलग्न गर्नुहोस्",
      voice: "आवाजबाट लेख्नुहोस्",
      stopVoice: "सुन्न बन्द गर्नुहोस्",
      greeting:
        "नमस्ते! म MITRA—तपाईंको इन्जिनियरिङ साथी हुँ। तपाईं के बनाउन वा सुधार गर्न चाहनुहुन्छ?",
      accessibility: "पहुँचयोग्यता",
      language: "भाषा",
      privacyNotice:
        "जवाफ तयार गर्न सन्देश र तस्बिर MITRA को कन्फिगर गरिएको AI सेवाले प्रशोधन गर्छ। DeepSeek सक्रिय भएमा ती DeepSeek मा पठाइन्छन्; संवेदनशील जानकारी नपठाउनुहोस्। कुराकानीको इतिहास सर्भरको अस्थायी मेमोरीमा बढीमा ३० मिनेट रहन्छ; प्रतिक्रिया सुरक्षित गरिन्छ।",
      unsupportedVoice:
        "यो ब्राउजरमा आवाजबाट लेख्ने सुविधा उपलब्ध छैन। कृपया टाइप गर्नुहोस्।",
      increaseText: "अक्षरको आकार बढाउनुहोस्",
      decreaseText: "अक्षरको आकार घटाउनुहोस्",
      attachment: "संलग्न फाइल",
      footer: "नेपालीमा संवाद गर्नुहोस् र पहुँचयोग्यता सुविधा प्रयोग गर्नुहोस्।",
    },
    sections: {
      projects: "परियोजनाहरू",
      projectsDescription:
        "हाम्रा इन्जिनियरिङ, प्रविधि, स्वचालन, AI, रोबोटिक्स र AgriTech परियोजनाहरू हेर्नुहोस्।",
      team: "हाम्रो टोली",
      teamDescription:
        "विभिन्न प्राविधिक क्षेत्रमा काम गर्ने इन्जिनियर तथा विशेषज्ञहरू।",
      capabilities: "हाम्रा क्षमता",
      capabilitiesDescription:
        "इन्जिनियरिङ, इलेक्ट्रोनिक्स, सफ्टवेयर, AI, IoT, स्वचालन, रोबोटिक्स, कृषि तथा अन्य समाधानहरू।",
    },
    common: {
      language: "भाषा",
      learnMore: "थप जान्नुहोस्",
      viewAll: "सबै हेर्नुहोस्",
      contactUs: "सम्पर्क गर्नुहोस्",
    },
  },
  zh: {
    nav: {
      home: "首页",
      about: "关于我们",
      projects: "项目",
      services: "服务",
      team: "团队",
      contact: "联系我们",
      company: "公司",
    },
    hero: {
      eyebrow: "MITRA · 工程 · 科技 · 创新",
      title: "将工程理念转化为现实解决方案。",
      description:
        "MITRA 是面向客户的工程与科技品牌。",
      explore: "探索 MITRA",
      contact: "开始交流",
    },
  },
  ja: {
    nav: {
      home: "ホーム",
      about: "会社概要",
      projects: "プロジェクト",
      services: "サービス",
      team: "チーム",
      contact: "お問い合わせ",
      company: "会社",
    },
    hero: {
      eyebrow: "MITRA · エンジニアリング · テクノロジー · イノベーション",
      title: "アイデアを現実のソリューションへ。",
      description:
        "MITRA はお客様向けのエンジニアリング・テクノロジーブランドです。",
      explore: "MITRAを見る",
      contact: "お問い合わせ",
    },
  },
  ko: {
    nav: {
      home: "홈",
      about: "회사 소개",
      projects: "프로젝트",
      services: "서비스",
      team: "팀",
      contact: "문의",
      company: "회사",
    },
    hero: {
      eyebrow: "MITRA · 엔지니어링 · 기술 · 혁신",
      title: "아이디어를 현실의 솔루션으로 만듭니다.",
      description:
        "MITRA는 고객 중심의 엔지니어링 및 기술 브랜드입니다.",
      explore: "MITRA 살펴보기",
      contact: "상담 시작",
    },
  },
  ru: {
    nav: {
      home: "Главная",
      about: "О нас",
      projects: "Проекты",
      services: "Услуги",
      team: "Команда",
      contact: "Контакты",
      company: "Компания",
    },
    hero: {
      eyebrow: "MITRA · Инженерия · Технологии · Инновации",
      title: "Превращаем инженерные идеи в реальные решения.",
      description:
        "MITRA — клиентский инженерно-технологический бренд.",
      explore: "Исследовать MITRA",
      contact: "Начать разговор",
    },
  },
  de: {
    nav: {
      home: "Startseite",
      about: "Über uns",
      projects: "Projekte",
      services: "Leistungen",
      team: "Team",
      contact: "Kontakt",
      company: "Unternehmen",
    },
    hero: {
      eyebrow: "MITRA · Engineering · Technologie · Innovation",
      title: "Ingenieurideen in reale Lösungen verwandeln.",
      description:
        "MITRA ist eine kundenorientierte Marke für Technologie und Engineering.",
      explore: "MITRA entdecken",
      contact: "Gespräch starten",
    },
  },
  fr: {
    nav: {
      home: "Accueil",
      about: "À propos",
      projects: "Projets",
      services: "Services",
      team: "Équipe",
      contact: "Contact",
      company: "Entreprise",
    },
    hero: {
      eyebrow: "MITRA · Ingénierie · Technologie · Innovation",
      title: "Transformer les idées d'ingénierie en solutions réelles.",
      description:
        "MITRA est une marque de technologie et d'ingénierie destinée aux clients.",
      explore: "Découvrir MITRA",
      contact: "Commencer une conversation",
    },
  },
  es: {
    nav: {
      home: "Inicio",
      about: "Nosotros",
      projects: "Proyectos",
      services: "Servicios",
      team: "Equipo",
      contact: "Contacto",
      company: "Empresa",
    },
    hero: {
      eyebrow: "MITRA · Ingeniería · Tecnología · Innovación",
      title: "Convertimos ideas de ingeniería en soluciones reales.",
      description:
        "MITRA es una marca de ingeniería y tecnología orientada al cliente.",
      explore: "Explorar MITRA",
      contact: "Iniciar conversación",
    },
  },
  it: {
    nav: {
      home: "Home",
      about: "Chi siamo",
      projects: "Progetti",
      services: "Servizi",
      team: "Team",
      contact: "Contatti",
      company: "Azienda",
    },
    hero: {
      eyebrow: "MITRA · Ingegneria · Tecnologia · Innovazione",
      title: "Trasformiamo le idee ingegneristiche in soluzioni reali.",
      description:
        "MITRA è un marchio di ingegneria e tecnologia rivolto ai clienti.",
      explore: "Scopri MITRA",
      contact: "Inizia una conversazione",
    },
  },
  pt: {
    nav: {
      home: "Início",
      about: "Sobre nós",
      projects: "Projetos",
      services: "Serviços",
      team: "Equipe",
      contact: "Contato",
      company: "Empresa",
    },
    hero: {
      eyebrow: "MITRA · Engenharia · Tecnologia · Inovação",
      title: "Transformando ideias de engenharia em soluções reais.",
      description:
        "MITRA é uma marca de engenharia e tecnologia voltada para clientes.",
      explore: "Explorar MITRA",
      contact: "Iniciar conversa",
    },
  },
  ar: {
    nav: {
      home: "الرئيسية",
      about: "من نحن",
      projects: "المشاريع",
      services: "الخدمات",
      team: "الفريق",
      contact: "اتصل بنا",
      company: "الشركة",
    },
    hero: {
      eyebrow: "MITRA · الهندسة · التكنولوجيا · الابتكار",
      title: "نحوّل الأفكار الهندسية إلى حلول واقعية.",
      description:
        "MITRA علامة هندسية وتقنية موجهة للعملاء.",
      explore: "استكشف MITRA",
      contact: "ابدأ محادثة",
    },
  },
  hi: {
    nav: {
      home: "होम",
      about: "हमारे बारे में",
      projects: "परियोजनाएँ",
      services: "सेवाएँ",
      team: "टीम",
      contact: "संपर्क",
      company: "कंपनी",
    },
    hero: {
      eyebrow: "MITRA · इंजीनियरिंग · टेक्नोलॉजी · इनोवेशन",
      title: "इंजीनियरिंग विचारों को वास्तविक समाधानों में बदलना।",
      description:
        "MITRA ग्राहकों के लिए इंजीनियरिंग और तकनीक का ब्रांड है।",
      explore: "MITRA देखें",
      contact: "बातचीत शुरू करें",
    },
  },
};

function mergeMessages(
  base: PublicMessages,
  translation?: PublicMessageOverrides,
): PublicMessages {
  return {
    nav: {
      ...base.nav,
      ...(translation?.nav ?? {}),
    },
    brand: {
      ...base.brand,
      ...(translation?.brand ?? {}),
    },
    hero: {
      ...base.hero,
      ...(translation?.hero ?? {}),
    },
    language: translation?.language ?? base.language,
    about: {
      ...base.about,
      ...(translation?.about ?? {}),
    },
    capabilities: {
      ...base.capabilities,
      ...(translation?.capabilities ?? {}),
    },
    projects: {
      ...base.projects,
      ...(translation?.projects ?? {}),
    },
    services: {
      ...base.services,
      ...(translation?.services ?? {}),
    },
    solutions: {
      ...base.solutions,
      ...(translation?.solutions ?? {}),
    },
    industries: {
      ...base.industries,
      ...(translation?.industries ?? {}),
    },
    technology: {
      ...base.technology,
      ...(translation?.technology ?? {}),
    },
    process: {
      ...base.process,
      ...(translation?.process ?? {}),
    },
    products: {
      ...base.products,
      ...(translation?.products ?? {}),
    },
    support: {
      ...base.support,
      ...(translation?.support ?? {}),
    },
    resources: {
      ...base.resources,
      ...(translation?.resources ?? {}),
    },
    trust: {
      ...base.trust,
      ...(translation?.trust ?? {}),
    },
    enquiry: {
      ...base.enquiry,
      ...(translation?.enquiry ?? {}),
    },
    team: {
      ...base.team,
      ...(translation?.team ?? {}),
    },
    innovation: {
      ...base.innovation,
      ...(translation?.innovation ?? {}),
    },
    contact: {
      ...base.contact,
      ...(translation?.contact ?? {}),
    },
    footer: {
      ...base.footer,
      ...(translation?.footer ?? {}),
    },
    chat: {
      ...base.chat,
      ...(translation?.chat ?? {}),
    },
    sections: {
      ...base.sections,
      ...(translation?.sections ?? {}),
    },
    common: {
      ...base.common,
      ...(translation?.common ?? {}),
    },
  };
}

export const MESSAGES: Record<Language, PublicMessages> =
  Object.fromEntries(
    SUPPORTED_LANGUAGES.map((language) => [
      language,
      mergeMessages(
        EN_MESSAGES,
        language === "en"
          ? undefined
          : {
              ...TRANSLATIONS[language],
              ...(language === "ne" ? {} : PUBLIC_TRANSLATIONS[language]),
            },
      ),
    ]),
  ) as Record<Language, PublicMessages>;
