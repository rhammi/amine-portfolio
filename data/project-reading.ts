type ProjectReading = {
  decisionTitle: string;
  outcomeTitle: string;
  discussionTitle: string;
  discussion: string;
  stage: string;
  validationTitle?: string;
};

export const projectReading: Record<string, ProjectReading> = {
  "maintenance-item-life-data-pipeline": {
    decisionTitle: "Define the event before fitting the curve",
    outcomeTitle: "Workflow built",
    discussionTitle: "What makes a notification a failure or a suspension?",
    discussion: "I can explain how I linked maintenance coding and high-MTTR drivers to maintenance-item review, applied F/S rules to SAP notifications, and used the resulting life histories in Weibull MLE. The fictional examples make the reasoning inspectable without exposing the production rules.",
    stage: "Workflow built · public explanation",
    validationTitle: "Validation questions for the workflow",
  },
  "dozer-fleet-rcm": {
    decisionTitle: "Where the fleet comparison points",
    outcomeTitle: "Reported prioritisation result",
    discussionTitle: "Which failure mechanism would you investigate next?",
    discussion: "I can explain the fleet segmentation, the limits of a repair-cost ranking and the checks needed before selecting a maintenance task. The illustrative worksheet above makes that decision chain visible.",
    stage: "Fleet analysis completed",
  },
  "maintenance-data-standardisation": {
    decisionTitle: "Which distinctions the taxonomy must retain",
    outcomeTitle: "Reported coding improvement",
    discussionTitle: "Which distinctions should survive code consolidation?",
    discussion: "I can discuss how to separate symptom, cause and component, how ambiguous records should be handled, and why the reported accuracy improvement still fell short of the target.",
    stage: "Taxonomy workstream completed",
  },
  "component-life-economics": {
    decisionTitle: "Separate the life model from the economic decision",
    outcomeTitle: "Reported model estimate",
    discussionTitle: "What would reverse the replacement decision?",
    discussion: "Bring a question about censoring, restoration assumptions or the planned-to-corrective cost ratio. The separate synthetic example and downloadable reproduction script let us discuss the method without disclosing employer inputs.",
    stage: "Model completed · interval preliminary",
  },
  "oem-support-assessment": {
    decisionTitle: "Qualify the event before estimating support value",
    outcomeTitle: "Reported assessment population",
    discussionTitle: "What evidence makes an event eligible?",
    discussion: "I can explain the role of inspection history, installation records and exception handling in a support assessment, and why an eligible event or a potential estimate must not be counted as realised recovery.",
    stage: "Assessment completed",
  },
  "terminal-brownfield-modifications": {
    decisionTitle: "Isolation, pressure protection and access",
    outcomeTitle: "Reported engineering deliverable",
    discussionTitle: "What must be resolved before commissioning?",
    discussion: "I can walk through the mechanical interfaces, the purpose of the MOC package and the distinction between a design explanation, a readiness checklist and a record of completed commissioning.",
    stage: "Engineering package completed",
  },
  "mechanical-modifications-field-verification": {
    decisionTitle: "Reconcile the calculation with the installed equipment",
    outcomeTitle: "Reported design and maintenance outputs",
    discussionTitle: "What happens when the field dimensions disagree?",
    discussion: "I can describe how field survey, stress and deflection assumptions, fabrication requirements and maintainability checks influence a proposed mechanical change.",
    stage: "Engineering deliverables completed",
  },
  "cbm-pm-route-improvement": {
    decisionTitle: "Make the weekly condition review actionable",
    outcomeTitle: "Reported maintenance-review outputs",
    discussionTitle: "How does a condition alert become a closed action?",
    discussion: "I can discuss criticality screening, planner and technician handoffs, route coverage, and the evidence needed to close an action. The illustrative tracker above makes those handoffs explicit.",
    stage: "Maintenance-review work completed",
  },
};
