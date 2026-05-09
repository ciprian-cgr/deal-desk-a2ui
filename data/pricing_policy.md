# Helios Pricing Policy v3.2 — Effective 2026-01-01

## 1. List Pricing Tiers

Helios Data Cloud pricing uses a dual-axis model: subscription seats plus metered platform usage. All customer quotes must include the applicable seat tier, projected storage usage, projected compute usage, industry multiplier, contract term, and any approved discount.

| Tier         |                           Target Customer Profile | Per-Seat Monthly List Price | Storage List Rate |    Compute List Rate | Standard Term |
| ------------ | ------------------------------------------------: | --------------------------: | ----------------: | -------------------: | ------------: |
| Starter      | Small teams, limited governed analytics workloads |          $95 / seat / month |    $42 / TB-month | $0.72 / compute-hour |     12 months |
| Professional |    Departmental or multi-team analytics workloads |         $185 / seat / month |    $36 / TB-month | $0.61 / compute-hour |  12–24 months |
| Enterprise   |   Regulated, multi-domain, high-scale deployments |         $325 / seat / month |    $29 / TB-month | $0.49 / compute-hour |  24–36 months |

Starter contracts should not include custom SLA, custom security exhibits, or non-standard legal terms without Deal Desk approval. Professional contracts may include standard regulated-industry addenda where applicable. Enterprise contracts may include security review, audit evidence packages, dedicated onboarding, and negotiated usage commits, subject to margin and approval controls.

Usage estimates must be based on the customer’s expected committed storage and compute consumption for the contract period. Sales teams may not quote seat pricing alone for production data-platform deployments unless usage is explicitly excluded from the scope of service.

## 2. Industry Tier Multipliers

Industry multipliers account for compliance support, security review burden, audit evidence, operational risk, and implementation complexity. Multipliers apply to the combined seat and projected usage list value before discount.

| Industry   | Multiplier | Rationale                                                                                       |
| ---------- | ---------: | ----------------------------------------------------------------------------------------------- |
| healthcare |      ×1.12 | BAA, HIPAA/HITECH support, audit requests, protected health information controls                |
| defense    |      ×1.25 | CMMC L2, ITAR, NIST 800-171 support, restricted-access review, higher security diligence        |
| financial  |      ×1.08 | FINRA, SOX, SEC 17a-4 retention and audit support, financial services control requirements      |
| midmarket  |      ×0.95 | Lower support scope and simplified procurement, unless regulated workloads are added            |
| education  |      ×0.85 | Budget-sensitive segment with limited support entitlements and standard contract terms          |
| government |      ×1.10 | FedRAMP/FISMA-aligned evidence requests, procurement review, public-sector documentation burden |

Industry classification must match the customer’s primary regulated operating environment, not only its corporate category. If a midmarket customer introduces regulated healthcare, defense, financial, or government workloads, the regulated industry multiplier applies to the affected quote.

## 3. Discount Authority Matrix

Discounting must be calculated after the applicable industry multiplier is applied. Approval authority is based on total discount from adjusted list price, not discount from a previously revised quote.

| Discount Range | Approval Authority    |
| -------------: | --------------------- |
|          0–10% | AE                    |
|         10–20% | Sales Manager         |
|         20–30% | Deal Desk             |
|         30–40% | Deal Desk + VP Sales  |
|           40%+ | CFO sign-off required |

Discounts above 30% require written rationale in the exception request. Acceptable rationale may include documented competitive displacement, strategic logo value, multi-year commitment, committed usage ramp, or verified expansion potential. Relationship risk alone is not sufficient unless paired with quantified churn exposure or renewal value.

## 4. Floor Margin Policy

Minimum approved gross margin floors are defined by tier. These floors apply after discount, industry multiplier, support load, usage cost assumptions, onboarding cost, and any custom terms are modeled.

| Tier         | Floor Margin |
| ------------ | -----------: |
| Starter      |          25% |
| Professional |          30% |
| Enterprise   |          35% |

Any deal below the applicable floor margin requires Deal Desk and Finance approval. Any deal with `marginPct < floor + 5%` must be flagged for review even if it remains technically above the floor. For example, a Professional deal below 35% margin or an Enterprise deal below 40% margin must be surfaced to Deal Desk.

Margin exceptions should not be approved solely to match a competitor quote. The request must include expected expansion path, reference value, committed usage, contract term trade-off, or a documented reason that the lower margin is temporary and recoverable.

## 5. Custom Terms

### Indemnification

Helios standard indemnification is mutual and capped at fees paid or payable under the applicable order form during the trailing 12-month period. Unlimited indemnification, uncapped third-party claims, special damages exposure, or one-way indemnification in favor of the customer requires Legal review. Defense and government customers requesting expanded indemnification also require CISO review if the clause relates to security, export controls, restricted data, or regulated workloads.

### Intellectual Property

Customers own their data, customer-provided materials, and customer-specific outputs. Helios owns the platform, software, models, connectors, telemetry systems, documentation, templates, operational tooling, and derived platform improvements. Any clause assigning Helios platform IP, generalized product improvements, security methods, or analytics workflows to the customer is non-standard and requires Legal approval.

### SLA

The standard production SLA is 99.9% monthly uptime for eligible paid production workloads. Requests for 99.99% uptime require SRE review, capacity validation, and written confirmation that the customer workload can be supported within the requested service envelope. Requests for 99.999% uptime require SRE review, Deal Desk review, Legal review of service credit exposure, and CFO approval. SLA penalty exposure must not exceed the total contract value without CFO sign-off.

### Payment

Standard payment terms are net-30 from invoice date. Payment terms of 45 days require Sales Manager and Deal Desk review. Payment terms of 60 days or longer require Deal Desk and Treasury approval. Deferred payment, back-loaded billing, delayed first invoice, or extended ramp structures must be reviewed for cashflow, DSO impact, collectability, and revenue recognition implications under ASC 606.

## 6. Citation Index

| Citation ID                       | Section                   | Clause Summary                                                                         |
| --------------------------------- | ------------------------- | -------------------------------------------------------------------------------------- |
| `policy:list-pricing-starter`     | List Pricing Tiers        | Starter list pricing and usage rates                                                   |
| `policy:list-pricing-pro`         | List Pricing Tiers        | Professional list pricing and usage rates                                              |
| `policy:list-pricing-enterprise`  | List Pricing Tiers        | Enterprise list pricing and usage rates                                                |
| `policy:industry-healthcare`      | Industry Tier Multipliers | Healthcare ×1.12 multiplier for BAA, HIPAA/HITECH, and audit support                   |
| `policy:hipaa-baa`                | Industry Tier Multipliers | Healthcare pricing reflects BAA and regulated audit support burden                     |
| `policy:industry-defense`         | Industry Tier Multipliers | Defense ×1.25 multiplier for CMMC L2, ITAR, and NIST 800-171 support                   |
| `policy:industry-financial`       | Industry Tier Multipliers | Financial ×1.08 multiplier for FINRA, SOX, SEC 17a-4, and audit support                |
| `policy:industry-midmarket`       | Industry Tier Multipliers | Midmarket ×0.95 multiplier for simplified support scope                                |
| `policy:industry-education`       | Industry Tier Multipliers | Education ×0.85 multiplier for budget-sensitive standard contracts                     |
| `policy:industry-government`      | Industry Tier Multipliers | Government ×1.10 multiplier for FedRAMP/FISMA-aligned documentation burden             |
| `policy:discount-authority`       | Discount Authority Matrix | Approval thresholds for discount ranges                                                |
| `policy:discount-30-40`           | Discount Authority Matrix | 30–40% discounts require Deal Desk and VP Sales approval                               |
| `policy:discount-40-plus`         | Discount Authority Matrix | Discounts of 40% or more require CFO sign-off                                          |
| `policy:floor-margin-starter`     | Floor Margin Policy       | Starter floor margin is 25%                                                            |
| `policy:floor-margin-pro`         | Floor Margin Policy       | Professional floor margin is 30%                                                       |
| `policy:floor-margin-enterprise`  | Floor Margin Policy       | Enterprise floor margin is 35%                                                         |
| `policy:near-floor-flag`          | Floor Margin Policy       | Deals within 5 percentage points of floor must be flagged                              |
| `policy:indemnification-standard` | Custom Terms              | Standard indemnification is mutual and capped at trailing 12-month fees                |
| `policy:ip-ownership`             | Custom Terms              | Customer owns data; Helios owns platform and generalized improvements                  |
| `policy:sla-standard`             | Custom Terms              | Standard production SLA is 99.9% monthly uptime                                        |
| `policy:sla-four-nines`           | Custom Terms              | 99.99% SLA requires SRE review and capacity validation                                 |
| `policy:sla-five-nines`           | Custom Terms              | 99.999% SLA requires CFO approval and penalty exposure review                          |
| `policy:payment-net-30`           | Custom Terms              | Standard payment terms are net-30                                                      |
| `policy:payment-60-plus`          | Custom Terms              | Payment terms of 60+ days require Deal Desk and Treasury approval                      |
| `policy:deferred-payment`         | Custom Terms              | Deferred payment requires review for cashflow, DSO, collectability, and ASC 606 impact |
