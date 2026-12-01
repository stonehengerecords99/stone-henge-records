const services = [
  {
    title: "Artists",
    copy: "A small roster on purpose. We sign people, not content calendars.",
  },
  {
    title: "Records",
    copy: "Singles, EPs, albums. The object still matters even when the file does not.",
  },
  {
    title: "Shows",
    copy: "Rooms first. If it does not work with the lights off, it does not go out.",
  },
  {
    title: "Press",
    copy: "A story told once, properly, instead of a week of noise.",
  },
];

export function About() {
  return (
    <main className="page">
      <p className="page-kicker">The label</p>
      <h1 className="page-title">About</h1>
      <p className="about-lead">
        Stone Henge Records is a dark-room label. One gold mark. Music that can stand in a
        quiet space and still take the air out of it.
      </p>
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
