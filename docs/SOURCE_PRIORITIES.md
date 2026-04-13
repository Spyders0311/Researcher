# Source Priorities for Public Company / Person Diligence

This file defines the highest-value source categories and concrete sites/services the diligence system should prioritize when investigating companies, executives, investors, and related entities.

The goal is not to scrape everything. The goal is to start with the sources most likely to reveal:
- ownership
- funding
- real control
- governance
- legal risk
- operational reality
- political influence
- contradictions between narrative and structure

---

## 1. Corporate Identity and Legal Entity Records
These are foundational. Start here before narrative sources.

### Priority sources
- State Secretary of State business registries
- SEC EDGAR — <https://www.sec.gov/edgar/search/>
- Companies House (UK) — <https://find-and-update.company-information.service.gov.uk/>
- OpenCorporates — <https://opencorporates.com/>
- State licensing databases (when relevant)
- Trademark databases (USPTO) — <https://tmsearch.uspto.gov/>

### What to extract
- legal entity names
- formation dates
- registered agents
- jurisdictions
- officers/directors
- parent/sub relationships
- aliases / DBAs

---

## 2. Funding, Investors, and Financial Reality
These are among the most important sources for understanding who really has leverage.

### Priority sources
- Crunchbase — <https://www.crunchbase.com/>
- PitchBook (if available)
- CB Insights (if available)
- SEC filings (10-K, 8-K, S-1, DEF 14A, 13D/13G)
- Investor relations pages
- earnings call transcripts
- press releases about funding rounds and acquisitions
- UCC lien filings (state databases where available)
- bankruptcy records / PACER if relevant

### What to extract
- funding rounds
- investor names
- debt vs equity financing
- acquisition history
- major shareholders
- board seats tied to investors
- distress signals / layoffs / debt pressure

---

## 3. Governance and Real Power
This is where a lot of hidden control becomes visible.

### Priority sources
- SEC DEF 14A / proxy statements
- board and executive bios on company site
- LinkedIn for executives / board / advisors
- OpenCorporates and Companies House officer records
- investor websites listing portfolio / board involvement
- lobbying disclosures where relevant

### What to extract
- board membership
- executive overlap across companies
- advisor overlap
- recurring law firms / consultants / operators
- voting/control rights if public
- likely real decision-makers vs public spokespersons

---

## 4. Political Influence / Lobbying / Government Links
This is the exact category where OpenSecrets is high value.

### Priority sources
- OpenSecrets — <https://www.opensecrets.org/>
- Federal Election Commission (FEC) — <https://www.fec.gov/data/>
- Senate lobbying disclosure database
- state-level campaign finance databases
- SAM.gov for federal contracting context — <https://sam.gov/>
- USAspending — <https://www.usaspending.gov/>

### What to extract
- political donations by executives / owners / PACs
- lobbying firms and issues
- government contract relationships
- political influence patterns
- recurring recipients / strategic alignments

---

## 5. Litigation, Enforcement, and Regulatory Risk
High-signal category for trustworthiness.

### Priority sources
- PACER / federal court search
- state court dockets
- SEC enforcement actions
- FTC / DOJ press releases
- CFPB / FTC / FDA / FCC / industry regulator actions where relevant
- Better Business Bureau (low weight, but useful for patterns)
- AG press releases and enforcement databases

### What to extract
- active lawsuits
- repeat dispute patterns
- fraud allegations
- wage/labor issues
- privacy/security cases
- regulatory investigations
- settlements / consent decrees

---

## 6. Operational Reality and Delivery Capability
This helps determine whether the company actually looks like what it claims to be.

### Priority sources
- official documentation sites
- GitHub / public repos / package registries if technical
- app stores / Chrome store / SaaS reviews
- job postings / hiring trends
- G2 / Capterra / Trustpilot (weighted carefully)
- customer case studies and references
- BuiltWith — <https://builtwith.com/>
- Wappalyzer — <https://www.wappalyzer.com/>

### What to extract
- product maturity
- engineering footprint
- real customer evidence
- support/documentation quality
- technical dependencies
- hiring behavior vs growth claims
- whether the operation matches the narrative

---

## 7. Domains, Infrastructure, and Digital Footprint
Useful for relationship mapping and hidden link discovery.

### Priority sources
- WHOIS / RDAP
- DNS history tools
- SecurityTrails (if available)
- BuiltWith / Wappalyzer
- public certificate transparency search
- Wayback Machine — <https://web.archive.org/>
- Shodan / Censys (carefully, for public exposure context)

### What to extract
- domain ownership clues
- related domains/subdomains
- historical infra patterns
- overlapping infrastructure between entities
- technical signs of shared control or hidden relationships

---

## 8. People and Relationship Mapping
Critical for understanding influence networks.

### Priority sources
- LinkedIn
- conference speaker bios
- podcasts/interviews
- board/executive bios
- company team pages
- professional association memberships
- prior startup portfolios and public resumes

### What to extract
- overlapping roles
- prior affiliations
- repeated co-founders / operators
- advisor networks
- legal/financial/service provider overlaps
- recurring addresses/domains/employers

---

## 9. Media and Narrative Validation
Useful, but lower trust than direct records.

### Priority sources
- company press releases
- industry publications
- local news archives
- trade journals
- interviews / podcasts / webinars
- Wayback Machine snapshots of older narratives

### What to extract
- public claims
- timeline inconsistencies
- changes in positioning
- missing evidence behind major claims

### Rule
Treat media as supporting or contradiction material, not as the main truth source.

---

## 10. High-Level Source Ranking
If a smaller worker needs a default priority order, use this:

### Tier 1 — highest trust / most important
1. SEC / official filings
2. Secretary of State / legal registries
3. Companies House / OpenCorporates
4. court and regulator records
5. investor/funding databases

### Tier 2 — strong supporting sources
6. OpenSecrets / FEC / lobbying data
7. investor relations / board pages
8. LinkedIn / public executive profiles
9. official docs / product sites / hiring pages
10. infrastructure/domain data

### Tier 3 — useful but lower-trust narrative/context sources
11. press releases
12. trade press
13. review sites / BBB / user commentary
14. podcasts / social media / interviews

---

## 11. Recommended Worker Behavior
### Baseline worker should prioritize
- legal registry
- official site
- SEC / filings
- LinkedIn

### Ownership/governance worker should prioritize
- SEC proxy/ownership filings
- registries
- board/executive bios
- investor websites

### Funding/financial worker should prioritize
- Crunchbase / PitchBook / CB Insights
- SEC filings
- IR pages
- UCC / bankruptcy / lien signals

### Network/relationship worker should prioritize
- LinkedIn
- board overlap
- legal/officer records
- domain/address overlap

### Litigation/reputation worker should prioritize
- PACER/state dockets
- regulators
- AG/DOJ/FTC/SEC actions
- repeat complaint patterns

### Operations worker should prioritize
- docs
- hiring
- product footprint
- infrastructure tech stack
- customer proof

### Watchlist worker should prioritize
- regulator/news updates
- funding/IR updates
- new litigation
- changes in executive/board structure
- domain/infrastructure shifts

---

## 12. Core Rule for Smaller Agents
Smaller agents should not just browse randomly.
They should search these sources in a deliberate order:
1. official records
2. money/control records
3. governance/influence records
4. operations reality
5. reputation/litigation
6. narrative validation

This keeps the system grounded in evidence instead of vibes.
