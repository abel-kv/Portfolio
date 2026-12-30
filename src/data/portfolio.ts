import raw from "../../portfolio.config.json";

export type Link = { label: string; url: string };
export type WorkItem = {
  when: string;
  title: string;
  org: string;
  where?: string;
  desc: string;
  url?: string;
};
export type Project = {
  name: string;
  tag: string;
  desc: string;
  long: string;
  githubRepo?: string;
  shots: string[];
  stack: string[];
  url: string;
  liveUrl?: string;
};
export type Talk = {
  name: string;
  place: string;
  when: string;
  lat: number;
  lon: number;
  desc: string;
  url: string;
  photos: string[];
};

export type Portfolio = {
  identity: {
    name: string;
    barTitle: string;
    terminalUser: string;
    domain: string;
    tagline: string;
    github: string;
    storagePrefix: string;
  };
  about: { bio: string; extra: string };
  links: Link[];
  work: WorkItem[];
  projects: Project[];
  talks: Talk[];
};

export const portfolio = raw as unknown as Portfolio;
