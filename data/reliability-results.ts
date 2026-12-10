export type ReliabilityResultId = "repeat-failures" | "pm-changes" | "annual-efficiency" | "overdue-actions";

export type ReliabilityResult = {
  id: ReliabilityResultId;
  value: string;
  title: string;
  employer: string;
  population: string;
  period: string;
  baseline: string;
  contribution: string;
  status: string;
  limitation: string;
  example: { scope: string; comparison: string; calculation: string; interpretation: string };
};

export const reliabilityResults: Record<ReliabilityResultId, ReliabilityResult> = {
  "repeat-failures": {
    id: "repeat-failures", value: "24%", title: "Fewer repeat failures on selected systems", employer: "Imperial Oil / ExxonMobil",
    population: "Selected systems in the placement; the asset count and equipment boundaries are not disclosed in this public summary.",
    period: "Reported during the 2026 placement. Baseline and follow-up dates are not disclosed.",
    baseline: "Underlying event counts and operating exposure are not published. The CV reports a relative reduction, not a fleet-wide failure rate.",
    contribution: "The CV reports multidisciplinary bad-actor investigations using Jackknife, Pareto, FMECA, fault tree analysis and field evidence. The related workflow links maintenance coding, high-MTTR events and maintenance-item life analysis.",
    status: "Candidate-reported outcome: action plans helped reduce repeat failures. The public summary does not establish the effect of any one intervention.",
    limitation: "Duty, exposure, event definitions and concurrent maintenance changes affect the comparison. The reported improvement is not attributed solely to the Weibull model or the 36-dozer study.",
    example: {
      scope: "Fictional 30-unit cohort; two comparison windows with 100,000 operating hours each. Window A and Window B are illustrative labels, not company measurement dates.",
      comparison: "100 repeat failures in Window A; 76 in Window B. The illustrative rate changes from 1.00 to 0.76 per 1,000 operating hours.",
      calculation: "(1.00 − 0.76) / 1.00 × 100 = 24% relative reduction.",
      interpretation: "This explains the arithmetic and the need to match exposure. These fictional counts do not substantiate the candidate-reported result or demonstrate causation.",
    },
  },
  "pm-changes": {
    id: "pm-changes", value: "350+", title: "Preventive-maintenance changes recommended", employer: "Imperial Oil / ExxonMobil",
    population: "Preventive-maintenance tasks reviewed using RCM; the full task register and maintenance-item population are not published.",
    period: "2026 placement. The review cut-off and individual recommendation dates are not disclosed.",
    baseline: "The CV does not publish the number of original tasks or a before-and-after implementation register.",
    contribution: "Reviewed task effectiveness, maintenance intervals and failure consequences using RCM, informed by failure coding and maintenance-item analysis.",
    status: "Recommended changes. This count is not a claim that 350+ changes were approved, implemented or independently validated.",
    limitation: "Recommendation counts do not measure realised reliability improvement. Approval, execution and subsequent performance require separate tracking.",
    example: {
      scope: "Fictional review register for one maintenance-improvement workstream. Category totals below are illustrative and are not the employer's task breakdown.",
      comparison: "140 task-description changes + 100 interval reviews + 80 condition-task proposals + 40 duplicate-task removals = 360 proposed changes.",
      calculation: "140 + 100 + 80 + 40 = 360 recommendations, illustrating a count above 350.",
      interpretation: "Each recommendation would retain a task ID, reason, reviewer, decision and implementation status. A recommendation is counted separately from an implemented change.",
    },
  },
  "annual-efficiency": {
    id: "annual-efficiency", value: "$420,000", title: "Potential annual efficiencies identified", employer: "Imperial Oil / ExxonMobil",
    population: "Maintenance opportunities identified in the RCM review. The underlying hours, rates, task register and costing period are not published.",
    period: "An annualised potential estimate reported in the 2026 placement; not a published twelve-month realised-savings result.",
    baseline: "The original economic baseline and incremental implementation costs are not disclosed.",
    contribution: "Identified potential maintenance efficiencies through task and interval review, with life-data analysis informing maintenance decisions.",
    status: "Potential estimate. Realised savings, budget reductions and finance approval are not claimed here.",
    limitation: "Released labour capacity is not automatically cash savings. Net value also depends on implementation effort, replacement work, production effects and the safety and effectiveness of any task change.",
    example: {
      scope: "Fictional annual labour-capacity example using 4,200 hours and CAD 100 per hour. Neither input is an employer rate or an observed company result.",
      comparison: "Illustrative avoidable effort: 4,200 hours per year. Illustrative fully burdened valuation: CAD 100 per hour.",
      calculation: "4,200 h/year × CAD 100/h = CAD 420,000/year of gross potential capacity value.",
      interpretation: "This is an educational valuation example, not the source calculation for the CV figure. It excludes implementation costs and does not establish cash savings or a justified change to maintenance.",
    },
  },
  "overdue-actions": {
    id: "overdue-actions", value: "20%", title: "Fewer overdue corrective actions on monitored equipment", employer: "Kruger (Wayagamack)",
    population: "Monitored paper-mill equipment reviewed with operations and maintenance. The eligible action population and equipment count are not disclosed.",
    period: "May–August 2024 placement. The comparison cut-offs and measurement window are not published.",
    baseline: "Underlying overdue counts and the definition of an eligible overdue action are not published. The CV reports a relative reduction.",
    contribution: "Compiled a condition-monitoring dashboard and facilitated weekly reviews, connecting critical findings, lubrication and PM-route review with corrective-action follow-up.",
    status: "Candidate-reported review outcome: follow-up helped reduce overdue actions. The contribution of other team members and concurrent changes is not isolated.",
    limitation: "Backlog counts depend on due-date rules, action scope, new work and closure criteria. A lower overdue count does not, on its own, establish fewer equipment failures.",
    example: {
      scope: "Fictional 200-action review population at two comparable review cut-offs, A and B. These are not Kruger records or measurement dates.",
      comparison: "50 overdue actions at A; 40 at B. With 200 eligible actions at each cut-off, the overdue share moves from 25% to 20%.",
      calculation: "(50 − 40) / 50 × 100 = 20% relative reduction; the overdue share falls by 5 percentage points.",
      interpretation: "The example distinguishes a relative change from a percentage-point change. It does not substantiate the reported improvement or prove that equipment risk decreased.",
    },
  },
};
