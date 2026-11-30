# Presentation Deck: Software Evolution & Re-Engineering (SE & RE)
## System Modernization & Design Pattern Refactoring of Jira Clone

**Course:** Software Evolution & Re-Engineering (Fall 2026) — Section BCS-7A  
**Instructor:** Muhammad Wahaj Asif | FAST-NUCES Lahore  
**Team Members:**  
1. **Danyal Ahmed** (Lead)  
2. **Ahmed Saleem**  
3. **Uzair Mujtaba (zr-mujtaba)**  
**Live Repository:** [GitHub Repository](https://github.com/Danyal-Nadeem/Jira-evolution-reengineering)  

---

### Slide 1: Title Slide
* **Title:** Software Evolution & Re-Engineering of an Agile Issue Management Platform (Jira Clone)
* **Subtitle:** Eliminating Architectural Smells via 3-Tier Layered Architecture, Observer Pattern & Repository Pattern
* **Presenters:** Danyal Ahmed, Ahmed Saleem, Uzair Mujtaba
* **Course:** SE & RE — Fall 2026, FAST NU Lahore
* **Speaker Notes:** 
  > "Good morning respected Sir Wahaj and fellow students. Today, our team is presenting the systematic reverse-engineering, defect identification, and forward re-engineering of a full-stack Agile project management platform inspired by Jira."

---

### Slide 2: Team Members & Individual Module Distribution
*(As required by evaluation guidelines: clearly defining who worked on which module at the start)*
* **Danyal Ahmed (Lead):**
  * *Module:* Architecture & Layering (`controllers/`, `services/`, `repositories/`)
  * Implemented 3-Tier Layered Architecture and GoF Repository Pattern (`issueRepository.ts`, `projectRepository.ts`).
* **Ahmed Saleem:**
  * *Module:* Defect Cataloging & Code Smells Analysis
  * Identified God Controller smell in `issues.ts` (424 LOC), SOLID SRP/OCP violations, and triple dictionary duplication.
* **Uzair Mujtaba (zr-mujtaba):**
  * *Module:* Event-Driven Observer Pattern & Quality Evaluation
  * Decoupled audit history logging into `AppEventEmitter` (`issueEvents.ts`), implemented `IssueStatusStrategy`, and evaluated ISO 25010 metrics.
* **Speaker Notes:**
  > "Before diving into the system, here is our individual module distribution: Danyal owned the architectural restructuring and repository layer; Ahmed was responsible for static analysis and defect cataloging; and Uzair implemented the event-driven Observer pattern and quality attribute validation."

---

### Slide 2: Project Motivation & System Overview
* **Why Jira Clone?**
  * Agile project management is at the core of modern software engineering.
  * Complex workflows: sprint tracking, multi-tenant organizations, real-time drag-and-drop state transitions, audit history.
* **Technology Stack:**
  * **Frontend:** React, TypeScript, React Query, Mantine UI.
  * **Backend:** Node.js, Express.js, TypeScript.
  * **Database:** MongoDB with Mongoose ODM.
* **Speaker Notes:**
  > "We selected an open-source Jira clone. While functionally capable, our initial architectural inspection revealed serious structural deficiencies, tight coupling, and code smells that severely hindered maintainability."

---

### Slide 3: Original Architecture vs. Flaws
* **Original Pattern:** Monolithic 2-Tier "Fat/God Controller" MVC.
* **Identified Architectural Flaws:**
  1. No abstraction between HTTP layer and Database.
  2. Single controllers manipulating 4 different database models simultaneously.
  3. Synchronous, blocking audit logging embedded directly within critical request paths.
* **Speaker Notes:**
  > "As shown in the original architecture diagram, the client communicates with Express routes, which directly invoked giant controllers. There was no domain service layer or repository abstraction."

---

### Slide 4: Defect Identification & Code Smells (The "Before" State)
* **Smell 1: God Controller & Single Responsibility Principle (SRP) Violation**
  * `issues.ts` was 424 lines long!
  * `createIssue` handled request validation, database writes, parent project array mutations, and audit logging all in one function.
* **Smell 2: Duplicated Code (DRY Violation)**
  * Status-to-column mapping dictionary was copied verbatim in 3 separate places in `issues.ts`.
* **Smell 3: Open-Closed Principle (OCP) Violation**
  * Fragile, hardcoded conditional checks for status transitions and timestamps (`completedAt`).
* **Smell 4: Dependency Inversion Principle (DIP) Violation**
  * Controllers were tightly coupled to Mongoose ODM (`$pull`, `$push`, `findOneAndUpdate`).
* **Speaker Notes:**
  > "We identified 4 major architectural and design defects with empirical code evidence. For instance, the status mapping dictionary was copy-pasted across 3 separate functions, creating severe regression risks."

---

### Slide 5: Re-Engineering Strategy & Applied Design Patterns
* **Target Architecture:** Strict 3-Tier Layered Architecture (Controllers $\rightarrow$ Services $\rightarrow$ Repositories).
* **Applied GoF Design Patterns:**
  1. **Repository Pattern:** Abstracted all Mongoose database calls into `IssueRepository` and `ProjectRepository`.
  2. **Observer Pattern (Event-Driven Architecture):** Decoupled audit history logging using `AppEventEmitter` and `issueEvents.ts`.
  3. **State / Strategy Pattern:** Centralized status transitions and completion rules in `IssueStatusStrategy`.
* **Preservation of External Behavior:**
  * 100% backward-compatible with the React frontend — zero breaking API changes!
* **Speaker Notes:**
  > "Rather than just cleaning up code aesthetics, we introduced three classic GoF architectural patterns. Crucially, we made the system event-driven: audit logs are now processed through an asynchronous Observer pattern."

---

### Slide 6: Deep Dive: The Observer Pattern for Audit Logging
* **Problem:** In the legacy code, if audit logging failed or became slow, issue creation was blocked.
* **Solution:**
  * When an issue is created/updated/deleted, `IssueService` emits a typed event (`issue:created`, `issue:status_changed`).
  * `ProjectHistoryService` listens to these events independently as an **Observer**.
  * Complete decoupling of business logic from auditing!
* **Speaker Notes:**
  > "Here is our implementation of the Observer pattern. Notice how the issue service simply fires an event and immediately returns. The audit history listener captures the event and records history independently."

---

### Slide 7: Deep Dive: Repository Pattern & Thin Controllers
* **Controllers Before:** 424 lines of tangled MongoDB queries.
* **Controllers After:** ~120 lines of clean HTTP parameter parsing and status code mapping.
* **Repositories:**
  * `issueRepository.ts` & `projectRepository.ts` encapsulate all data access details.
* **Testability Advantage:**
  * Business logic can now be unit-tested using mock repositories without requiring a live MongoDB connection!
* **Speaker Notes:**
  > "Our controllers were reduced by over 70% in size. They now do only what a controller is supposed to do: parse HTTP requests and delegate to domain services."

---

### Slide 8: Quantitative Before-and-After Metrics

| Metric | Before (Legacy) | After (Re-Engineered) | Improvement |
| :--- | :--- | :--- | :--- |
| **`issues.ts` Controller LOC** | 424 lines | 120 lines | **71.7% Reduction** |
| **`projects.ts` Controller LOC** | 212 lines | 115 lines | **45.7% Reduction** |
| **Cyclomatic Complexity (`createIssue`)** | 14 | 2 | **85.7% Reduction** |
| **Direct Model Dependencies** | 4 Models | 0 Models | **100% Decoupled** |
| **Duplicate Mapping Blocks** | 3 Copies | 1 Centralized Strategy | **100% DRY Compliant** |
| **Audit Logging Architecture** | Synchronous/Coupled | Asynchronous Observer | **Decoupled** |

* **Speaker Notes:**
  > "These metrics provide quantitative proof of our re-engineering success. Cyclomatic complexity dropped from 14 down to 2, and controller lines of code decreased by over 70%."

---

### Slide 9: Software Quality Attributes (ISO/IEC 25010)
* **1. Maintainability & Modularity:**
  * High cohesion, low coupling. Changes to database schemas only affect repositories.
* **2. Extensibility:**
  * Adding email notifications or Slack integrations now only requires adding a new event listener.
* **3. Testability:**
  * Pure service layer allows 100% mock-based unit testing.
* **4. Reliability:**
  * Critical user actions are isolated from non-critical logging side-effects.
* **Speaker Notes:**
  > "Evaluating our re-engineered system against ISO 25010 standards demonstrates marked improvements across maintainability, extensibility, testability, and system reliability."

---

### Slide 10: Live Demonstration & GitHub Verification
* **GitHub Repository:** [https://github.com/Danyal-Nadeem/Jira-evolution-reengineering](https://github.com/Danyal-Nadeem/Jira-evolution-reengineering)
* **Build Verification:**
  * TypeScript build (`npm run build`) runs cleanly with **0 compilation errors**.
* **Key Commits:**
  * Commit tracking architectural baseline to refactored design patterns.
* **Speaker Notes:**
  > "Our entire codebase is pushed to our GitHub repository. The TypeScript build is completely clean, and the commit history transparently reflects our evolution journey."

---

### Slide 11: Summary & Conclusion
* **Summary of Achievements:**
  * Reverse-engineered legacy Jira Clone architecture.
  * Identified and documented critical code smells and SOLID violations.
  * Applied 3-Tier Layered Architecture, Repository Pattern, and Observer Pattern.
  * Preserved full external API compatibility.
* **Thank You!**
  * We are now open for Questions & Answers.
* **Speaker Notes:**
  > "Thank you for your time and attention. We would now be glad to answer any questions from Sir Wahaj or the class."
