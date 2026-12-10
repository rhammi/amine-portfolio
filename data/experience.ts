export type ExperienceItem = {
  slug: string;
  company: string;
  companyUrl: string;
  logo?: string;
  location: string;
  dates: string;
  title: string;
  sector: string;
  summary: string;
  highlights: string[];
  methods: string[];
  linkedProjects: { label: string; href: string }[];
  heroImage?: string;
  imageCaption?: string;
};

export const experience: ExperienceItem[] = [
  {
    slug: "imperial-oil-reliability-2026",
    company: "Imperial Oil / ExxonMobil",
    companyUrl: "https://www.imperialoil.ca/",
    location: "Calgary / Kearl Oil Sands, Alberta, Canada",
    dates: "May 2026 – Present",
    title: "Reliability & Maintenance Engineering Associate · 12-month student placement",
    sector: "Mining · Heavy mobile equipment",
    summary: "Turning heavy-equipment failure histories into maintenance decisions through multidisciplinary investigations, reliability-centred maintenance and fleet analytics. Action plans helped reduce repeat failures by 24% on selected systems; RCM reviews identified 350+ preventive-maintenance changes and $420,000 in potential annual efficiencies.",
    highlights: [
      "Led multidisciplinary bad-actor investigations using Jackknife and Pareto analysis, FMECA, fault tree analysis and field evidence. Resulting action plans helped cut repeat failures by 24% on selected systems.",
      "Reviewed preventive-maintenance task effectiveness, intervals and failure consequences using RCM. Recommended 350+ task changes and identified $420,000 in potential annual efficiencies.",
      "Analysed 297,000+ SAP PM work orders, 6.17 million downtime events and $2.16 billion in historical maintenance spend to develop fleet asset strategies and rank failures and losses by risk.",
      "Applied Weibull maximum likelihood estimation to censored life data and replacement histories to assess failure behaviour, estimate characteristic and B10/B50 life, and justify maintenance intervals.",
      "Linked operating, health, inspection and maintenance data across 83 haul trucks to assess fatigue and abnormal loading and inform redesign, warranty recovery and condition-based inspections.",
      "Compared repair, replacement, redesign and make-or-buy options using life-cycle cost and value analysis, accounting for failure risk, remaining life, labour, spares, capital and production losses.",
      "Automated SAP PM, Databricks and Power BI dashboards for availability, MTBF, MTTR, maintenance costs, repeat failures and corrective-action effectiveness.",
      "Facilitated A3 Kaizen workshops with maintenance, operations and technical teams to standardise failure reporting and improve maintenance-data quality.",
    ],
    methods: ["SAP PM", "RCM", "FMEA/FMECA", "Weibull MLE", "Python / PySpark", "Databricks", "Power BI", "JMP Pro"],
    linkedProjects: [
      { label: "SAP notifications to life data", href: "/projects/maintenance-item-life-data-pipeline" },
      { label: "Dozer fleet RCM", href: "/projects/dozer-fleet-rcm" },
      { label: "Data standardisation", href: "/projects/maintenance-data-standardisation" },
      { label: "Component life economics", href: "/projects/component-life-economics" },
      { label: "OEM support assessment", href: "/projects/oem-support-assessment" },
    ],
  },
  {
    slug: "valero-energy-2025",
    company: "Valero Energy",
    companyUrl: "https://www.valero.com/",
    logo: "/logos/valero.png",
    location: "Montréal-Est Terminal, Quebec, Canada",
    dates: "May – Aug 2025",
    title: "Mechanical Engineering Intern, Reliability · Four-month student placement",
    sector: "Oil & gas · Terminal operations",
    summary: "Investigated pump, seal and motor-operated valve failures at an operating fuel terminal, combining field evidence, hydraulic calculations and OEM input. Developed practical equipment and hazardous-service modifications supported by life-cycle comparisons, controlled MOC documentation and commissioning checks.",
    highlights: [
      "Investigated pump, mechanical-seal and motor-operated valve failures using work histories, field inspections, hydraulic calculations and OEM input. Identified corrective actions for cavitation, contamination, misalignment and poor operating conditions.",
      "Compared pump replacement and redesign using net positive suction head (NPSH), system resistance curves, hydraulic performance, material compatibility and life-cycle costs.",
      "Standardised pump and valve assemblies using SAP PM asset hierarchies, OEM data and bills of materials. Assessed component interchangeability and obsolescence to reduce procurement risk.",
      "Designed hazardous-service drainage and filtration changes for containment, access and maintainability. Supported Management of Change through P&ID updates, specifications, risk assessments, commissioning procedures and post-installation checks.",
    ],
    methods: ["Failure analysis", "Hydraulic calculations / NPSH", "Life-cycle cost", "P&IDs", "MOC", "Commissioning", "SAP PM / BOMs", "Field verification"],
    linkedProjects: [{ label: "Fuel-terminal brownfield modifications", href: "/projects/terminal-brownfield-modifications" }],
    heroImage: "/experience/valero/terminal.jpg",
    imageCaption: "Publicly available terminal-context image; not project evidence.",
  },
  {
    slug: "kruger-wayagamack-2024",
    company: "Kruger (Wayagamack)",
    companyUrl: "https://www.kruger.com/",
    logo: "/logos/kruger.png",
    location: "Trois-Rivières, Quebec, Canada",
    dates: "May – Aug 2024",
    title: "Mechanical Engineering Intern, Reliability · Four-month student placement",
    sector: "Pulp & paper · Process equipment",
    summary: "Improved preventive and condition-based maintenance for paper-mill rotating equipment using failure mechanisms, inspection data and 9,000+ roller and bearing records. Weekly condition reviews and corrective-action follow-up helped reduce overdue actions by 20% on monitored equipment.",
    highlights: [
      "Optimised preventive and predictive maintenance for rotating equipment, reviewing lubrication routes, inspection frequencies and task coverage against asset criticality and failure mechanisms.",
      "Built a condition-based maintenance programme using vibration, lubrication, thermography and equipment history to detect bearing wear, misalignment, imbalance and lubrication faults earlier.",
      "Modelled 9,000+ roller and bearing records to identify premature failures, estimate remaining life and establish risk-based replacement intervals.",
      "Supported Root Cause Failure Analysis on bearings, rollers, belt drives and lubrication systems, translating findings into revised maintenance standards and corrective actions.",
      "Compiled a condition-monitoring dashboard and facilitated weekly operations and maintenance reviews. Follow-up helped cut overdue corrective actions by 20% on monitored equipment.",
    ],
    methods: ["Condition-based maintenance", "Vibration / thermography", "Lubrication", "RCFA", "Risk-based replacement", "Excel", "Spartakus CMMS"],
    linkedProjects: [{ label: "CBM and PM route improvement", href: "/projects/cbm-pm-route-improvement" }],
    heroImage: "/experience/kruger/mill.jpg",
    imageCaption: "Publicly available mill-context image; not project evidence.",
  },
  {
    slug: "rio-tinto-tdp-2023",
    company: "Rio Tinto (Steelworks)",
    companyUrl: "https://www.riotinto.com/",
    logo: "/logos/rio-tinto.png",
    location: "Sorel-Tracy, Quebec, Canada",
    dates: "May – Aug 2023",
    title: "Mechanical Engineering Intern, Reliability · Four-month student placement",
    sector: "Metallurgy · Plant engineering",
    summary: "Combined criticality assessment, FMECA and reliability-centred maintenance with mechanical design and field verification in a steelworks environment. Used equipment condition and live process data to inform shutdown scope, repair priorities and practical reliability improvements.",
    highlights: [
      "Applied criticality analysis and FMECA to prioritise conveyors, pumps and material-handling equipment by safety, environmental, production and repair-cost consequences.",
      "Developed and refined RCM strategies for critical conveyors, covering inspection intervals, lubrication, component degradation and condition monitoring.",
      "Supported mechanical breakdown, overheating and fire investigations through evidence collection, failure analysis and multidisciplinary corrective actions.",
      "Built live OSIsoft PI dashboards with operating envelopes and abnormal-condition indicators to inform shutdown scope, repair priorities and deferrals.",
      "Designed guarding, piping and mechanical modifications in SolidWorks and AutoCAD, using engineering calculations and field verification to improve reliability and maintainability.",
    ],
    methods: ["Criticality / FMECA", "RCM", "OSIsoft PI", "Failure analysis", "SolidWorks", "AutoCAD", "Mechanical calculations", "Field verification"],
    linkedProjects: [{ label: "Mechanical modifications and field verification", href: "/projects/mechanical-modifications-field-verification" }],
    heroImage: "/experience/rio-tinto/plant.jpg",
    imageCaption: "Publicly available industrial-context image; not project evidence.",
  },
  {
    slug: "soucy-maintenance-2022",
    company: "Soucy International",
    companyUrl: "https://www.soucy-group.com/en",
    logo: "/logos/soucy.png",
    location: "Drummondville, Quebec, Canada",
    dates: "May – Aug 2022",
    title: "Mechanical Engineering Intern, Maintenance · Four-month student placement",
    sector: "Manufacturing · Production equipment",
    summary: "Coordinated weekly maintenance around production needs, equipment criticality and available resources. Supported the INTERAL CMMS rollout and used Lean methods to address planning delays, spares shortages and redundant tasks while contributing to shop-floor troubleshooting and machine safety.",
    highlights: [
      "Coordinated weekly maintenance with production staff, technicians and supervisors, balancing equipment criticality, resources, production requirements and outstanding corrective work.",
      "Supported INTERAL CMMS rollout and optimisation, including asset hierarchies, task lists, work orders and preventive-maintenance schedules.",
      "Used Lean methods to identify planning delays, spares shortages and redundant tasks, helping improve schedule compliance.",
      "Supported equipment inspections, troubleshooting, repairs and machine safety in a manufacturing environment.",
    ],
    methods: ["Maintenance planning", "INTERAL CMMS", "Asset hierarchies", "Lean", "Troubleshooting", "Machine safety"],
    linkedProjects: [],
    heroImage: "/experience/soucy/shopfloor.jpg",
    imageCaption: "Publicly available manufacturing-context image; not project evidence.",
  },
  {
    slug: "rio-tinto-process-optimisation-2021",
    company: "Rio Tinto (Titanium)",
    companyUrl: "https://www.riotinto.com/",
    logo: "/logos/rio-tinto.png",
    location: "Sorel-Tracy, Quebec, Canada",
    dates: "May 2021 – Apr 2022",
    title: "Mechanical Engineering Intern, Process Optimisation · 12-month student placement",
    sector: "Metallurgy · Reliability foundation",
    summary: "Developed statistical process-control and OSIsoft PI monitoring tools to detect abnormal trends, process variability and equipment degradation. Supported reliability modelling, fault tree analysis and FMECA for acid-regeneration and titanium-processing assets.",
    highlights: [
      "Developed Statistical Process Control and OSIsoft PI monitoring tools to identify abnormal trends, process variability and early signs of equipment degradation.",
      "Supported reliability modelling and fault tree analysis for critical assets, and FMECA for acid regeneration and titanium processing to improve inspection and maintenance decisions.",
      "Reviewed performance deviations in pumps, compressors, heaters and process systems and recommended changes to improve efficiency, maintainability and reliability.",
    ],
    methods: ["Statistical Process Control", "OSIsoft PI", "Reliability modelling", "Fault tree analysis", "FMECA", "Performance monitoring"],
    linkedProjects: [],
    heroImage: "/experience/rio-tinto/hero-ugs.jpg",
    imageCaption: "Publicly available company-context image; not project evidence.",
  },
];
