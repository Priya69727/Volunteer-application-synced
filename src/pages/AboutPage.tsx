import { Button, Icon, type Page } from "../components/shared";

const focusAreas = [
  { title: "Quality Education", text: "Encouraging learning, inclusion, awareness and opportunities for children and young people.", icon: "folder" as const },
  { title: "Health & Wellness", text: "Supporting healthcare awareness, child well-being and mental health within communities.", icon: "heart" as const },
  { title: "Agriculture", text: "Promoting knowledge-sharing and sustainable practices that support farmers and rural livelihoods.", icon: "calendar" as const },
  { title: "Climate Action", text: "Encouraging recycling, composting and environmental education for more sustainable communities.", icon: "sparkle" as const },
  { title: "Social Enterprise", text: "Developing practical, collaborative solutions that create sustainable community opportunities.", icon: "briefcase" as const },
];

const initiatives = [
  { name: "Project Ayushman", text: "A child-focused initiative supporting underprivileged children through healthcare, education and mental well-being activities." },
  { name: "Global School Program", text: "Learning experiences that build inclusion, empathy and understanding of social responsibility." },
  { name: "One Muthi Daan", text: "A community grain contribution initiative encouraging sharing and collective responsibility towards vulnerable children." },
  { name: "Krushi Sarth", text: "Farmer engagement and practical agricultural learning, including a documented Bamboo Walk initiative." },
  { name: "Festival of Recycling", text: "Environmental awareness activities covering recycling, composting, bio-enzyme preparation and eco-friendly practices." },
];

export function AboutPage({ go }: { go: (page: Page) => void }) {
  return (
    <main className="page about-page">
      <section className="about-hero">
        <div className="about-hero-copy">
          <span className="about-kicker"><span /> Our mission</span>
          <h1>Hope grows when<br />people choose to act</h1>
          <p>At Hope Foundation, we believe in a kinder, more inclusive society where every individual has the opportunity to thrive.</p>
          <div className="about-hero-actions">
            <Button onClick={() => go("projects")}>Explore opportunities</Button>
          </div>
        </div>
        <div className="about-hero-mark" aria-hidden="true">
          <span>HOPE</span>
          <strong>Impact<br />Center</strong>
        </div>
      </section>

      <section className="about-introduction">
        <span className="eyebrow">Who we are</span>
        <p>Hope Foundation is a social development organisation creating meaningful, sustainable change through community participation and volunteer engagement.</p>
        <p>We address real needs in education, healthcare, agriculture, climate change and social enterprise by bringing people, institutions and organisations together to create positive social impact.</p>
      </section>

      <section className="about-journey">
        <span className="eyebrow">Our journey</span>
        <div>
          <h2>Hope grows when people choose to act.</h2>
          <p>What began as a desire to make a difference has developed into a youth-driven social development organisation working through projects, collaborations and community engagement. Its journey reflects practical action, shared knowledge and a belief in sustainable solutions.</p>
        </div>
      </section>

      <section className="about-purpose-grid" aria-label="Our mission and vision">
        <article className="about-purpose-card">
          <span className="about-purpose-number">01</span>
          <div>
            <span className="eyebrow">Our mission</span>
            <h2>Opening doors to opportunity</h2>
            <p>To empower underserved communities by facilitating access to healthcare, education, nutrition and sustainable livelihood opportunities through collaborative and community-driven initiatives.</p>
          </div>
        </article>
        <article className="about-purpose-card vision">
          <span className="about-purpose-number">02</span>
          <div>
            <span className="eyebrow">Our vision</span>
            <h2>A future built on dignity</h2>
            <p>A society where every individual has access to equal opportunities, essential resources and the support needed to live a healthy, dignified and empowered life.</p>
          </div>
        </article>
      </section>

      <section className="about-approach">
        <div>
          <span className="eyebrow">Our values</span>
          <h2>Understand. Collaborate. Create lasting change.</h2>
        </div>
        <ol>
          <li><Icon name="users" size={18} /><strong>Inclusivity & Equality</strong></li>
          <li><Icon name="heart" size={18} /><strong>Compassion</strong></li>
          <li><Icon name="shield" size={18} /><strong>Transparency</strong></li>
          <li><Icon name="users" size={18} /><strong>Community Participation</strong></li>
          <li><Icon name="sparkle" size={18} /><strong>Sustainability</strong></li>
        </ol>
      </section>

      <section className="about-focus">
        <div className="about-section-heading">
          <div>
            <span className="eyebrow">Our key focus areas</span>
            <h2>Where hope becomes action</h2>
          </div>
          <p>Connected initiatives for healthier, stronger and more resilient communities.</p>
        </div>
        <div className="about-focus-grid">
          {focusAreas.map((area, index) => (
            <article className={index === 0 ? "about-focus-card featured" : "about-focus-card"} key={area.title}>
              <span className="about-focus-icon"><Icon name={area.icon} size={20} /></span>
              <span className="about-focus-index">{String(index + 1).padStart(2, "0")}</span>
              <h3>{area.title}</h3>
              <p>{area.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about-initiative">
        <div className="about-initiative-art" aria-hidden="true">
          <span className="initiative-ring ring-one" />
          <span className="initiative-ring ring-two" />
          <div><strong>AYUSHMAN</strong><small>Project</small></div>
        </div>
        <div className="about-initiative-copy">
          <span className="eyebrow">Our initiative</span>
          <h2>Project Ayushman</h2>
          <p>Supporting children affected by HIV and orphaned children, with attention to their healthcare, education and mental well-being.</p>
        </div>
      </section>

      <section className="about-projects">
        <div className="about-section-heading">
          <div>
            <span className="eyebrow">Our initiatives</span>
            <h2>Change in the making</h2>
          </div>
          <p>Projects that bring learning, support and community participation into action.</p>
        </div>
        <div className="about-project-grid">
          {initiatives.map((initiative) => (
            <article key={initiative.name}>
              <span><Icon name="sparkle" size={18} /></span>
              <h3>{initiative.name}</h3>
              <p>{initiative.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about-impact-center">
        <div>
          <span className="eyebrow">Hope Impact Center · Pune</span>
          <h2>A place for purpose and partnership</h2>
        </div>
        <p>Tejashree Apartment, Natraj Housing Society, Raghukul Society, Ganesh Nagar, Karvenagar, Pune, Maharashtra 411052.</p>
        <div className="about-location"><Icon name="map" size={18} /><span><strong>+91 93072 05030</strong><small>Karvenagar · Pune</small></span></div>
      </section>

      <section className="about-volunteer">
        <div>
          <span className="eyebrow">Join our movement</span>
          <h2>Together, we can create a kinder, more empowered society.</h2>
          <p>Contribute your time, knowledge and skills to meaningful community initiatives.</p>
          <Button onClick={() => go("projects")} icon="heart">Get involved</Button>
        </div>
        <div className="about-volunteer-list">
          <span>Teaching & mentoring</span>
          <span>Child engagement</span>
          <span>Event coordination</span>
          <span>Research & documentation</span>
          <span>Creative & professional skills</span>
          <span>Community outreach</span>
        </div>
      </section>

      <blockquote className="about-belief">
        <span>“</span>
        <p>Sustainable social change is possible when individuals and organisations come together with a shared commitment to making a difference.</p>
      </blockquote>
    </main>
  );
}

export default AboutPage;
