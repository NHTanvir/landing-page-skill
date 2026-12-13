// The sections that `init` can write. Everything in [[double brackets]] is a placeholder for a real fact.

export interface Section { about: string; html: string; nav?: string }

const intro = (title: string, text?: string): string => `<h2>${title}</h2>${text ? `\n        <p class="lead">${text}</p>` : ""}`;
const times = (count: number, make: (n: number) => string): string => Array.from({ length: count }, (_, index) => make(index + 1)).join("\n");

/** Questions are used twice: on the page and in the JSON-LD. */
export const QUESTIONS = times(4, (n) => `[[Question ${n} that buyers really ask]]`).split("\n");

export const SECTIONS: Record<string, Section> = {
  hero: {
    about: "headline, one sentence, the main action and a picture (always first)",
    html: `    <section class="hero" aria-labelledby="hero-title">
      <div class="wrap split">
        <div>
          <h1 id="hero-title">[[Headline: the result people get, in under 10 words]]</h1>
          <p class="lead">[[One sentence: what it is, who it is for and what it replaces]]</p>
          <p class="actions">
            <a class="button" data-cta="primary" href="[[URL of the main action]]">[[Verb + result, like "Start a free trial"]]</a>
            <a class="button-plain" href="#NEXT">[[Second step for people who are not ready]]</a>
          </p>
          <p class="small">[[What happens after the click: price, card needed or not, time]]</p>
        </div>
        <img src="hero.svg" width="960" height="720" fetchpriority="high" alt="[[What your picture shows. Replace hero.svg too]]">
      </div>
    </section>`,
  },
  logos: {
    about: "customer names, only with their permission",
    html: `    <section aria-labelledby="logos-title">
      <div class="wrap">
        <h2 id="logos-title" class="label">[[Who uses it, for example "Used by teams at"]]</h2>
        <ul class="logos">
${times(4, (n) => `          <li>[[Customer ${n}, with permission]]</li>`)}
        </ul>
      </div>
    </section>`,
  },
  problem: {
    about: "what hurts today, in the customer's words",
    html: `    <section>
      <div class="wrap narrow reveal">
        ${intro("[[The problem in one line, in the customer's words]]")}
        <p>[[What they do today, and what it costs them: time, money or trust]]</p>
        <p>[[Why the usual way does not fix it]]</p>
      </div>
    </section>`,
  },
  features: {
    about: "three to six things it does, each with the benefit", nav: "Features",
    html: `    <section id="features" class="panel">
      <div class="wrap">
        ${intro("[[What people can do with it]]")}
        <ul class="grid">
${times(3, (n) => `          <li class="reveal">
            <h3>[[Benefit ${n}]]</h3>
            <p>[[The feature that makes it true, in one or two sentences]]</p>
          </li>`)}
        </ul>
      </div>
    </section>`,
  },
  steps: {
    about: "how it works, in three steps", nav: "How it works",
    html: `    <section id="steps">
      <div class="wrap">
        ${intro("[[How it works, in three steps]]")}
        <ol class="steps">
${times(3, (n) => `          <li class="reveal">
            <h3>[[Step ${n}: what the person does]]</h3>
            <p>[[What they get back, and how long it takes]]</p>
          </li>`)}
        </ol>
      </div>
    </section>`,
  },
  proof: {
    about: "a real quote and a real number with its source",
    html: `    <section aria-labelledby="proof-title">
      <div class="wrap split reveal">
        <figure>
          <blockquote><p>[[A real quote, word for word]]</p></blockquote>
          <figcaption>[[Full name, role and company, with permission]]</figcaption>
        </figure>
        <div>
          <h2 id="proof-title">[[A result that you measured]]</h2>
          <p>[[Number, what it measures, how many people or cases, and the date]]</p>
          <p class="small"><a href="[[URL of the source]]">[[Name of the source]]</a></p>
        </div>
      </div>
    </section>`,
  },
  pricing: {
    about: "two plans with what is in them", nav: "Pricing",
    html: `    <section id="pricing" class="panel">
      <div class="wrap">
        ${intro("[[Pricing in one line]]", "[[Taxes, billing period and how to cancel]]")}
        <ul class="grid">
          <li>
            <h3>[[Plan 1]]</h3>
            <p class="price">[[Price and period]]</p>
            <p>[[Who it is for and what is in it]]</p>
            <p><a class="button-plain" href="[[URL of plan 1]]">[[Choose plan 1]]</a></p>
          </li>
          <li>
            <h3>[[Plan 2]]</h3>
            <p class="price">[[Price and period]]</p>
            <p>[[Who it is for and what is in it]]</p>
            <p><a class="button" data-cta="primary" href="[[URL of plan 2]]">[[Choose plan 2]]</a></p>
          </li>
        </ul>
      </div>
    </section>`,
  },
  faq: {
    about: "four questions, also as FAQPage JSON-LD", nav: "Questions",
    html: `    <section id="faq">
      <div class="wrap narrow">
        ${intro("Questions")}
${QUESTIONS.map((question) => `        <details>
          <summary>${question}</summary>
          <p>[[A direct answer in two or three sentences]]</p>
        </details>`).join("\n")}
      </div>
    </section>`,
  },
  cta: {
    about: "the main action once more, at the end",
    html: `    <section class="final">
      <div class="wrap narrow">
        ${intro("[[The result again, as an invitation]]", "[[The last worry, answered in one sentence]]")}
        <p class="actions"><a class="button" data-cta="primary" href="[[URL of the main action]]">[[The same words as on the first button]]</a></p>
      </div>
    </section>`,
  },
};

/** Without proof, logos and pricing: those need facts that only the user has. */
export const DEFAULT_SECTIONS = ["hero", "problem", "features", "steps", "faq", "cta"];
