import type { ReportDataset } from './reportData.ts';
import type { ChapterDef } from './reportTypes.ts';

export function buildChaptersPart1(d: ReportDataset): ChapterDef[] {
  return [
    // =========================================================================
    // CHAPTER 1 — INTRODUCTION
    // =========================================================================
    {
      label: 'CHAPTER 1',
      title: 'INTRODUCTION',
      tocPrefix: '1',
      blocks: [
        { type: 'h2', num: '1.1', title: 'Background of Manganese Mining in India and MOIL Limited' },
        {
          type: 'p',
          text: 'Manganese ore represents an indispensable strategic mineral input for modern steelmaking, ferro-alloy metallurgy, dry-cell battery chemistry, and specialty industrial manufacturing. In steel production, manganese serves simultaneously as a deoxidizing agent, a desulfurizing stabilizer, and an alloying element that imparts tensile strength, toughness, and wear resistance to structural and rail steels. India possesses significant manganese ore resources concentrated primarily within the Precambrian Sausar Fold Belt spanning eastern Maharashtra and southern Madhya Pradesh. Within this mineral province, MOIL Limited (formerly Manganese Ore (India) Limited) operates as the largest manganese ore producer in India, managing a geographically distributed portfolio of underground, opencast, and mixed mining operations.',
        },
        {
          type: 'p',
          text: 'Managing multiple spatially dispersed mines introduces substantial engineering, geological, logistical, and operational complexity. Underground mines such as Balaghat and Gumgaon depend on vertical winding shafts, ventilation infrastructure, stoping cycles, and load-haul-dump (LHD) loaders operating beneath variable rock-stress regimes at depths exceeding 350 metres. Opencast mines such as Dongri Buzurg and Tirodi rely heavily on hydraulic excavators, off-highway haul dumpers, primary jaw crushers, and blast-hole drills exposed directly to seasonal monsoon rainfall, pit-floor waterlogging, and rolling-resistance fluctuations on haul ramps. Mixed operations including Kandri and Mansar combine surface bench extraction with deeper underground lens development, requiring synchronized scheduling across both regimes.',
        },
        {
          type: 'p',
          text: `Across the six core MOIL mining units modeled within the MOIL AI Mining Intelligence Platform—Balaghat, Dongri Buzurg, Gumgaon, Tirodi, Kandri, and Mansar—certified statutory reserves compiled under the United Nations Framework Classification (UNFC) framework total ${d.totalCertifiedMt.toFixed(2)} million tonnes (MT), while model-based AI-estimated geological resource potential stands at ${d.totalAiResourceMt.toFixed(2)} MT. Combined monthly production targets currently stand at ${d.totalMonthlyTarget.toLocaleString()} tonnes against actual output of ${d.totalActualProd.toLocaleString()} tonnes, yielding a net monthly shortfall of ${d.totalShortfall.toLocaleString()} tonnes (${d.overallAchievementPct}% achievement). Closing this operational gap demands integrated, data-driven decision support that bridges geological exploration, predictive production forecasting, equipment reliability engineering, and executive governance.`,
        },
        {
          type: 'table',
          num: '1.1',
          title: 'Operational Profile Summary of the Six MOIL Mines (Demo Baseline)',
          headers: ['Mine Name', 'State', 'Type', 'Certified (MT)', 'AI Est. (MT)', 'Mn (%)', 'Target (t)', 'Actual (t)', 'Status'],
          rows: d.mines.map((m) => [
            m.name.replace(' Mine', ''),
            m.state === 'Madhya Pradesh' ? 'MP' : 'MH',
            m.type,
            m.certifiedReserveMt.toFixed(1),
            m.aiEstimatedResourceMt.toFixed(1),
            m.avgMnGradePct.toFixed(1),
            m.monthlyTargetTonnes.toLocaleString(),
            m.actualProductionTonnes.toLocaleString(),
            m.status,
          ]),
          colWidths: [1.35, 0.5, 1.25, 0.85, 0.8, 0.6, 0.82, 0.82, 1.15],
          fontSize: 7.7,
        },
        { type: 'h2', num: '1.2', title: 'Operational Challenges in Multi-Mine Production and Exploration' },
        {
          type: 'p',
          text: 'Conventional mining management workflows historically rely on fragmented spreadsheet workbooks, delayed end-of-month reconciliation reports, and siloed departmental software tools. Geological assay logs reside in exploration databases disconnected from daily dispatch telemetry; maintenance histories are maintained in mechanical workshops without visibility into looming production shortfalls; and meteorological disruption alerts rarely feed directly into weekly blasting and haulage schedules. This fragmentation creates four systemic operational vulnerabilities that erode both tonnage attainment and capital efficiency.',
        },
        {
          type: 'bullets',
          items: [
            'Delayed Shortfall Visibility: When executives discover monthly production deficits only during end-of-month accounting, corrective actions such as standby fleet mobilization, crusher bypass routing, or blast re-sequencing arrive too late to recover lost tonnage.',
            'Conflation of Certified Reserves and Exploratory Estimates: Informal analytical spreadsheets often mix statutory UNFC/IBM audited reserves with speculative extrapolation curves, introducing governance risk during mine-life planning and investment appraisal.',
            'Opaque Root Cause Attribution: When output drops at a mine such as Dongri Buzurg, operations teams frequently debate whether heavy rainfall, excavator breakdown, crusher liner wear, or blasting delays caused the largest share of lost tonnes, without quantitative attribution evidence.',
            'Reactive Heavy Equipment Maintenance: Hydraulic excavators, winding hoists, jaw crushers, and haul dumpers often undergo unplanned corrective repairs after catastrophic failure rather than scheduled preventive intervention guided by health scores, operating hours, and thermal drift.',
            'Surface-to-Subsurface Interpretation Risk: Unchecked use of satellite vegetation or bare-soil indices in mineral exploration can mislead non-specialist stakeholders into treating indirect surface proxies as direct proof of buried manganese mineralization.',
          ],
        },
        {
          type: 'figure',
          num: '1.1',
          title: 'Spatial Distribution of the Six MOIL Mining Operations Across Madhya Pradesh and Maharashtra',
          chartId: 'fig1_1_mines_map',
          heightPt: 205,
        },
        { type: 'h2', num: '1.3', title: 'Problem Statement' },
        {
          type: 'p',
          text: 'Multi-mine manganese extraction enterprises require a unified, auditable, and scientifically rigorous digital decision support platform capable of consolidating exploration indicators, geological borehole data, monthly production histories, meteorological factors, and heavy equipment telemetry into a single operational workspace. Existing disconnected tools lack automated multi-model shortfall forecasting, explainable root-cause attribution, interactive 3D orebody and digital twin visualization, strict separation between certified reserves and AI estimates, and transparent isolation between demonstration datasets and validated user-uploaded enterprise data. The core engineering problem addressed by this project is therefore to architect, implement, verify, and document an enterprise-grade MOIL AI Mining Intelligence Platform that satisfies all operational, analytical, visual, governance, and security requirements within a reproducible full-stack web architecture.',
        },
        { type: 'h2', num: '1.4', title: 'Objectives of the Proposed System' },
        {
          type: 'p',
          text: 'To address the operational challenges identified above, the project establishes ten concrete, measurable engineering objectives covering geoscience, machine learning, visualization, workflow automation, data governance, and cybersecurity.',
        },
        {
          type: 'bullets',
          items: [
            'Objective 1 — Executive Decision Analytics: Design an interactive Executive Dashboard delivering enterprise KPIs, mine-wise resource distribution, target-versus-actual-versus-predicted trends, shortfall risk heatmaps, and dynamic cross-filtering by mine, date range, production type, resource category, and equipment category.',
            'Objective 2 — GIS-Based Exploration Intelligence: Construct an interactive geospatial exploration module covering all six MOIL leases with toggleable boundary, borehole, geological, NDVI, NDWI, BSI, LST, rainfall, soil moisture, and perspectivity heatmap overlays, coupled with mandatory scientific provenance disclaimers.',
            'Objective 3 — AI Reserve Estimation and Block Modelling: Implement volumetric reserve estimation, formation continuity adjustment, multi-hole 95% confidence intervals, depth-wise grade profiling, and 3D orebody voxel visualization while keeping UNFC certified reserves strictly distinct from AI estimates.',
            'Objective 4 — Multi-Model Shortfall Prediction: Build a forecasting engine supporting Random Forest, XGBoost, SARIMA, and Linear Regression over daily, weekly, and monthly horizons with automated historical rolling backtest evaluation using MAE, RMSE, MAPE, and R² metrics.',
            'Objective 5 — Explainable Root Cause Analysis: Engineer an interpretable SHAP-style additive attribution module decomposing monthly shortfall into rainfall, equipment breakdown, crusher downtime, blasting delay, haul road conditions, ore dilution, and workforce availability.',
            'Objective 6 — Predictive Fleet Intelligence: Develop an equipment health monitoring and maintenance logging subsystem spanning excavators, dumpers, drills, crushers, loaders, and winding hoists with thermal indicators, breakdown risk scores, and role-protected maintenance updates.',
            'Objective 7 — Optimization & What-If Simulation: Create an AI Recommendation Engine featuring a complete approval-to-completion workflow and an eight-parameter What-If Simulation Engine enabling side-by-side scenario comparison and recovery tracking.',
            'Objective 8 — Data Management, Mode Isolation, and Reporting: Implement server-side CSV and Excel (.xlsx) ingestion, column mapping, automated schema validation, duplicate and missing-value cleaning, strict Demo Mode versus Real Data Mode isolation, and nine branded PDF/Excel/CSV report exports.',
            'Objective 9 — Advanced 3D & Conversational AI Capabilities: Deliver GPU-accelerated Three.js 3D Geological Block Model and Mining Digital Twin viewports alongside a server-side Gemini-powered AI Mining Assistant grounded exclusively in live operational JSON context.',
            'Objective 10 — Security, Auditability, and Reliability: Enforce role-based access control (RBAC) using bcrypt password hashing and HMAC-signed in-memory Bearer tokens, maintain an immutable audit trail of operational actions, keep API keys strictly server-side, and eliminate high-severity dependency vulnerabilities.',
          ],
        },
        { type: 'h2', num: '1.5', title: 'Scope and Boundaries of the Project' },
        {
          type: 'p',
          text: 'The MOIL AI Mining Intelligence Platform encompasses the complete software engineering lifecycle from domain modeling and backend API architecture to interactive frontend dashboards, 3D WebGL spatial viewports, document export pipelines, and security verification. The platform models six actual MOIL manganese mining locations spanning Madhya Pradesh and Maharashtra, utilizing calibrated baseline telemetry in Demo Mode while providing full ingestion pipelines so authorized engineers can upload operational spreadsheets and activate Real Data Mode without altering source code.',
        },
        {
          type: 'p',
          text: 'It is equally important to define the explicit scientific and operational boundaries of the system. First, the platform functions strictly as a decision support aid and does not replace statutory reserve auditing governed by the Indian Bureau of Mines (IBM) or the UNFC classification framework. Second, satellite remote-sensing indices integrated in the GIS module reflect surface vegetation, moisture, bare-soil reflectance, and thermal emission rather than subsurface electromagnetic penetration; therefore, they must never be represented as direct proof of underground manganese mineralization. Third, the system does not interface directly with underground PLC actuators or automated blasting detonators, ensuring physical mine safety remains exclusively under licensed mining engineers and statutory safety protocols.',
        },
        { type: 'h2', num: '1.6', title: 'Significance and Novel Contributions' },
        {
          type: 'p',
          text: 'Unlike narrow point solutions that solve only equipment tracking or only spreadsheet reporting, this platform unifies geological intelligence, statistical forecasting, explainable AI, interactive 3D spatial twin modeling, and enterprise governance inside one cohesive architecture. Its key contributions include rigorous enforcement of scientific provenance labels across every visual chart and exported report, zero-client-secret server-side AI integration using the official @google/genai SDK, complete separation of Demo and Real datasets to prevent accidental synthetic data contamination, replacement of vulnerable client-side spreadsheet parsers with secure server-side ExcelJS processing, and dual-mode WebGL rendering that remains responsive even under software rendering environments.',
        },
        { type: 'h2', num: '1.7', title: 'Organization of the Project Report' },
        {
          type: 'p',
          text: 'The remainder of this project report is organized into nine subsequent technical chapters, followed by a formal bibliography and three operational appendices. Chapter 2 presents the literature survey and theoretical foundations spanning mineral remote sensing, geostatistics, machine learning forecasting, explainable AI, predictive maintenance, and mining digital twins. Chapter 3 specifies stakeholder roles, functional and non-functional requirements, RBAC permissions, and feasibility analysis. Chapter 4 details the full-stack three-tier system architecture, data flow diagrams, security sequences, and design system. Chapter 5 documents domain schemas, CSV/Excel ingestion pipelines, quality scoring formulas, and Demo/Real mode isolation. Chapter 6 derives the mathematical formulations powering reserve estimation, multi-model forecasting, SHAP attribution, and What-If elasticity simulation. Chapter 7 describes the module-by-module implementation across all fifteen application screens. Chapter 8 presents quantitative results, charts, case studies, and heatmaps computed directly from the live engine. Chapter 9 covers build verification, API endpoint testing, security auditing, and dependency remediation. Chapter 10 concludes the report with objective fulfillment analysis, limitations, and future roadmap. Finally, Appendix A delivers a complete step-by-step User Manual, Appendix B catalogs all REST API endpoints, and Appendix C documents environment configuration and deployment procedures.',
        },
      ],
    },

    // =========================================================================
    // CHAPTER 2 — LITERATURE SURVEY AND THEORETICAL BACKGROUND
    // =========================================================================
    {
      label: 'CHAPTER 2',
      title: 'LITERATURE SURVEY AND THEORETICAL BACKGROUND',
      tocPrefix: '2',
      blocks: [
        { type: 'h2', num: '2.1', title: 'Evolution of Digital Decision Support Systems in Mining' },
        {
          type: 'p',
          text: 'The mineral extraction industry has progressed through four recognizable waves of computational adoption. During the first wave in the late twentieth century, mainframe and desktop applications digitized survey coordinates, payroll records, and monthly production ledgers. The second wave introduced specialized geological CAD packages and Enterprise Resource Planning (ERP) suites capable of storing drillhole logs and inventory movements, yet these platforms remained largely descriptive and retrospective—answering what happened last month rather than forecasting what will occur next week. The third wave incorporated fleet dispatch telemetry, supervisory control and data acquisition (SCADA) historians, and basic business intelligence dashboards. Today, the fourth wave—commonly termed Mining 4.0—unites cloud-native web architectures, geospatial remote sensing, machine learning forecasting, explainable artificial intelligence (XAI), and interactive 3D digital twins to enable proactive, risk-adjusted operational decisions across entire multi-mine portfolios.',
        },
        {
          type: 'p',
          text: 'Scholarly and industrial studies consistently demonstrate that the principal barrier to realizing Mining 4.0 benefits lies less in raw algorithm accuracy and more in cross-domain integration and user trust. Mining engineers, geologists, and shift supervisors rightly distrust opaque black-box predictions that omit physical units, sample counts, uncertainty bounds, or data provenance. Consequently, modern mining decision support systems emphasize human-in-the-loop governance, transparent statistical confidence reporting, auditable workflow approvals, and clear separation between statutory certified baselines and exploratory model estimates.',
        },
        { type: 'h2', num: '2.2', title: 'Satellite Remote Sensing and Spectral Indices in Mineral Exploration' },
        {
          type: 'p',
          text: 'Multispectral optical and thermal satellite platforms such as Sentinel-2 (MSI) and Landsat-8/9 (OLI/TIRS) supply cost-effective regional screening datasets across vast exploration leases before deploying capital-intensive core drilling rigs. By combining visible, near-infrared (NIR), short-wave infrared (SWIR), and thermal infrared (TIR) spectral bands, exploration geologists derive standardized surface indicators that highlight vegetation stress, soil moisture retention, exposed lithological outcrops, and surface temperature anomalies.',
        },
        {
          type: 'equation',
          num: '2.1',
          text: 'NDVI = (NIR - Red) / (NIR + Red)     |     NDWI = (Green - NIR) / (Green + NIR)',
        },
        {
          type: 'equation',
          num: '2.2',
          text: 'BSI = ((SWIR1 + Red) - (NIR + Blue)) / ((SWIR1 + Red) + (NIR + Blue))',
        },
        {
          type: 'p',
          text: 'Normalized Difference Vegetation Index (NDVI) quantifies canopy vigor on a scale from -1 to +1; localized vegetation suppression over shallow mineralized outcrops or historical dumps often corresponds to high soil metallicity or shallow bedrock. Normalized Difference Water Index (NDWI) highlights surface waterlogging, drainage channels, and wet pit floors that influence opencast dewatering requirements. Bare Soil Index (BSI) isolates exposed rock and weathered lateritic surfaces where gondite or quartzite beds crop out. Land Surface Temperature (LST), estimated from thermal infrared brightness temperatures corrected for emissivity, aids in assessing surface thermal inertia and dry-season pit heat load. Crucially, published remote-sensing literature stresses that optical and thermal bands penetrate only millimetres to centimetres beneath the surface; hence, these indices represent indirect surface proxies that prioritize follow-up geophysical surveys and diamond core drilling rather than direct confirmation of deep manganese reefs.',
        },
        { type: 'h2', num: '2.3', title: 'Geostatistical Resource Estimation and UNFC Classification' },
        {
          type: 'p',
          text: 'Quantitative estimation of in-situ mineral tonnage and average metal grade forms the financial and technical foundation of mining engineering. Classical geometric methods—such as polygonal, triangular, and cross-sectional area estimation—multiply interpreted orebody area by mean thickness and bulk rock density, adjusted for geological continuity. Geostatistical techniques including Ordinary Kriging and block modelling discretize the deposit volume into regular three-dimensional voxels, estimating each block grade as a distance-weighted and spatially correlated linear combination of surrounding borehole composites.',
        },
        {
          type: 'p',
          text: 'To ensure comparability and regulatory integrity across mining companies, India adheres to the United Nations Framework Classification (UNFC) for Fossil Energy and Mineral Reserves and Resources, overseen by the Indian Bureau of Mines (IBM). UNFC classifies deposits along three orthogonal axes: Geological Knowledge (G1–G4), Feasibility Assessment (F1–F3), and Economic Viability (E1–E3). Officially certified reserves (such as 111 Proved Mineral Reserves) require verified dense drilling, assay QA/QC, mine plan approval, and economic sign-off. AI-driven volumetric or regression estimators accelerate scenario exploration and interpolate between sparse holes, but regulatory best practice demands strict visual and schema-level separation between statutory certified reserves and uncertified AI-inferred resource estimates.',
        },
        { type: 'h2', num: '2.4', title: 'Time-Series and Machine Learning Methods for Production Forecasting' },
        {
          type: 'p',
          text: 'Short-term and medium-term mine production forecasting exhibits both temporal autocorrelation (seasonal monsoon effects, monthly target cycles, progressive bench deepening) and complex nonlinear interactions among operational covariates (excavator availability, dumper count, crusher uptime, blasting delays, soil moisture, workforce attendance, and ore grade). Single-family models rarely dominate across all regimes, motivating multi-model ensemble benchmarking:',
        },
        {
          type: 'bullets',
          items: [
            'Linear Regression (Ordinary Least Squares): Serves as an interpretable additive baseline estimating marginal tonnage sensitivity per unit change in equipment availability, rainfall, or workforce attendance. Its strengths include stability and low variance; its weakness is inability to capture threshold cliff effects during extreme monsoon events.',
            'Random Forest (Bagged Decision Trees): Aggregates an ensemble of randomized decision trees trained across operational covariates, naturally modeling nonlinear regime thresholds (for example, severe throughput collapse once rainfall exceeds 140 mm or excavator availability drops below 75%).',
            'XGBoost (Extreme Gradient Boosting): Sequentially trains weak learners to minimize residual forecasting errors via gradient descent with regularization, effectively capturing compound interactions such as simultaneous heavy rainfall and reduced dumper fleet availability.',
            'SARIMA (Seasonal AutoRegressive Integrated Moving Average): Explicitly models temporal momentum, lagged production values, and seasonal cycles over historical monthly output series, complemented in hybrid operational pipelines by exogenous weather and equipment adjustments.',
          ],
        },
        { type: 'h2', num: '2.5', title: 'Explainable Artificial Intelligence and SHAP Attribution' },
        {
          type: 'p',
          text: 'Complex ensemble predictors improve forecast precision but frequently obscure the operational reason behind a predicted production shortfall. SHapley Additive exPlanations (SHAP), introduced by Lundberg and Lee (2017) from cooperative game theory, resolves this opacity by decomposing any individual prediction into a baseline expectation plus exact additive feature contributions whose sum reproduces the predicted deviation.',
        },
        {
          type: 'equation',
          num: '2.3',
          text: 'f(x) = E[f(X)] + sum( phi_i ),   for i = 1, 2, ..., M operational drivers',
        },
        {
          type: 'p',
          text: 'In a mining shortfall diagnostic context, E[f(X)] corresponds to the monthly production target baseline, while each negative Shapley contribution phi_i expresses the estimated tonnes of production lost due to a specific driver—such as equipment breakdown, monsoon pit moisture, primary crusher liner downtime, blasting clearance delay, or haul road congestion. Presenting both quantitative percentage contribution and plain-language engineering corrective actions empowers mine managers to allocate maintenance crews and dewatering pumps precisely where recovery per hour of intervention is highest.',
        },
        { type: 'h2', num: '2.6', title: 'Predictive Maintenance and Heavy Equipment Analytics' },
        {
          type: 'p',
          text: 'Heavy Earth-Moving Machinery (HEMM) and fixed mineral processing assets—including hydraulic excavators, off-highway haul dumpers, jumbo drill rigs, primary jaw and secondary cone crushers, underground LHD scooptrams, and vertical shaft winding hoists—typically account for 40 to 60 percent of controllable operating expenditure in manganese mining. Unscheduled breakdowns cascade across dependent circuits: an excavator failure starves haul dumpers, while a primary jaw crusher trip forces loaded dumpers into costly idling queues. Condition-based and predictive maintenance replaces fixed calendar intervals with continuous health scoring integrating cumulative operating hours, hours elapsed since last overhaul, lubricant/bearing temperature drift, fuel burn rate, availability percentage, and utilization ratio. Research indicates that transitioning high-risk assets from reactive breakdown maintenance to preventive scheduling reduces unplanned downtime by 20 to 35 percent and extends component rebuild intervals.',
        },
        { type: 'h2', num: '2.7', title: 'Mining Digital Twins and 3D WebGL Spatial Visualization' },
        {
          type: 'p',
          text: 'A mining digital twin combines geometric three-dimensional representations of surface pits, underground shafts, haul roads, crushing circuits, and orebody block models with synchronized operational telemetry and simulation controls. Historically restricted to heavyweight desktop workstations requiring proprietary CAD licenses, modern browser-based WebGL engines such as Three.js enable real-time interactive 3D exploration on standard corporate laptops without local plugin installation. Effective enterprise 3D engineering interfaces pair physically based lighting, smooth orbit/pan/zoom camera controls, and raycasted click inspection of individual voxels or equipment nodes with clean, unobstructed HUD panels and on-demand rendering loops that conserve GPU and CPU resources.',
        },
        {
          type: 'figure',
          num: '2.1',
          title: 'Conceptual Taxonomy of AI, Machine Learning, and Geospatial Techniques in Smart Mining',
          chartId: 'fig2_1_ai_taxonomy',
          heightPt: 185,
        },
        { type: 'h2', num: '2.8', title: 'Summary of Research Gaps Addressed' },
        {
          type: 'p',
          text: 'Reviewing prior academic prototypes and commercial mining software highlights several recurring gaps that the MOIL AI Mining Intelligence Platform directly addresses. Table 2.1 synthesizes how existing approaches compare against the integrated architecture delivered by this project.',
        },
        {
          type: 'table',
          num: '2.1',
          title: 'Comparative Survey of Prior Mining Analytics Approaches vs. Proposed Platform',
          headers: ['Approach / System Type', 'GIS & Satellite', 'Reserve Separation', 'Multi-Model Forecast', 'XAI / SHAP', '3D Twin', 'LLM QA', 'Key Gap Addressed'],
          rows: [
            ['Legacy Spreadsheets', 'None', 'Manual / Mixed', 'None', 'None', 'None', 'None', 'Fragmented, error-prone, no automation'],
            ['Standalone GIS Suites', 'High', 'No Block Model', 'None', 'None', 'Limited', 'None', 'Lacks production & fleet telemetry link'],
            ['ERP / SCADA Dashboards', 'None', 'Certified Only', 'Linear Only', 'None', 'None', 'None', 'Reactive KPIs without root-cause XAI'],
            ['Academic ML Scripts', 'Partial', 'Uncertified Only', '1–2 Models', 'Partial', 'None', 'None', 'No UI, RBAC, audit logs, or reports'],
            ['Proposed MOIL Platform', 'Full (6 Leases)', 'Strict UNFC/AI', '4 Models + Backtest', 'Yes (Waterfall)', 'Yes (WebGL)', 'Yes (Grounded)', 'Unified, auditable, secure end-to-end DSS'],
          ],
          colWidths: [1.7, 0.9, 1.0, 1.05, 0.8, 0.75, 0.8, 1.6],
          fontSize: 7.8,
        },
        {
          type: 'p',
          text: 'Across all surveyed research streams, three overarching engineering principles govern the MOIL AI Mining Intelligence Platform. First, uncertainty quantification and data provenance are indispensable for executive adoption: every estimate must expose its sample basis, error metric, and limitations alongside headline figures. Second, multi-model ensembles outperform single predictors whenever physical regimes combine gradual temporal drift with abrupt monsoon or equipment-failure cliff effects. Third, interactive visual interfaces—especially geospatial GIS layers and 3D WebGL block models—dramatically compress cognitive friction between geoscientists, operations managers, and corporate leadership.',
        },
        {
          type: 'h2',
          num: '2.9',
          title: 'Synthesis of Design Principles Adopted for Implementation',
        },
        {
          type: 'bullets',
          items: [
            'Provenance Transparency: Every chart, table, KPI card, and exported PDF/Excel report explicitly declares DEMO MODE versus REAL DATA MODE alongside algorithm lineage.',
            'Statutory Reserve Governance: UNFC certified reserves never merge with exploratory volumetric or kriging AI resource estimates inside backend schemas or UI charts.',
            'Indirect Surface Proxy Discipline: Multispectral NDVI, NDWI, BSI, and thermal LST indices prioritize geophysical/drilling targets only and are never claimed as subsurface ore proof.',
            'Explainable Human-in-the-Loop AI: Multi-model forecasts (XGBoost, Random Forest, SARIMA, Linear Regression) pair with rolling MAE/RMSE/MAPE/R² backtests and additive SHAP shortfall attribution.',
            'Lightweight Zero-Plugin Visualization: Hardware-accelerated Three.js WebGL scenes deliver interactive 3D orebody inspection and mine digital twin monitoring directly inside standard corporate web browsers.',
            'Defense-in-Depth Application Security: Server-side secret isolation, bcrypt password hashing, HMAC-signed in-memory Bearer tokens, Zod input validation, and ExcelJS spreadsheet parsing protect enterprise datasets.',
          ],
        },
        {
          type: 'p',
          text: 'Chapter 3 translates these literature-backed principles directly into verifiable functional, non-functional, hardware/software, governance, RBAC security, and feasibility requirements tailored to MOIL Limited.',
        },
      ],
    },

    // =========================================================================
    // CHAPTER 3 — SYSTEM REQUIREMENTS AND FEASIBILITY ANALYSIS
    // =========================================================================
    {
      label: 'CHAPTER 3',
      title: 'SYSTEM REQUIREMENTS AND FEASIBILITY ANALYSIS',
      tocPrefix: '3',
      blocks: [
        { type: 'h2', num: '3.1', title: 'Stakeholder Analysis and User Personas' },
        {
          type: 'p',
          text: 'Designing an enterprise decision support system requires capturing the distinct workflows, cognitive priorities, and authorization boundaries of every stakeholder persona operating across corporate headquarters and regional mine sites. Four primary role personas govern both interface ergonomics and backend authorization checks in the MOIL AI Mining Intelligence Platform.',
        },
        {
          type: 'bullets',
          items: [
            'System Administrator (ADMIN): Responsible for platform governance, initial credential setup, data-mode oversight, dataset deletion, audit log review, alert notification routing (Email and WhatsApp thresholds), and cross-mine compliance verification.',
            'Mine Manager / Operations Executive (MINE_MANAGER): Monitors monthly production targets versus actual and predicted outputs, investigates shortfall heatmaps and SHAP root causes, approves or modifies AI optimization recommendations, runs What-If recovery simulations, logs maintenance escalations, and exports executive PDF/Excel reports.',
            'Geologist / Exploration Engineer (GEOLOGIST): Analyzes GIS satellite surface layers (NDVI, NDWI, BSI, LST, rainfall, soil moisture), compares exploration zones, inspects borehole assay logs, executes volumetric reserve estimations, explores the 3D Geological Block Model, and manages borehole dataset uploads.',
            'Shift Operator / Maintenance Technician (OPERATOR): Reviews active operational alerts, checks equipment health indicators and thermal alerts, logs equipment status and preventive/corrective maintenance actions under authorized sessions, and queries the AI Mining Assistant for shift guidance.',
          ],
        },
        { type: 'h2', num: '3.2', title: 'Functional Requirements Specification' },
        {
          type: 'p',
          text: 'Functional requirements define the explicit analytical, interactive, persistence, and export capabilities the system must deliver. Table 3.1 catalogs all fifteen core functional requirements (FR-01 through FR-15) mapped directly to implemented application modules.',
        },
        {
          type: 'table',
          num: '3.1',
          title: 'Functional Requirements Matrix (FR-01 to FR-15)',
          headers: ['Req ID', 'Functional Domain', 'Requirement Summary', 'Target Module', 'Priority'],
          rows: [
            ['FR-01', 'Executive Analytics', 'KPI cards, trend lines, bar charts, shortfall heatmap & 5 live cross-filters', 'Executive Dashboard', 'Critical'],
            ['FR-02', 'Geospatial GIS', 'Interactive 6-mine map, layer toggles, boreholes, zone compare & export', 'Exploration & GIS', 'Critical'],
            ['FR-03', 'Reserve Estimation', '9-input volumetric calc, 95% CI, depth profile, UNFC vs AI separation', 'AI Reserve Estimation', 'Critical'],
            ['FR-04', 'Shortfall Forecasting', '12-feature input, 4 ML models, 3 horizons, MAE/RMSE/MAPE/R² backtest', 'Shortfall Prediction', 'Critical'],
            ['FR-05', 'Explainable AI', 'SHAP-style shortfall attribution, loss tonnes, severity & corrective actions', 'Root Cause AI', 'High'],
            ['FR-06', 'Equipment Health', '12+ HEMM units, thermal/risk metrics, maintenance history & updates', 'Equipment Intelligence', 'Critical'],
            ['FR-07', 'AI Optimizer', 'Cross-module recommendation generation & 6-state approval workflow', 'Optimization Engine', 'High'],
            ['FR-08', 'Scenario Analysis', '8-slider What-If engine, baseline compare, save scenarios & Excel export', 'What-If Simulation', 'High'],
            ['FR-09', 'Alerts & Dispatch', 'Priority filtering, acknowledge/resolve persistence, email/WhatsApp config', 'Alert Center', 'High'],
            ['FR-10', 'Data Governance', 'CSV/.xlsx upload, column mapping, null/dupe detection, clean & mode split', 'Data Management', 'Critical'],
            ['FR-11', 'Enterprise Reports', '9 report templates exported in PDF, Excel (.xlsx) and CSV with lineage', 'Reporting Center', 'High'],
            ['FR-12', '3D Block Modeling', 'Interactive Three.js orebody voxels, drillhole shafts & grade filtering', '3D Geology Model', 'High'],
            ['FR-13', 'Digital Twin', 'Interactive 3D mine topology synchronized with live telemetry & metrics', 'Mining Digital Twin', 'High'],
            ['FR-14', 'Conversational AI', 'Server-side Gemini QA strictly grounded in active project JSON context', 'AI Mining Assistant', 'Medium'],
            ['FR-15', 'Search & Audit', 'Global Cmd/Ctrl+K navigation search & immutable operational audit log', 'Shell / Audit Log', 'Medium'],
          ],
          colWidths: [0.65, 1.3, 2.5, 1.3, 0.7],
          fontSize: 7.9,
        },
        { type: 'h2', num: '3.3', title: 'Non-Functional Requirements Specification' },
        {
          type: 'p',
          text: 'Beyond functional completeness, enterprise mining software must satisfy stringent non-functional qualities spanning performance, reliability, usability, maintainability, portability, and visual ergonomics.',
        },
        {
          type: 'bullets',
          items: [
            'Performance and Responsiveness: REST API endpoints for KPI aggregation, reserve modeling, forecasting, root cause analysis, and What-If simulation shall respond in under 250 milliseconds on typical server hardware. Three.js WebGL viewports shall employ on-demand rendering rather than idle continuous loops to conserve client battery and CPU.',
            'Reliability and Graceful Error Handling: Every external API failure, missing GEMINI_API_KEY configuration, or malformed spreadsheet upload shall return structured HTTP error status codes (400, 401, 403, 503) and surface actionable inline UI banners without crashing the React application tree.',
            'Usability and Visual Ergonomics: The interface shall support responsive desktop, tablet, and narrow viewport layouts, light and dark color themes, tabular lining numerals for aligned financial and tonnage columns, keyboard-accessible global search (Cmd/Ctrl+K), and zero misleading placeholder notifications or pulsing decorations.',
            'Maintainability and Type Safety: Frontend and backend modules shall share centralized TypeScript domain interfaces (src/types/mining.ts), compiled strictly under tsc --noEmit with zero type errors and modular file boundaries separating UI views, API services, ML math engines, and persistence.',
            'Portability and Reproducibility: The full-stack runtime shall bundle cleanly via Vite (npm run build) and execute directly via Node.js 22 (node server.ts) on port 3000 with deterministic dependency locking in bun.lock.',
          ],
        },
        { type: 'h2', num: '3.4', title: 'Hardware and Software Requirements' },
        {
          type: 'p',
          text: 'Because computationally intensive spreadsheet parsing, AI assistant querying, and ML calculations run server-side while WebGL rendering runs in hardware-accelerated browser engines, client hardware requirements remain modest. Table 3.2 specifies both minimum and recommended development/production environments.',
        },
        {
          type: 'table',
          num: '3.2',
          title: 'Hardware and Software Environment Specification',
          headers: ['Category', 'Component / Tool', 'Minimum / Used Version', 'Purpose in Platform'],
          rows: [
            ['Server Runtime', 'Node.js', 'v22.23.5 (native TS strip)', 'Executes Express backend & APIs'],
            ['Dev Toolchain', 'tsx & Vite', 'tsx ^4.21.0 · Vite ^8.3.0', 'SPA bundling & dev middleware'],
            ['UI Framework', 'React & TypeScript', 'React ^19.0.1 · TS ^7.0.2', 'Modular typed frontend views'],
            ['Styling Engine', 'Tailwind CSS v4', '^4.3.3 (@tailwindcss/vite)', 'Responsive layout & theme tokens'],
            ['3D Engine', 'Three.js', '^0.187.0 (@types/three)', '3D Geology & Digital Twin WebGL'],
            ['Backend API', 'Express & Zod', 'Express ^4.21.2 · Zod ^4.6.7', 'REST routing & schema validation'],
            ['Security', 'bcryptjs & crypto', 'bcryptjs ^3.0.3 (Node built-in)', 'Password hashing & HMAC tokens'],
            ['Spreadsheets', 'ExcelJS', '^4.4.0 (server-side)', 'Secure .xlsx/.csv parse & export'],
            ['PDF Export', 'jsPDF + AutoTable', 'jsPDF ^4.2.1 · autotable ^5.0.9', 'Client/server PDF generation'],
            ['GenAI SDK', '@google/genai', '^3.6.1 (gemini-4-hydrogen)', 'Grounded AI Mining Assistant'],
            ['Hardware (Client)', 'CPU / RAM / GPU', 'Dual-core, 4 GB RAM, WebGL 2', 'Smooth dashboards & 3D scenes'],
            ['Hardware (Server)', 'CPU / RAM / Disk', '2 vCPU, 2 GB RAM, 1 GB free', 'API, ExcelJS & state persistence'],
          ],
          colWidths: [1.15, 1.35, 1.65, 2.2],
          fontSize: 7.9,
        },
        { type: 'h2', num: '3.5', title: 'Data Governance, Mode Separation, and Scientific Ethics Requirements' },
        {
          type: 'p',
          text: 'Mining analytics platforms influence capital allocation, contractor scheduling, and statutory safety reporting. Accordingly, three non-negotiable ethical and governance requirements are embedded directly into the architecture. First, DEMO MODE (calibrated synthetic reference data for all six MOIL mines) and REAL DATA MODE (strictly populated from validated user-uploaded CSV/Excel datasets) must never silently blend together. Second, certified UNFC reserves must be displayed and exported separately from uncertified AI volumetric estimates. Third, satellite-derived surface indices (NDVI, NDWI, BSI, LST) must always carry explicit scientific caveats clarifying that they do not constitute direct subsurface proof of manganese mineralization.',
        },
        { type: 'h2', num: '3.6', title: 'Security, Authentication, and Access Control Requirements' },
        {
          type: 'p',
          text: 'Sensitive operational endpoints—specifically mutating equipment maintenance status/history and deleting uploaded enterprise datasets—must be shielded behind role-based authorization checks (HTTP 401 for unauthenticated requests, HTTP 403 for insufficient roles). Passwords are stored exclusively as salted bcryptjs hashes rather than plaintext strings. Signed Bearer session tokens use HMAC-SHA256 with a 12-hour expiration window and reside strictly in browser JavaScript memory (never in localStorage or sessionStorage) to minimize cross-site scripting token persistence risks. Third-party API secrets such as GEMINI_API_KEY remain confined to server-side environment variables and are never transmitted to the client bundle. Table 3.3 summarizes the RBAC permission matrix.',
        },
        {
          type: 'table',
          num: '3.3',
          title: 'Role-Based Access Control (RBAC) Permission Matrix',
          headers: ['Platform Operation / Endpoint', 'ADMIN', 'MINE_MANAGER', 'GEOLOGIST', 'OPERATOR'],
          rows: [
            ['View Dashboards, GIS, 3D Twin & Forecasts', 'Allowed', 'Allowed', 'Allowed', 'Allowed'],
            ['Run Reserve, Forecast & Simulation Models', 'Allowed', 'Allowed', 'Allowed', 'Allowed'],
            ['Upload & Clean CSV / Excel Datasets', 'Allowed', 'Allowed', 'Allowed', 'Allowed'],
            ['Switch DEMO / REAL Mode & Export Reports', 'Allowed', 'Allowed', 'Allowed', 'Allowed'],
            ['Update Recommendation Workflow Status', 'Allowed', 'Allowed', 'Allowed', 'Allowed'],
            ['Log Equipment Maintenance (POST /maintenance)', 'Allowed', 'Allowed', 'Denied (403)', 'Allowed'],
            ['Delete Uploaded Dataset (DELETE /datasets/:id)', 'Allowed', 'Allowed', 'Allowed', 'Denied (403)'],
            ['Initial First-Run Admin Account Claim', 'Claim Once', 'N/A', 'N/A', 'N/A'],
          ],
          colWidths: [2.7, 0.85, 1.05, 0.9, 0.85],
          fontSize: 8.1,
        },
        { type: 'h2', num: '3.7', title: 'Feasibility Study' },
        {
          type: 'h3',
          num: '3.7.1',
          title: 'Technical Feasibility',
        },
        {
          type: 'p',
          text: 'All required technologies—React 19, TypeScript, Tailwind CSS v4, Express, Node.js 22, Three.js, Zod, ExcelJS, jsPDF, bcryptjs, and @google/genai—are mature, open-standard, widely documented, and verified directly inside the target runtime environment. Because statistical and ML inference executes via deterministic TypeScript mathematical engines in server/mlEngine.ts without fragile external Python binary bridges, deployment remains lightweight, reliable, and free from cross-language serialization failures.',
        },
        {
          type: 'h3',
          num: '3.7.2',
          title: 'Operational and Economic Feasibility',
        },
        {
          type: 'p',
          text: 'Operationally, mining engineers interact through familiar web dashboards, slider controls, interactive maps, and downloadable PDF/Excel reports requiring zero coding knowledge or workstation CAD licenses. Economically, the platform leverages open-source frameworks with zero per-seat proprietary licensing fees; even modest reductions in unplanned excavator or crusher downtime (recovering 500 to 1,500 tonnes of manganese ore per month across six mines) rapidly outweigh modest cloud hosting and API costs.',
        },
        {
          type: 'figure',
          num: '3.1',
          title: 'Twelve-Week Project Development, Verification, and Documentation Schedule (Gantt Chart)',
          chartId: 'fig3_1_gantt',
          heightPt: 185,
        },
      ],
    },

    // =========================================================================
    // CHAPTER 4 — SYSTEM ARCHITECTURE AND DESIGN
    // =========================================================================
    {
      label: 'CHAPTER 4',
      title: 'SYSTEM ARCHITECTURE AND DESIGN',
      tocPrefix: '4',
      blocks: [
        { type: 'h2', num: '4.1', title: 'High-Level Three-Tier Full-Stack Architecture' },
        {
          type: 'p',
          text: 'The MOIL AI Mining Intelligence Platform adopts a clean, decoupled three-tier full-stack web architecture hosted through a unified Node.js + Express entrypoint (server.ts) bound to port 3000. During development, Express mounts Vite middleware to serve TypeScript/React modules seamlessly on the same origin, eliminating cross-origin resource sharing (CORS) misconfigurations and cookie/header issues inside embedded preview frames. In production builds (npm run build followed by node server.ts), Vite compiles the single-page application into static assets under dist/, which Express serves alongside the RESTful /api/* routes.',
        },
        {
          type: 'p',
          text: 'The three logical tiers enforce strict separation of concerns: (1) the Presentation Tier handles user interaction, SVG chart rendering, Three.js WebGL 3D scenes, keyboard navigation, and PDF/CSV client downloads; (2) the Application and API Tier executes Zod request validation, role-based authentication guards, deterministic ML/statistical inference engines, ExcelJS binary spreadsheet parsing/generation, and server-side Gemini API calls; and (3) the Data and Persistence Tier manages isolated DEMO and REAL datasets, operational state snapshots, credentials hashes, saved simulations, generated reports, and immutable audit trail records.',
        },
        {
          type: 'figure',
          num: '4.1',
          title: 'End-to-End Three-Tier Full-Stack System Architecture Diagram',
          chartId: 'fig4_1_architecture',
          heightPt: 205,
        },
        { type: 'h2', num: '4.2', title: 'Frontend Application Shell and Modular Design' },
        {
          type: 'p',
          text: 'The frontend application shell (src/App.tsx) implements an enterprise dashboard workspace featuring a collapsible grouped sidebar, contextual breadcrumb header, Demo/Real Data Mode toggle, Light/Dark theme switch, unread alert badge indicator, Global Search trigger (Cmd/Ctrl+K), and Account Sign-In/Claim modal. Navigation metadata is centralized inside src/config/navigation.ts, organizing fifteen functional screens into five intuitive domain groups as detailed in Table 4.1.',
        },
        {
          type: 'table',
          num: '4.1',
          title: 'Frontend Navigation Groups and Module Mapping (15 Application Modules)',
          headers: ['Group', 'Module ID', 'Display Label', 'Primary Source View', 'Core Analytical Function'],
          rows: [
            ['Overview', 'dashboard', 'Executive Dashboard', 'DashboardView.tsx', 'Enterprise KPIs, charts & heatmaps'],
            ['Overview', 'digital-twin', 'Mining Digital Twin', 'AdvancedViews.tsx', '3D mine topology + telemetry dock'],
            ['Geoscience', 'exploration', 'Exploration & GIS', 'ExplorationView.tsx', 'Satellite indices & borehole map'],
            ['Geoscience', 'reserves', 'AI Reserve Estimation', 'ReserveView.tsx', 'Volumetric calc & depth profile'],
            ['Geoscience', 'geology-3d', '3D Block Model', 'AdvancedViews.tsx', 'Orebody voxels & drillholes'],
            ['Production AI', 'forecasting', 'Shortfall Prediction', 'ForecastingView.tsx', '4 ML models & rolling backtest'],
            ['Production AI', 'root-cause', 'Explainable Root Cause', 'RootCauseView.tsx', 'SHAP waterfall & narratives'],
            ['Production AI', 'simulation', 'What-If Simulation', 'SimulationView.tsx', '8-slider scenario elasticity'],
            ['Operations', 'equipment', 'Equipment Intelligence', 'EquipmentView.tsx', 'Fleet health & maintenance log'],
            ['Operations', 'recommendations', 'Optimization Engine', 'RecommendationsView.tsx', '6-state workflow & recovery'],
            ['Operations', 'alerts', 'Alerts & Notifications', 'AlertsView.tsx', 'Priority queue & dispatch config'],
            ['Governance', 'data-management', 'Data Management', 'DataManagementView.tsx', 'Upload, map, validate & clean'],
            ['Governance', 'reports', 'Reporting & Export', 'ReportsView.tsx', 'PDF, Excel & CSV engineering reports'],
            ['Governance', 'assistant', 'AI Mining Assistant', 'AdvancedViews.tsx', 'Gemini grounded operational QA'],
            ['Governance', 'audit-log', 'Audit & Activity Log', 'AdvancedViews.tsx', 'Immutable user/model action trail'],
          ],
          colWidths: [1.0, 1.05, 1.4, 1.45, 1.85],
          fontSize: 7.7,
        },
        { type: 'h2', num: '4.3', title: 'Backend API Gateway and Express Service Layer' },
        {
          type: 'p',
          text: 'The backend service layer (server.ts) exposes over thirty structured REST endpoints partitioned by operational domain. An express.json({ limit: "8mb" }) body parser supports base64-encoded Excel/CSV uploads without overflowing default payload ceilings. Security hardening middleware attaches standard headers including X-Content-Type-Options: nosniff and Referrer-Policy: strict-origin-when-cross-origin to every HTTP response. Input payloads pass through strict Zod validation schemas (reservePredictSchema, forecastSchema, simulationSchema, maintenanceSchema, recommendationPatchSchema, and uploadDatasetSchema) enforcing numeric bounds, enum membership, and string length limits before any state mutation or computation executes.',
        },
        { type: 'h2', num: '4.4', title: 'Data Flow Architecture and State Persistence Strategy' },
        {
          type: 'p',
          text: 'Figure 4.2 depicts the Level-1 Data Flow Diagram illustrating how mining executives, geologists, and data engineers interact with four core backend processes—Filter and KPI Aggregation, AI/ML Inference, Data Validation and Cleaning, and Reporting/AI QA—backed by three logical data stores. Persistence is encapsulated in the singleton platformStore (server/store.ts), which serializes platform state atomically to /tmp/moil_platform_state_v1.json on every mutation (such as dataset uploads, maintenance logs, recommendation transitions, alert acknowledgements, saved simulations, generated reports, and audit entries). This guarantees seamless continuity across server restarts while remaining zero-configuration and portable.',
        },
        {
          type: 'figure',
          num: '4.2',
          title: 'Level-1 Data Flow Diagram (DFD) of the MOIL AI Mining Intelligence Platform',
          chartId: 'fig4_2_dfd',
          heightPt: 190,
        },
        { type: 'h2', num: '4.5', title: 'Security Architecture and Server-Side Credential Isolation' },
        {
          type: 'p',
          text: 'To prevent unauthorized modification of maintenance logs or accidental deletion of uploaded mining datasets, the platform implements a streamlined yet robust first-run claim and login flow. When no ADMIN_PASSCODE environment variable is set and no admin credential exists in the store, GET /api/auth/status signals adminSetupRequired: true, allowing the project owner to claim the initial operator account once via POST /api/auth/claim-admin. The backend hashes the password using bcryptjs (salt rounds = 10) and refuses subsequent claim requests with HTTP 409 Conflict. Subsequent logins validate against either the environment passcode or the stored bcrypt hash and return an HMAC-SHA256 signed Bearer token stored in an in-memory Map with a 12-hour TTL. Figure 4.3 illustrates the complete request sequence.',
        },
        {
          type: 'figure',
          num: '4.3',
          title: 'Authentication, Session Lifecycle, and RBAC Authorization Sequence Diagram',
          chartId: 'fig4_3_auth_seq',
          heightPt: 190,
        },
        { type: 'h2', num: '4.6', title: 'Design System, Accessibility, and Visual Ergonomics' },
        {
          type: 'p',
          text: 'The visual identity draws from industrial executive operations design: deep navy (#0B1120) and charcoal slate (#1E293B) anchor navigation surfaces, warm manganese amber (#D97706) highlights primary analytical actions and key thresholds, emerald (#16A34A) signals validated reserves and target attainment, and crimson (#DC2626) denotes critical equipment breakdowns and shortfall risks. Typography pairs Plus Jakarta Sans for clean section headers, DM Sans for dense analytical labels, and JetBrains Mono with tabular numerals (tabular-nums) for exact alignment of tonnes, grades, coordinates, and percentages. Both light and dark themes operate cleanly via Tailwind CSS v4 custom variants (@custom-variant dark (&:where(.dark, .dark *))). To minimize visual clutter, reusable primitives in EnterprisePrimitives.tsx avoid decorative pulsing dots, heavy left-edge stripes, and oversized status badges, preferring crisp inline text severity labels separated by clean typographic dividers.',
        },
        { type: 'h2', num: '4.7', title: 'Deployment Topology and Runtime Environment Constraints' },
        {
          type: 'p',
          text: 'The application is engineered specifically for containerized cloud execution (Cloud Run / Node.js 22 hosting) behind an HTTPS reverse proxy forwarding traffic to port 3000 bound to 0.0.0.0. Hot Module Replacement (HMR) respects DISABLE_HMR=true to prevent flickering during automated builds. Secret configuration resides solely in environment variables documented in .env.example (GEMINI_API_KEY and APP_URL, plus optional ADMIN_PASSCODE and SESSION_SECRET). Furthermore, Three.js viewports inspect WebGL renderer strings to detect software rasterizers, capping pixel ratios and falling back smoothly to on-demand rendering so remote virtual browsers render reliably without GPU stalls.',
        },
        { type: 'h2', num: '4.8', title: 'Key Software Design Patterns and Scalability Summary' },
        {
          type: 'p',
          text: 'Table 4.2 documents the core architectural and software design patterns employed across the frontend and backend layers to preserve long-term maintainability, testability, and operational resilience as additional MOIL leases or sensor streams are onboarded.',
        },
        {
          type: 'table',
          num: '4.2',
          title: 'Core Architectural and Design Patterns Applied Across the Platform',
          headers: ['Design Pattern', 'Implementation Location', 'Engineering Problem Solved'],
          rows: [
            ['Singleton Store', 'server/store.ts (platformStore)', 'Centralized consistent JSON persistence & audit writes'],
            ['Pure Functional Engine', 'server/mlEngine.ts', 'Deterministic, side-effect-free reserve/forecast/SHAP math'],
            ['Middleware Guard Chain', 'server.ts (requireAuthorized)', 'Declarative role enforcement (401/403) on sensitive routes'],
            ['Schema-First Boundary', 'server.ts (Zod schemas)', 'Rejects malformed or out-of-range payloads pre-execution'],
            ['Proxy / BFF Pattern', 'server/geminiAssistant.ts', 'Hides GEMINI_API_KEY & shapes live JSON context server-side'],
            ['Container / Primitive UI', 'EnterprisePrimitives.tsx', 'Consistent KPI cards, severity labels & dark-mode parity'],
            ['On-Demand WebGL Render', 'Geology3D / DigitalTwin', 'Zero idle GPU/CPU drain; crisp renders on software WebGL'],
          ],
          colWidths: [1.55, 1.95, 2.85],
          fontSize: 7.9,
        },
        {
          type: 'p',
          text: 'From a horizontal scalability standpoint, separating stateless API handlers from stateful persistence allows future migration of platformStore to managed PostgreSQL/PostGIS or Cloud Firestore without altering React components or Zod validation contracts. Similarly, isolating ExcelJS parsing behind /api/spreadsheet/* protects client devices from memory exhaustion while keeping production browser bundles compact and fast to load over regional mine-site network links.',
        },
      ],
    },
  ];
}
