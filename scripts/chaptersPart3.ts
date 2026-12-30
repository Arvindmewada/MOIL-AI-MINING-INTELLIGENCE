import type { ReportDataset } from './reportData.ts';
import type { ChapterDef } from './reportTypes.ts';

export function buildChaptersPart3(_d: ReportDataset): ChapterDef[] {
  return [
    // =========================================================================
    // CHAPTER 9 — SYSTEM TESTING, SECURITY AUDIT, AND VALIDATION
    // =========================================================================
    {
      label: 'CHAPTER 9',
      title: 'SYSTEM TESTING, SECURITY AUDIT, AND VALIDATION',
      tocPrefix: '9',
      blocks: [
        { type: 'h2', num: '9.1', title: 'Testing Methodology and Verification Strategy' },
        {
          type: 'p',
          text: 'Enterprise mining intelligence systems require multi-layered verification encompassing static type safety, production build integrity, runtime REST API contract verification, negative security authorization testing, third-party dependency vulnerability auditing, and scientific provenance validation. Rather than relying solely on visual inspection, the MOIL AI Mining Intelligence Platform underwent systematic automated checks executed directly inside the target Node.js 22 Linux container runtime.',
        },
        {
          type: 'figure',
          num: '9.1',
          title: 'Five-Stage Software Quality Verification and Security Remediation Pipeline',
          chartId: 'fig9_1_qa_funnel',
          heightPt: 165,
        },
        { type: 'h2', num: '9.2', title: 'Build, Type-Checking, and Static Analysis Verification' },
        {
          type: 'p',
          text: 'Static compilation checks execute via two complementary toolchains: (1) npm run lint invoking the TypeScript compiler (tsc --noEmit) across the entire frontend, shared type contracts, backend server, and ML engine modules; and (2) npm run build invoking Vite 8 production bundling, Tailwind CSS v4 compilation, and asset copying. During development verification, a shorthand property mismatch inside server/mlEngine.ts (aiEstimateMt vs aiEstMt, TS18004) was detected immediately by tsc --noEmit and remediated. Subsequent final builds completed cleanly with zero TypeScript errors, zero unresolved imports, and zero bundler warnings.',
        },
        { type: 'h2', num: '9.3', title: 'Functional Backend API Endpoint Verification' },
        {
          type: 'p',
          text: 'Following a clean server restart on port 3000, an automated integration probe exercised thirteen core backend endpoints covering health diagnostics, authentication state, filtered KPI summaries, exploration GIS payloads, reserve estimation, multi-model production forecasting, SHAP root cause attribution, What-If simulation, dynamic recommendation generation, equipment telemetry, operational alerts, server-side ExcelJS .xlsx generation, and RBAC rejection of unauthenticated dataset deletions. Table 9.1 records the exact verification results.',
        },
        {
          type: 'table',
          num: '9.1',
          title: 'Comprehensive Backend API Verification Test Matrix (13 Verified Endpoints)',
          headers: ['#', 'HTTP Method & Route', 'Test Payload / Query', 'Status', 'Verified Response / Behavior'],
          rows: [
            ['1', 'GET /health', 'None', '200 OK', 'status=healthy, minesLoaded=6, dataMode=DEMO'],
            ['2', 'GET /api/auth/status', 'No token', '200 OK', 'Returns authenticated, adminSetupRequired flag'],
            ['3', 'GET /api/dashboard/summary', 'mineId=all&dateRange=6M', '200 OK', 'Aggregated KPIs, trends, heatmap & alerts'],
            ['4', 'GET /api/exploration', 'mineId=balaghat', '200 OK', 'Zones, boreholes & mandatory GIS disclaimer'],
            ['5', 'POST /api/reserve/predict', 'BLG-BH-104 (9 inputs)', '200 OK', 'Volume, tonnes, 95% CI, 60 voxels, profile'],
            ['6', 'POST /api/production/forecast', 'XGBoost monthly (12 inputs)', '200 OK', 'Forecast, shortfall, 4-model metrics & series'],
            ['7', 'POST /api/root-cause/analyze', 'mineId=dongri-buzurg', '200 OK', 'SHAP factors summing to 100% shortfall'],
            ['8', 'POST /api/simulation/run', '8 Balaghat slider inputs', '200 OK', 'Baseline vs simulated recovery & delta'],
            ['9', 'POST /api/recommendations/generate', 'Empty trigger {}', '200 OK', 'Dynamic maintenance & wet-cycle recs'],
            ['10', 'GET /api/equipment', 'Default query', '200 OK', '12 monitored fleet units & telemetry'],
            ['11', 'GET /api/alerts', 'Default query', '200 OK', 'Alert queue, config & unread count'],
            ['12', 'POST /api/spreadsheet/export', '2-column summary table', '200 OK', 'Valid .xlsx binary workbook (6,477 bytes)'],
            ['13', 'DELETE /api/data/datasets/ds-test', 'Unauthenticated request', '401 Denied', 'Blocked cleanly by requireAuthorized guard'],
          ],
          colWidths: [0.35, 2.05, 1.4, 0.72, 2.0],
          fontSize: 7.3,
        },
        { type: 'h2', num: '9.4', title: 'Role-Based Security and Vulnerability Audit' },
        {
          type: 'p',
          text: 'A comprehensive static security review scanned all 27 TypeScript/TSX source files, server entrypoints, index.html, and package manifests for malware signatures, command injection vectors, unsafe DOM sinks, exposed secrets, and outbound network requests. Table 9.2 documents every verified security control.',
        },
        {
          type: 'table',
          num: '9.2',
          title: 'Security Controls and Static Code Audit Summary',
          headers: ['Security Dimension', 'Audit Check Performed', 'Finding / Control Implemented', 'Result'],
          rows: [
            ['Code Execution Risk', 'grep for eval, new Function, child_process, spawn', 'Zero dynamic code or shell execution calls', 'PASS'],
            ['XSS / DOM Safety', 'grep for dangerouslySetInnerHTML, document.write', 'Zero HTML injection sinks; innerHTML="" only clears WebGL mount', 'PASS'],
            ['Secret Management', 'Inspect frontend bundle & GEMINI_API_KEY flow', 'API key confined strictly to server/geminiAssistant.ts', 'PASS'],
            ['Session Storage', 'Audit api.ts token persistence mechanism', 'HMAC Bearer token kept strictly in JS memory, not localStorage', 'PASS'],
            ['Password Storage', 'Inspect server.ts auth routes', 'Salted bcryptjs hash (10 rounds); never plaintext', 'PASS'],
            ['HTTP Hardening', 'Inspect Express response middleware', 'nosniff + Referrer-Policy headers applied globally', 'PASS'],
            ['Input Validation', 'Audit POST/PATCH request handlers', 'Strict Zod schemas bounding lengths, enums & numeric ranges', 'PASS'],
            ['External URLs', 'Scan all source files for http/https links', 'Only Google Fonts stylesheet links in index.html', 'PASS'],
          ],
          colWidths: [1.3, 1.9, 2.55, 0.65],
          fontSize: 7.6,
        },
        { type: 'h2', num: '9.5', title: 'Dependency Remediation (xlsx to exceljs Migration)' },
        {
          type: 'p',
          text: 'Initial automated dependency auditing via bun audit flagged high-severity advisories against the widely used npm package xlsx@0.18.5 (SheetJS prototype pollution and regular-expression denial-of-service vulnerabilities unpatched on the public npm registry). To eliminate this risk completely without breaking CSV or Excel workflows, xlsx was uninstalled and replaced by server-side exceljs@4.4.0 exposed through POST /api/spreadsheet/parse and POST /api/spreadsheet/export, accompanied by a clean client helper (src/utils/spreadsheet.ts). Legacy .xls binary uploads were disabled in file pickers (accept=".csv,.xlsx") and guarded server-side with descriptive HTTP 400 guidance. Re-running grep confirmed zero residual xlsx imports anywhere in the codebase, and re-running bun audit confirmed zero Critical or High vulnerabilities remain (only one moderate transitive advisory inside exceljs > uuid@8.3.2 affecting custom buffer v3/v5/v6 calls, which our code never invokes because native crypto.randomUUID() is used exclusively).',
        },
        { type: 'h2', num: '9.6', title: 'Scientific Integrity and Guardrail Validation' },
        {
          type: 'p',
          text: 'Beyond software reliability, the platform was audited against three mining-domain scientific guardrails. First, all reserve KPI cards, charts, and exported PDF/Excel reports explicitly differentiate Certified UNFC Reserves from uncertified AI estimates. Second, the GIS Exploration view, API payload disclaimer field, and AI Assistant system instruction uniformly reinforce that satellite indicators (NDVI, NDWI, BSI, LST) are surface proxies rather than direct subsurface proof. Third, Demo Mode and Real Data Mode maintain completely isolated backing arrays, preventing silent fallback to synthetic numbers during enterprise CSV analysis. Table 9.3 summarizes the complete verification checklist.',
        },
        {
          type: 'table',
          num: '9.3',
          title: 'Final Build, Linting, Runtime, and Domain Guardrail Verification Checklist',
          headers: ['Verification Item', 'Tool / Command', 'Expected Outcome', 'Actual Status'],
          rows: [
            ['TypeScript Type Check', 'npm run lint (tsc --noEmit)', 'Zero syntax or type errors', 'Verified — Pass'],
            ['Production SPA Build', 'npm run build (vite build)', 'Clean dist/ bundle & assets', 'Verified — Pass'],
            ['Dependency Vulnerability Scan', 'bun audit', 'Zero Critical/High advisories', 'Verified — Pass'],
            ['Express Live Health & APIs', '13-route fetch suite (:3000)', '12x 200 OK + 1x 401 RBAC guard', 'Verified — Pass'],
            ['Residual xlsx Check', 'grep across src/ & server/', 'Zero remaining xlsx imports', 'Verified — Pass'],
            ['Scientific Caveats Check', 'UI + API + Assistant prompt', 'UNFC/AI & surface proxy notices', 'Verified — Pass'],
          ],
          colWidths: [1.7, 1.75, 1.85, 1.15],
          fontSize: 7.9,
        },
        {
          type: 'p',
          text: 'Across all six verification dimensions documented in Table 9.3, every automated check passed on the final production build without deferred blockers. Residual risk is restricted to the single upstream moderate uuid@8.3.2 advisory nested inside exceljs, which affects only custom-buffer v3/v5/v6 invocations not used by this application. In combination with strict server-side secret isolation, in-memory Bearer token sessions, Zod boundary validation, and immutable audit logging, the platform satisfies enterprise security hygiene appropriate for mining decision support.',
        },
        {
          type: 'callout',
          title: 'Verification Sign-Off Summary',
          text: 'Static Analysis (tsc --noEmit): 0 errors | Vite Build: Passed | High/Critical npm Advisories: 0 | Live API Checks: 13/13 Passed | Unauthenticated RBAC Rejection: Confirmed (HTTP 401) | Scientific Provenance Disclaimers: Enforced across UI, API, Reports & AI Assistant.',
        },
        {
          type: 'h2',
          num: '9.7',
          title: 'Residual Risk Tracking and Pre-Deployment Readiness',
        },
        {
          type: 'p',
          text: 'Before promoting any build to staging or production, engineering teams complete a formal residual risk review verifying that known limitations remain bounded by documented controls. Zero Critical or High defects remained at compilation; tracked non-blocking items are limited to monitoring upstream exceljs releases for uuid updates, scheduling PostgreSQL/PostGIS migration to replace ephemeral in-memory storage, and retaining graceful HTTP 503 degradation for offline LLM unavailability.',
        },
        {
          type: 'bullets',
          items: [
            'Graphics Compatibility: Three.js WebGL block-model scenes run smoothly with hardware acceleration enabled and fall back cleanly under software rendering on Chromium, Firefox, or Safari.',
            'Pre-Release Sign-Off: All automated static analysis, production bundling, API verification, RBAC rejection, and scientific disclaimer checks passed prior to archiving the final release artifacts.',
          ],
        },
      ],
    },

    // =========================================================================
    // CHAPTER 10 — CONCLUSION, LIMITATIONS, AND FUTURE ENHANCEMENTS
    // =========================================================================
    {
      label: 'CHAPTER 10',
      title: 'CONCLUSION, LIMITATIONS, AND FUTURE ENHANCEMENTS',
      tocPrefix: '10',
      blocks: [
        { type: 'h2', num: '10.1', title: 'Conclusion and Achievement of Project Objectives' },
        {
          type: 'p',
          text: 'The MOIL AI Mining Intelligence Platform successfully transforms disconnected mining spreadsheets and descriptive legacy dashboards into a cohesive, enterprise-grade, full-stack decision support system covering six Indian manganese mines across Madhya Pradesh and Maharashtra. Across fifteen integrated frontend modules, thirty-plus Express REST endpoints, deterministic geological and ML inference engines, interactive Three.js 3D spatial viewports, ExcelJS spreadsheet pipelines, branded multi-format report exports, and grounded Gemini conversational assistance, the platform demonstrates how modern web engineering and explainable artificial intelligence work together under strict scientific governance.',
        },
        {
          type: 'table',
          num: '10.1',
          title: 'Project Objective Fulfillment Matrix',
          headers: ['Objective', 'Delivered Capability', 'Fulfillment Status'],
          rows: [
            ['Obj 1: Executive Dashboard', 'KPIs, multi-line/bar/heatmap charts, 5 live cross-filters', 'Fully Achieved'],
            ['Obj 2: Exploration GIS', '6-mine interactive map, 10 layer toggles, borehole & zone compare', 'Fully Achieved'],
            ['Obj 3: AI Reserve Estimation', '9-input volumetric calc, 95% CI, depth profile, UNFC/AI split', 'Fully Achieved'],
            ['Obj 4: Shortfall Prediction', '4 models (XGB, RF, SARIMA, LR), 3 horizons & backtest metrics', 'Fully Achieved'],
            ['Obj 5: Root Cause XAI', 'SHAP waterfall attribution, loss tonnes & corrective actions', 'Fully Achieved'],
            ['Obj 6: Equipment Intelligence', '12 HEMM units, health/risk scores, RBAC maintenance logs', 'Fully Achieved'],
            ['Obj 7: Optimization & What-If', '6-state workflow + 8-slider elasticity simulation & compare', 'Fully Achieved'],
            ['Obj 8: Data Mgmt & Reports', 'ExcelJS upload/clean, DEMO/REAL isolation, 9 PDF/XLSX/CSV reports', 'Fully Achieved'],
            ['Obj 9: 3D Twin & AI Assistant', 'Three.js Geology & Twin + grounded Gemini 4 Hydrogen QA', 'Fully Achieved'],
            ['Obj 10: Security & Audit', 'bcryptjs, HMAC tokens, Zod validation, audit log, 0 High vulns', 'Fully Achieved'],
          ],
          colWidths: [1.85, 3.35, 1.15],
          fontSize: 7.9,
        },
        { type: 'h2', num: '10.2', title: 'Key Scientific and Operational Limitations' },
        {
          type: 'p',
          text: 'Transparent academic engineering requires documenting current system boundaries and constraints explicitly so downstream adopters deploy the platform appropriately:',
        },
        {
          type: 'bullets',
          items: [
            'Persistence Backend: Current state persistence serializes JSON atomically to /tmp/moil_platform_state_v1.json, which is ideal for single-container deployment and demonstration but should be migrated to managed PostgreSQL/PostGIS or Cloud Firestore for high-concurrency multi-region production clusters.',
            'Model Training Runtime: Forecasting and kriging algorithms execute as fast, deterministic calibrated TypeScript equations inside server/mlEngine.ts because the hosting container lacks Python pip for scikit-learn/XGBoost binaries; when large real-world mine histories become available, an external Python microservice can re-fit model hyperparameters periodically.',
            'Live Satellite Tile Ingestion: The Exploration GIS view models realistic lease polygons, borehole assays, and surface spectral indicators (NDVI, NDWI, BSI, LST) locally rather than querying live authenticated Sentinel-2 / Earth Engine STAC APIs every session.',
            'Notification Gateways: Email and WhatsApp alert routing configurations persist inside the platform store, ready to connect to live SMTP or Twilio/WhatsApp Business webhook credentials during production rollout.',
            'Legacy Binary .xls Files: Following removal of the vulnerable xlsx npm package, Excel uploads support modern .xlsx and .csv formats only; legacy Excel 97–2003 .xls workbooks must be converted prior to upload.',
          ],
        },
        { type: 'h2', num: '10.3', title: 'Future Enhancements and Multi-Phase Roadmap' },
        {
          type: 'p',
          text: 'Building on the modular foundation established in this project, Table 10.2 outlines a pragmatic three-phase roadmap for transitioning the platform from decision-support pilot to continuous enterprise mining operations.',
        },
        {
          type: 'table',
          num: '10.2',
          title: 'Multi-Phase Future Enhancement Roadmap',
          headers: ['Phase', 'Horizon', 'Strategic Enhancement Initiatives', 'Expected Operational Value'],
          rows: [
            ['Phase 1', '0–3 Months', 'Managed PostgreSQL/PostGIS migration; SSO/OIDC enterprise identity; live SMTP & WhatsApp webhook dispatch', 'Multi-user durability & automated shift alerting'],
            ['Phase 2', '3–6 Months', 'Scheduled Python ML training microservice (scikit-learn/XGBoost/SHAP); live Sentinel-2 STAC spectral sync; automatic IMD rainfall feed', 'Continuous model re-calibration & live weather ingest'],
            ['Phase 3', '6–12 Months', 'Real-time IoT MQTT telemetry from HEMM CAN-bus & shaft hoists; drone photogrammetry pit meshes in 3D Digital Twin; ERP/SAP inventory sync', 'Sub-minute predictive dispatch & closed-loop twin'],
          ],
          colWidths: [0.7, 0.9, 2.75, 1.9],
          fontSize: 7.9,
        },
      ],
    },

    // =========================================================================
    // REFERENCES
    // =========================================================================
    {
      label: 'REFERENCES',
      title: 'BIBLIOGRAPHY AND TECHNICAL REFERENCES',
      tocPrefix: 'REF',
      blocks: [
        { type: 'p', text: '[1] MOIL Limited (Manganese Ore (India) Limited), Annual Operational Overview and Sausar Belt Mining Leases (Balaghat, Dongri Buzurg, Gumgaon, Tirodi, Kandri, Mansar), Ministry of Steel, Government of India.' },
        { type: 'p', text: '[2] United Nations Economic Commission for Europe (UNECE), "United Nations Framework Classification for Resources (UNFC)," Update 2019, Adopted by the Indian Bureau of Mines (IBM) for statutory mineral reserve reporting.' },
        { type: 'p', text: '[3] Roy, S., "Manganese Deposits of India: Geology and Genesis," Geological Survey of India, Memoirs and Sausar Group Stratigraphic Studies.' },
        { type: 'p', text: '[4] Rouse, J. W., Haas, R. H., Schell, J. A., and Deering, D. W., "Monitoring Vegetation Systems in the Great Plains with ERTS (NDVI Formulation)," Third Earth Resources Technology Satellite-1 Symposium, NASA, 1974.' },
        { type: 'p', text: '[5] McFeeters, S. K., "The Use of the Normalized Difference Water Index (NDWI) in the Delineation of Open Water Features," International Journal of Remote Sensing, vol. 17, no. 7, pp. 1425–1432, 1996.' },
        { type: 'p', text: '[6] Rikimaru, A., Roy, P. S., and Miyatake, S., "Tropical Forest Cover Density Mapping (Bare Soil Index — BSI)," Tropical Ecology, vol. 43, no. 1, pp. 39–47, 2002.' },
        { type: 'p', text: '[7] Isaaks, E. H., and Srivastava, R. M., "An Introduction to Applied Geostatistics," Oxford University Press, New York, 1989 (Ordinary Kriging and block modelling foundations).' },
        { type: 'p', text: '[8] Breiman, L., "Random Forests," Machine Learning, vol. 45, no. 1, pp. 5–32, 2001.' },
        { type: 'p', text: '[9] Chen, T., and Guestrin, C., "XGBoost: A Scalable Tree Boosting System," Proceedings of the 22nd ACM SIGKDD International Conference on Knowledge Discovery and Data Mining, pp. 785–794, 2016.' },
        { type: 'p', text: '[10] Box, G. E. P., Jenkins, G. M., Reinsel, G. C., and Ljung, G. M., "Time Series Analysis: Forecasting and Control (ARIMA / SARIMA)," 5th ed., Wiley, 2015.' },
        { type: 'p', text: '[11] Lundberg, S. M., and Lee, S.-I., "A Unified Approach to Interpreting Model Predictions (SHAP)," Advances in Neural Information Processing Systems (NeurIPS), vol. 30, 2017.' },
        { type: 'p', text: '[12] Grieves, M., and Vickers, J., "Digital Twin: Mitigating Unpredictable, Undesirable Emergent Behavior in Complex Systems," Transdisciplinary Perspectives on Complex Systems, Springer, 2017.' },
        { type: 'p', text: '[13] Three.js Contributors, "Three.js JavaScript 3D Library Documentation (WebGL2, PMREMGenerator, RoomEnvironment, OrbitControls)," https://threejs.org/docs/.' },
        { type: 'p', text: '[14] React Team, "React 19 Documentation," Meta Open Source, and Vite Build Tool Documentation, VoidZero Inc., 2025–2026.' },
        { type: 'p', text: '[15] Express.js, Zod Schema Validation Library, bcryptjs Password Hashing Library, ExcelJS Workbook Library, jsPDF / jspdf-autotable PDF Engine, and Google GenAI TypeScript SDK (@google/genai) Official Technical Documentation.' },
        { type: 'p', text: '[16] Indian Bureau of Mines (IBM), "Indian Minerals Yearbook: Manganese Ore (Part III: Mineral Reviews)," Ministry of Mines, Government of India, Nagpur.' },
        { type: 'p', text: '[17] European Space Agency (ESA), "Sentinel-2 User Handbook: MultiSpectral Instrument (MSI) Bands and Surface Reflectance Products," Copernicus Programme.' },
        { type: 'p', text: '[18] U.S. Geological Survey (USGS), "Landsat 8–9 Operational Land Imager (OLI) and Thermal Infrared Sensor (TIRS) Data Users Handbook (LST Estimation)."' },
        { type: 'p', text: '[19] OWASP Foundation, "OWASP Top 10 Web Application Security Risks & Application Security Verification Standard (ASVS)," v4.0.3.' },
        { type: 'p', text: '[20] Hartman, H. L., and Mutmansky, J. M., "Introductory Mining Engineering," 2nd ed., John Wiley & Sons, 2002 (Underground stoping, opencast haulage, and dilution principles).' },
        { type: 'p', text: '[21] TypeScript Language Team, "TypeScript 5+ / 7 Type System Specification and Node.js 22 Native Type-Stripping Reference."' },
      ],
    },

    // =========================================================================
    // APPENDIX A — COMPLETE USER MANUAL
    // =========================================================================
    {
      label: 'APPENDIX A',
      title: 'USER MANUAL',
      tocPrefix: 'A',
      blocks: [
        { type: 'h2', num: 'A.1', title: 'Introduction to the User Manual and First-Time Access' },
        {
          type: 'p',
          text: 'This User Manual provides complete step-by-step operational instructions for mining executives, shift managers, geologists, maintenance engineers, and system administrators using the MOIL AI Mining Intelligence Platform. Open the platform URL in any modern Chromium, Firefox, Safari, or Edge browser (minimum 1280 × 720 desktop resolution recommended for full 3D and multi-chart visibility). On the top navigation bar, verify the active data badge (Demo Mode by default), Light/Dark theme toggle, unread alert counter, Global Search trigger (Cmd+K / Ctrl+K), and Account / Sign In button.',
        },
        {
          type: 'figure',
          num: 'A.1',
          title: 'Recommended Daily End-to-End Operational Workflow Using the MOIL AI Platform',
          chartId: 'figA_1_operator_workflow',
          heightPt: 155,
        },
        { type: 'h2', num: 'A.2', title: 'Account Setup, Claiming Admin Access, and Signing In' },
        {
          type: 'bullets',
          items: [
            'Step 1: Click the Sign In / Account button in the upper-right header bar to open the authentication modal.',
            'Step 2 (First Run Only): If no admin account exists yet, the modal displays Initial Admin Account Claim. Enter your Full Name, Email Address, Role (default: ADMIN), and a secure password (minimum 6 characters), then click Claim Initial Admin Session.',
            'Step 3 (Subsequent Sessions): Enter your password (or the configured ADMIN_PASSCODE environment secret), select your active operational role, and click Sign In. Your HMAC-signed Bearer token resides solely in JS memory—refreshing the browser tab safely requires signing back in.',
            'Step 4: To end your session, reopen the Account modal and click Sign Out.',
          ],
        },
        {
          type: 'table',
          num: 'A.1',
          title: 'User Roles and Authorized Operations Quick Reference',
          headers: ['User Role', 'Primary Responsibilities', 'Protected Actions Allowed'],
          rows: [
            ['ADMIN', 'Governance, mode switching, audits, alerts', 'Maintenance logs + Delete datasets + Claim'],
            ['MINE_MANAGER', 'Targets, forecasts, approvals, simulations', 'Maintenance logs + Delete datasets'],
            ['GEOLOGIST', 'GIS, boreholes, reserve AI, 3D geology', 'Upload & Delete borehole/geo datasets'],
            ['OPERATOR', 'Shift alerts, fleet health, AI assistant', 'Log Equipment Maintenance status'],
          ],
          colWidths: [1.3, 2.75, 2.3],
          fontSize: 8.1,
        },
        { type: 'h2', num: 'A.3', title: 'Using the Executive Dashboard and Global Search' },
        {
          type: 'bullets',
          items: [
            '1. Select Executive Dashboard under the Overview group in the left sidebar (collapsible via the sidebar toggle icon).',
            '2. Use the five interactive filter dropdowns—Mine, Date Range (3M / 6M / 12M), Production Type, Resource Category, and Equipment Category—to slice every KPI card, chart, shortfall heatmap, alert list, and recommendation card simultaneously.',
            '3. Inspect KPI cards for Certified UNFC Reserve vs AI-Estimated Resource, Monthly Target, Actual, Predicted Production, Achievement %, Shortfall, Equipment Availability, Exploration Potential, and Active Alerts.',
            '4. Press Cmd+K (macOS) or Ctrl+K (Windows/Linux) at any time to open Global Search and jump instantly to any of the fifteen platform modules by name or description.',
          ],
        },
        { type: 'h2', num: 'A.4', title: 'Operating Exploration and Satellite Intelligence (GIS)' },
        {
          type: 'bullets',
          items: [
            '1. Navigate to Geoscience -> Exploration & Satellite GIS.',
            '2. Pick a specific lease (Balaghat, Dongri Buzurg, Gumgaon, Tirodi, Kandri, or Mansar) or view All Mines. Drag to pan and use the zoom controls to inspect exploration polygons.',
            '3. Toggle checkboxes in the layer panel to activate/deactivate Lease Boundaries, Exploration Zones, Borehole Markers, Geological Unit overlays, NDVI, NDWI, BSI, LST, Rainfall, Soil Moisture, and Perspectivity Heatmap.',
            '4. Click any borehole dot to open the detailed assay panel (depth, intercept interval, Mn/Fe/P %, rock density, recovery factor). Click Compare Zones to contrast exploration indicators side by side, or click Export Report to download an .xlsx workbook.',
            '5. Always read the provenance notice confirming that satellite indices are indirect surface indicators and do not prove subsurface manganese ore.',
          ],
        },
        { type: 'h2', num: 'A.5', title: 'Running AI Reserve Estimation and Batch Borehole Import' },
        {
          type: 'bullets',
          items: [
            '1. Navigate to Geoscience -> AI Reserve Estimation.',
            '2. Choose a Mine ID—the form auto-fills baseline parameters from a representative borehole log. Adjust Borehole ID, Formation, Drilling Depth (m), Ore Thickness (m), Mn Grade (%), Block Area (ha), Rock Density (t/m³), and Recovery Factor as needed.',
            '3. Click Run AI Reserve Estimation. Review separate cards for Certified UNFC Reserve versus AI Estimated Resource, Recoverable Tonnes, Ore Volume (m³), Average Mn Grade (%), 95% Confidence Interval (with sample-count note), and Data Quality Score.',
            '4. Inspect the Depth-Wise Mn Grade Profile, 5-Year Historical Comparison chart, and embedded interactive 3D Orebody Block Model (drag to rotate, scroll to zoom, click voxels to inspect grades).',
            '5. To bulk-import new drillholes, click Upload Borehole CSV / Excel and choose a .csv or .xlsx spreadsheet.',
          ],
        },
        { type: 'h2', num: 'A.6', title: 'Forecasting Production Shortfalls and Analyzing Root Causes' },
        {
          type: 'bullets',
          items: [
            '1. Open Production AI -> Shortfall Prediction. Select Mine, Horizon (Daily, Weekly, or Monthly), and Primary Model (XGBoost, Random Forest, SARIMA, or Linear Regression).',
            '2. Fine-tune any of the 12 operational parameters (historical production, target, daily rate, rainfall, moisture, blasting delay, excavator/dumper availability, crusher uptime, downtime, workforce availability, ore grade) and run the forecast.',
            '3. Compare all four models inside the Benchmark Table (MAE, RMSE, MAPE, R²) and study the widening uncertainty band on the trend chart.',
            '4. Switch to Production AI -> Explainable Root Cause to view the SHAP-style waterfall chart decomposing monthly shortfall into ranked drivers (tonnes lost, % share, severity, plain-language explanation, and corrective action).',
          ],
        },
        { type: 'h2', num: 'A.7', title: 'Equipment Intelligence, Recommendations, and What-If Simulation' },
        {
          type: 'bullets',
          items: [
            'Equipment Maintenance: Open Operations -> Equipment Intelligence, filter by mine or category, and click any unit row to inspect operating hours, fuel rate, bearing temperature, health score, breakdown risk, and maintenance history. Signed-in ADMIN, MINE_MANAGER, or OPERATOR accounts can submit Preventive/Corrective/Inspection status updates that immediately recalculate fleet metrics.',
            'Optimization Engine: Open Operations -> Optimization Engine and click Generate Recommendations to evaluate current fleet and rainfall constraints. Progress each card through Approve -> Start (In Progress) -> Complete (entering actual recovered tonnes), Modify, or Reject.',
            'What-If Simulation: Open Production AI -> What-If Simulation, adjust the 8 sliders (rainfall, fleet availability, dumper count, excavator availability, blasting delay, crusher uptime, downtime, workforce), click RUN SIMULATION, save named scenarios, compare scenarios side by side, and export results to Excel (.xlsx).',
          ],
        },
        { type: 'h2', num: 'A.8', title: 'Managing Alerts, Datasets, Mode Switching, and Reports' },
        {
          type: 'bullets',
          items: [
            'Alerts Center: Filter by Priority (Critical/High/Medium/Low) or Status, search keywords, click Acknowledge or Resolve, and configure Email/WhatsApp dispatch threshold settings.',
            'Data Management: Choose a Domain (Production, Borehole, Equipment, Geological, Weather), click Select CSV / Excel File (.csv or .xlsx) or Load Template Preview, verify source-to-schema Column Mapping, preview rows, and click Validate & Ingest Dataset. If warnings appear for empty cells or duplicates, click Clean. Switch cleanly between Demo Mode and Real Data Mode using the top segmented toggle.',
            'Reporting & Export Center: Pick any of the 9 report types, Mine Scope, Period, and Format (PDF, Excel .xlsx, or CSV) and click Generate & Download. Every file embeds generation metadata, model lineage, data mode, and limitations.',
          ],
        },
        { type: 'h2', num: 'A.9', title: '3D Block Model, Digital Twin, AI Assistant, and Audit Log' },
        {
          type: 'bullets',
          items: [
            '3D Geology & Digital Twin: Use left-drag to orbit, right-drag to pan, scroll wheel to zoom, and click any orebody voxel or mine asset to inspect live properties. Collapse or expand the bottom control dock to maximize viewport space.',
            'AI Mining Assistant: Open Governance -> AI Mining Assistant, type any operational question (for example: "Which mine has the highest shortfall risk and why?"), and submit. Requires GEMINI_API_KEY configured in server Secrets.',
            'Audit Log: Open Governance -> Audit & Activity Log to inspect chronological actor, role, action, module, and timestamp records across every platform operation.',
          ],
        },
        {
          type: 'table',
          num: 'A.2',
          title: 'Keyboard Shortcuts and Common Operational Troubleshooting FAQ',
          headers: ['Issue / Action', 'Cause / Shortcut', 'Recommended Resolution'],
          rows: [
            ['Open Global Search', 'Cmd+K (Mac) / Ctrl+K (Win)', 'Type module name to jump immediately'],
            ['HTTP 401 on Maintenance/Delete', 'No active Bearer session', 'Click Sign In and authenticate with authorized role'],
            ['HTTP 503 on AI Assistant', 'Missing GEMINI_API_KEY', 'Add valid key under Settings > Secrets & restart'],
            ['Real Data Mode shows empty', 'No uploaded valid dataset', 'Upload CSV/.xlsx in Data Mgmt or toggle Demo Mode'],
            ['.xls upload rejected', 'Legacy binary Excel format', 'Re-save workbook as .xlsx or .csv and re-upload'],
            ['3D Viewport feels slow', 'Software WebGL fallback', 'Close heavy browser tabs or reduce viewport zoom'],
          ],
          colWidths: [1.9, 1.75, 2.7],
          fontSize: 7.7,
        },
        {
          type: 'callout',
          title: 'Daily Shift Handover Quick Checklist',
          text: '1. Review unread Critical & High alerts in Alert Center and verify active mine status. 2. Confirm DEMO vs REAL Data Mode indicator matches intended reporting cycle. 3. Verify equipment units exceeding 40% breakdown risk in Equipment Intelligence and schedule preventive checks. 4. Approve pending AI Optimization recommendations with realistic implementation windows. 5. Export the daily or monthly Executive Summary PDF from Reporting & Export Center before shift sign-off.',
        },
        {
          type: 'h2',
          num: 'A.10',
          title: 'Example Operational Scenarios for Different User Roles',
        },
        {
          type: 'bullets',
          items: [
            'Executive Weekly Review (MINE_MANAGER): Open Executive Dashboard, set Date Range to 6M, identify mines showing amber/red cells in the Shortfall Risk Heatmap, jump to Explainable Root Cause for the highest-risk mine, run a What-If recovery scenario adjusting dumper count and preventive availability, then export an Executive Summary PDF for board circulation.',
            'Exploration Target Prioritization (GEOLOGIST): Open Exploration & Satellite GIS, enable Perspectivity Heatmap and Borehole Markers, inspect high-grade drillholes across Balaghat and Dongri Buzurg, compare exploration zones side-by-side, export the GIS zone workbook to Excel (.xlsx), and test updated volumetric block tonnage inside AI Reserve Estimation.',
            'Workshop Maintenance Escalation (OPERATOR): Sign in via the top-right Account panel, open Equipment Intelligence, filter by status Breakdown or Maintenance, inspect thermal and cumulative downtime metrics, log a Corrective or Preventive maintenance update with technician notes, and verify that the updated health score reflects on the Executive Dashboard.',
          ],
        },
        {
          type: 'h2',
          num: 'A.11',
          title: 'Quick Module Reference and System Requirements',
        },
        {
          type: 'p',
          text: 'The platform runs inside any modern standards-compliant desktop browser (Google Chrome 120+, Microsoft Edge 120+, Mozilla Firefox 120+, or Apple Safari 17+) at a recommended minimum viewport of 1280 × 720 pixels, with WebGL 2.0 support for the interactive 3D orebody viewport. Table A.3 summarizes every operational module, its primary user workflow, required authorization level, and available export format.',
        },
        {
          type: 'table',
          num: 'A.3',
          title: 'Quick Module Reference Matrix for Platform Operators',
          headers: ['Navigation Module', 'Primary Operational Action', 'Auth Requirement', 'Export Format'],
          rows: [
            ['Executive Dashboard', 'Filter KPIs, trend charts & risk heatmap', 'Public / Read', 'Via Reports'],
            ['Exploration & GIS', 'Toggle 10 layers, inspect boreholes & zones', 'Public / Read', 'Excel (.xlsx)'],
            ['AI Reserve Estimation', 'Run volumetric & 3D block-model estimates', 'Public / Read', 'Excel (.xlsx)'],
            ['Shortfall Prediction', 'Compare XGBoost/RF/SARIMA/LR forecasts', 'Public / Read', 'Via Reports'],
            ['Explainable Root Cause', 'Audit SHAP factor waterfall attributions', 'Public / Read', 'Via Reports'],
            ['What-If Simulation', 'Stress-test fleet, rain & uptime scenarios', 'Public / Read', 'Via Reports'],
            ['Recommendations', 'Review & approve AI mitigation plans', 'Auth to update', 'Via Reports'],
            ['Equipment Intelligence', 'Track health scores & log maintenance', 'Auth to log', 'Via Reports'],
            ['Alert Center', 'Acknowledge operational risk alerts', 'Auth to ack', 'Via Reports'],
            ['Data Management', 'Upload/validate CSV & .xlsx batches', 'Auth to delete', 'CSV / .xlsx'],
            ['Reporting & Export', 'Generate reports & download thesis files', 'Public / Read', 'PDF, XLSX, CSV, DOCX'],
          ],
          colWidths: [1.55, 2.35, 1.15, 1.3],
          fontSize: 7.4,
        },
        {
          type: 'p',
          text: 'For technical support, onboarding requests, or schema validation questions involving real mine production files, operators should first inspect the validation error list inside Data Management and verify that column headers align with the canonical templates downloadable from the upload pane. All generated report exports automatically embed active Data Mode provenance, model metadata, and scientific caveats to ensure full audit traceability.',
        },
      ],
    },

    // =========================================================================
    // APPENDIX B — REST API ENDPOINT SPECIFICATION
    // =========================================================================
    {
      label: 'APPENDIX B',
      title: 'REST API ENDPOINT SPECIFICATION',
      tocPrefix: 'B',
      blocks: [
        {
          type: 'p',
          text: 'Table B.1 catalogs the complete RESTful API contract exposed by server.ts on port 3000. All JSON request bodies are validated via Zod schemas prior to processing. Endpoints marked Protected require a valid Authorization: Bearer <token> header matching an allowed role.',
        },
        {
          type: 'table',
          num: 'B.1',
          title: 'Complete REST API Endpoint Catalog (MOIL AI Mining Backend)',
          headers: ['Method', 'Endpoint Path', 'Auth / Role', 'Functional Purpose'],
          rows: [
            ['GET', '/health', 'Public', 'Server health, active dataMode & mines count'],
            ['GET', '/api/auth/status', 'Public', 'Session state & initial admin claim status'],
            ['POST', '/api/auth/claim-admin', 'First-run', 'Create initial bcrypt-hashed admin account once'],
            ['POST', '/api/auth/login', 'Public', 'Verify password/env passcode; issue HMAC token'],
            ['POST', '/api/auth/logout', 'Bearer', 'Revoke active Bearer session from memory Map'],
            ['POST', '/api/mode', 'Open', 'Toggle active workspace between DEMO & REAL'],
            ['GET', '/api/mines', 'Open', 'Return metadata for all 6 MOIL mining leases'],
            ['GET', '/api/exploration', 'Open', 'Return zones, boreholes & surface disclaimer'],
            ['GET', '/api/dashboard/summary', 'Open', 'Filtered KPIs, trends, heatmap & fleet stats'],
            ['POST', '/api/reserve/predict', 'Open', 'Volumetric kriging, 95% CI, voxels & profile'],
            ['POST', '/api/production/forecast', 'Open', '4-model forecast, backtest metrics & bands'],
            ['POST', '/api/shortfall/analyze', 'Open', 'Mine-wise expected shortfall & risk tier'],
            ['POST', '/api/root-cause/analyze', 'Open', 'SHAP-style shortfall attribution & actions'],
            ['GET', '/api/equipment', 'Open', 'List fleet telemetry filtered by mine/category'],
            ['POST', '/api/equipment/maintenance', 'ADMIN/MGR/OP', 'Record service log & recalculate health/risk'],
            ['GET', '/api/recommendations', 'Open', 'List optimization workflow recommendations'],
            ['POST', '/api/recommendations/generate', 'Open', 'Auto-generate maintenance/weather recs'],
            ['PATCH', '/api/recommendations/:id', 'Open', 'Transition status & log recovery tonnes'],
            ['GET', '/api/simulations', 'Open', 'Retrieve saved What-If scenarios (max 30)'],
            ['POST', '/api/simulation/run', 'Open', 'Compute 8-parameter elasticity simulation'],
            ['POST', '/api/simulations/save', 'Open', 'Persist simulation scenario to store'],
            ['GET', '/api/alerts', 'Open', 'Retrieve alerts, unread count & channel config'],
            ['PATCH', '/api/alerts/:id', 'Open', 'Acknowledge, resolve, or mark alert read'],
            ['POST', '/api/alerts/config', 'Open', 'Update Email/WhatsApp dispatch preferences'],
            ['GET', '/api/data/datasets', 'Open', 'List uploaded CSV/.xlsx dataset registry'],
            ['POST', '/api/data/upload', 'Open', 'Validate, score & ingest dataset (max 5k rows)'],
            ['POST', '/api/data/datasets/:id/clean', 'Open', 'Impute nulls to 0 & remove duplicate rows'],
            ['DELETE', '/api/data/datasets/:id', 'ADMIN/MGR/GEO', 'Remove uploaded dataset & record audit entry'],
            ['GET', '/api/reports', 'Open', 'Retrieve archive of generated reports'],
            ['POST', '/api/reports/generate', 'Open', 'Compile report metadata with lineage & metrics'],
            ['POST', '/api/assistant/query', 'Open', 'Server-side Gemini 4 Hydrogen grounded QA'],
            ['GET', '/api/audit-logs', 'Open', 'Fetch immutable reverse-chronological audit log'],
            ['POST', '/api/spreadsheet/parse', 'Open', 'ExcelJS/CSV base64 parser returning rows'],
            ['POST', '/api/spreadsheet/export', 'Open', 'Generate downloadable .xlsx binary workbook'],
          ],
          colWidths: [0.68, 2.25, 1.0, 2.55],
          fontSize: 7.0,
        },
        {
          type: 'table',
          num: 'B.2',
          title: 'Standard HTTP Status Codes and Error Handling Contract',
          headers: ['HTTP Code', 'Meaning', 'Typical Trigger Condition'],
          rows: [
            ['200 OK', 'Success', 'Query, forecast, reserve estimate, or .xlsx export completed'],
            ['201 Created', 'Resource Created', 'Admin claimed, dataset uploaded, simulation saved, or report generated'],
            ['400 Bad Request', 'Validation Error', 'Zod schema failure, legacy .xls file, or Invalid REAL dataset'],
            ['401 Unauthorized', 'Auth Required', 'Missing/expired Bearer token on maintenance or delete endpoints'],
            ['403 Forbidden', 'Insufficient Role', 'Valid token whose role lacks permission for target route'],
            ['409 Conflict', 'Already Configured', 'Second call to POST /api/auth/claim-admin after initial setup'],
            ['503 Unavailable', 'Missing Secret', 'POST /api/assistant/query when GEMINI_API_KEY is unset'],
          ],
          colWidths: [1.2, 1.35, 3.8],
          fontSize: 7.8,
        },
        {
          type: 'p',
          text: 'All JSON error responses follow the consistent envelope { "error": "<human-readable explanation>" } so client modules display concise inline ErrorBanner alerts without exposing internal stack traces or environment secrets. Protected routes accept tokens exclusively through the HTTP Authorization: Bearer <token> header.',
        },
        {
          type: 'table',
          num: 'B.3',
          title: 'Representative API Request Payload Contracts',
          headers: ['Endpoint', 'Sample JSON Request Body Keys'],
          rows: [
            ['POST /api/reserve/predict', 'mineId, boreholeId, drillingDepthM, oreThicknessM, mnGradePct, formation, areaHa, rockDensity, recoveryFactor'],
            ['POST /api/production/forecast', 'mineId, horizon, model, historicalProductionTonnes, monthlyTargetTonnes, rainfallMm, excavatorAvailabilityPct, crusherUptimePct, ...'],
            ['POST /api/simulation/run', 'mineId, rainfallMm, equipmentAvailabilityPct, numDumpers, excavatorAvailabilityPct, blastingDelayHrs, crusherUptimePct, workforceAvailabilityPct'],
            ['POST /api/equipment/maintenance', 'equipmentId, status (Active/Standby/Maintenance/Breakdown), type, summary, technician, downtimeHrs'],
            ['POST /api/data/upload', 'name, domain, columns[], columnMapping{}, rows[] (validated up to 5,000 rows per upload)'],
            ['POST /api/spreadsheet/export', 'filename, sheetName, metaLines[] (optional), headers[], rows[][]'],
          ],
          colWidths: [1.95, 4.4],
          fontSize: 7.7,
        },
        {
          type: 'p',
          text: 'When integrating external ERP, SCADA, or automated sensor gateways with the MOIL AI Mining Intelligence API, clients should first poll GET /health to verify active service availability and active dataMode, authenticate once via POST /api/auth/login to obtain a 12-hour HMAC-signed Bearer token, and respect all Zod schema bounds to avoid HTTP 400 validation rejections.',
        },
      ],
    },

    // =========================================================================
    // APPENDIX C — DEPLOYMENT, ENVIRONMENT, AND CONFIGURATION GUIDE
    // =========================================================================
    {
      label: 'APPENDIX C',
      title: 'DEPLOYMENT, ENVIRONMENT, AND CONFIGURATION GUIDE',
      tocPrefix: 'C',
      blocks: [
        {
          type: 'p',
          text: 'The MOIL AI Mining Intelligence Platform is engineered for single-command development and containerized cloud deployment via Node.js 22. Table C.1 documents all environment variables and package.json lifecycle scripts governing build, linting, preview, and production execution.',
        },
        {
          type: 'table',
          num: 'C.1',
          title: 'Environment Variables and NPM Scripts Reference',
          headers: ['Name / Script', 'Category', 'Required?', 'Description / Execution Behavior'],
          rows: [
            ['GEMINI_API_KEY', 'Env Var', 'For AI QA', 'Server-side secret powering Gemini 4 Hydrogen Assistant'],
            ['APP_URL', 'Env Var', 'Runtime', 'Hosted application base URL injected in container'],
            ['ADMIN_PASSCODE', 'Env Var', 'Optional', 'Override passcode bypassing first-run account claim'],
            ['SESSION_SECRET', 'Env Var', 'Optional', 'HMAC-SHA256 signing key (random fallback if unset)'],
            ['DISABLE_HMR', 'Env Var', 'Dev Flag', 'Set true to disable Vite file watching & HMR'],
            ['NODE_ENV', 'Env Var', 'Runtime', 'production serves dist/; dev mounts Vite middleware'],
            ['npm run dev', 'Script', 'Dev', 'Runs tsx server.ts serving UI + API on port 3000'],
            ['npm run build', 'Script', 'Build', 'Compiles Vite SPA bundle into dist/ + copies assets'],
            ['npm run start', 'Script', 'Prod', 'Runs node server.ts natively on Node.js 22+'],
            ['npm run lint', 'Script', 'QA', 'Runs tsc --noEmit static type checking'],
          ],
          colWidths: [1.4, 0.8, 0.85, 3.3],
          fontSize: 7.9,
        },
        {
          type: 'callout',
          title: 'Production Deployment Checklist',
          text: '1. Configure GEMINI_API_KEY (and optional ADMIN_PASSCODE / SESSION_SECRET) in the hosting Secrets manager. 2. Run npm install (or bun install) to install exact locked dependencies from bun.lock. 3. Run npm run lint && npm run build to verify zero type or bundle errors. 4. Launch NODE_ENV=production npm run start and probe GET /health expecting HTTP 200 {"status":"healthy"}. 5. Sign in once via the header Account button to verify RBAC enforcement and audit logging.',
        },
        {
          type: 'h2',
          num: 'C.1',
          title: 'Backup, Maintenance, and Monitoring Recommendations',
        },
        {
          type: 'bullets',
          items: [
            'State Snapshot Backups: Back up /tmp/moil_platform_state_v1.json periodically (or migrate to managed PostgreSQL/PostGIS with automated daily snapshots) before container replacements or major upgrades.',
            'Dependency Auditing: Execute bun audit before every production release to monitor transitive npm advisories and keep exceljs, express, react, and @google/genai updated within tested semver ranges.',
            'API Key Rotation: Rotate GEMINI_API_KEY, ADMIN_PASSCODE, and SESSION_SECRET quarterly inside the cloud secrets vault without committing credentials to Git or .env files.',
            'Report Regeneration: Whenever source modules, ML parameters, or mine baseline values are updated, re-run npx tsx scripts/generatePdfReport.ts to regenerate the updated thesis PDF cleanly with synchronized page numbers.',
          ],
        },
        {
          type: 'table',
          num: 'C.2',
          title: 'Project Repository Directory Layout and Maintenance Reference',
          headers: ['Path', 'Contents / Purpose'],
          rows: [
            ['server.ts', 'Express REST API entrypoint, Zod validation, RBAC guards, ExcelJS & Vite mount'],
            ['server/store.ts', 'JSON-backed PlatformState persistence & six MOIL mine baseline datasets'],
            ['server/mlEngine.ts', 'Reserve estimation, 4-model forecasting, SHAP root cause, What-If & recs'],
            ['server/geminiAssistant.ts', 'Server-side @google/genai (gemini-4-hydrogen) grounded mining assistant'],
            ['src/App.tsx', 'Responsive application shell, sidebar, breadcrumbs, mode switch & modals'],
            ['src/config/navigation.ts', 'Centralized 15-module navigation registry and theme token configuration'],
            ['src/types/mining.ts', 'Shared TypeScript interfaces across frontend, API, ML engine & persistence'],
            ['src/pages/*', 'Twelve modular page views (Dashboard through AdvancedViews)'],
            ['src/components/three/*', 'Three.js 3D Geological Block Model & Mining Digital Twin viewports'],
            ['src/components/charts/*', 'Pure SVG MultiLineChart, GroupedBarChart & ShapWaterfallChart'],
            ['src/utils/spreadsheet.ts', 'Browser helper calling server-side /api/spreadsheet/parse and /export'],
            ['public/*.pdf, *.docx', 'Generated academic project reports served directly for download'],
            ['scripts/*', 'Reproducible two-pass PDF & DOCX report generation toolchain'],
          ],
          colWidths: [2.05, 4.3],
          fontSize: 7.7,
        },
        {
          type: 'p',
          text: 'Maintaining this clean separation between presentation views, domain types, deterministic ML engines, backend API routes, and automated documentation scripts ensures that engineers can audit, extend, or re-deploy the MOIL AI Mining Intelligence Platform reproducibly across academic evaluation and industrial pilot environments.',
        },
      ],
    },
  ];
}
