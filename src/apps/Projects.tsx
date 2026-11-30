import { Icon } from '../components/icons';

interface Project {
  name: string;
  year: string;
  description: string;
  live?: string;
  source?: string;
}

const projects: Project[] = [
  {
    name: 'citronred.com',
    year: '2026',
    description: 'Portfolio of John Diaz, senior full-stack engineer. Everything else lives here.',
    live: 'https://www.citronred.com/',
  },
  {
    name: 'Windows 99',
    year: '2020',
    description: 'This desktop. A Windows 95 redesign, rebuilt in 2026 with React 19 and TypeScript.',
    live: 'https://windows99-citronred.netlify.app/',
    source: 'https://github.com/Thebohemiangeek/windows99',
  },
  {
    name: 'Drink Me',
    year: '2020',
    description: 'Demo tea shop, rebuilt in 2026 with Astro, TypeScript and a Snipcart cart.',
    live: 'https://drinkmetea.netlify.app/',
    source: 'https://github.com/Thebohemiangeek/Drink-Me',
  },
  {
    name: 'Week Scapade',
    year: '2020',
    description: 'Short-break travel site, rebuilt in 2026 with Astro: filters, trip pages, view transitions.',
    live: 'https://theweekgetaway.netlify.app/',
    source: 'https://github.com/Thebohemiangeek/TravelWeb',
  },
  {
    name: 'Toomalie Day',
    year: '2020',
    description: 'Concept Wonderland tea room, rebuilt in 2026 as a CSS Grid and subgrid showcase.',
    live: 'https://restaurantalia.netlify.app/',
    source: 'https://github.com/Thebohemiangeek/restaurant',
  },
  {
    name: 'Mdx Blog',
    year: '2020',
    description: 'MDX blog rebuilt in 2026 with Astro: tags, RSS, dark mode, about 1 KB of JS.',
    live: 'https://mdxblog-citronred.netlify.app/',
  },
  {
    name: 'Geometric Crystals',
    year: '2020',
    description: 'Generative art experiments drawn with code.',
    source: 'https://github.com/Thebohemiangeek/geometriccrystals',
  },
  {
    name: 'Ravenous',
    year: '2019',
    description: 'React app for searching local restaurants with the Yelp API.',
    source: 'https://github.com/Thebohemiangeek/ravenous',
  },
  {
    name: 'Jamming',
    year: '2019',
    description: 'React app for building custom playlists with the Spotify API.',
    source: 'https://github.com/Thebohemiangeek/JammingApp',
  },
  {
    name: 'Todo List',
    year: '2019',
    description: 'Framework-free to-do app, rebuilt in 2026 in TypeScript: offline, undo, keyboard reorder.',
    live: 'https://todolist-citronred.netlify.app/',
    source: 'https://github.com/Thebohemiangeek/TodoList',
  },
];

function ExternalLink({ href, children, label }: { href: string; children: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="visually-hidden">
        {' '}
        {label} (opens in a new tab)
      </span>
    </a>
  );
}

export function Projects() {
  return (
    <div className="app-projects">
      <div className="address-bar">
        <span className="address-label" id="projects-address">
          Address
        </span>
        <output className="address-field sunken" aria-labelledby="projects-address">
          C:\Users\John\My Projects
        </output>
      </div>
      <ul className="project-list sunken" aria-label="Projects" tabIndex={0} data-autofocus>
        {projects.map((p) => (
          <li key={p.name} className="project">
            <Icon name={p.live ? 'globe' : 'projects'} size={32} />
            <div className="project-text">
              <h3 className="project-name">
                {p.name} <span className="project-year">{p.year}</span>
              </h3>
              <p className="project-desc">{p.description}</p>
              <p className="project-links">
                {p.live && (
                  <ExternalLink href={p.live} label={`: ${p.name} live site`}>
                    Visit site
                  </ExternalLink>
                )}
                {p.source && (
                  <ExternalLink href={p.source} label={`: ${p.name} source code`}>
                    Source
                  </ExternalLink>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="status-bar">
        <span>{projects.length} object(s)</span>
        <span>
          More at{' '}
          <ExternalLink href="https://www.citronred.com/" label="">
            citronred.com
          </ExternalLink>
        </span>
      </p>
    </div>
  );
}
