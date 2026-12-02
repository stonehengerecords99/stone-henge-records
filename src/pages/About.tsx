const services = [
  {
    title: "Press",
    copy: "A story told once, properly, instead of a week of noise.",
  },
];

import { useContent } from "../context/ContentContext";

export function About() {
  const { siteImages } = useContent();

  return (
    <main className="page about-page has-hero">
      <div className="artist-masthead">
        <div className="artist-masthead-bg" aria-hidden="true">
          <img src={siteImages.aboutHero} alt="" />
        </div>
        <p className="page-kicker">The label</p>
        <h1 className="page-title">About</h1>
        <p className="about-lead">
          Stone Henge Records is a dark-room label. One gold mark. Music that can stand in a
          quiet space and still take the air out of it.
        </p>
      </div>
      <div className="services">
        {services.map((service) => (
          <div key={service.title} className="service">
            <h3>{service.title}</h3>
            <p>{service.copy}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
