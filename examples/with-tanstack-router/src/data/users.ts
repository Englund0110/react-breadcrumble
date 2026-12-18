export type UserModel = {
  id: string;
  name: string;
  description: string;
  resume: string[];
};

export const users: UserModel[] = [
  {
    id: '1',
    name: 'Mark Zuckerberg',
    description: 'Founder of Facebook.',
    resume: [
      'Founded Facebook in 2004, one of the world’s largest social media platforms.',
      'Rebranded Facebook as Meta Platforms in 2021 to focus on the metaverse and VR technologies.',
    ],
  },
  {
    id: '2',
    name: 'Jeff Bezos',
    description: 'Founder of Amazon.',
    resume: [
      'Founded Amazon in 1994, pioneering global e-commerce and cloud computing through Amazon Web Services (AWS).',
      'Founded Blue Origin in 2000 to advance private space exploration and reusable rocket technology.',
      'Acquired The Washington Post in 2013, revitalizing the publication through digital innovation.',
    ],
  },
  {
    id: '3',
    name: 'Søren Englund',
    description: 'Creator of react-breadcrumble.',
    resume: [
      'Created react-breadcrumble, an open-source React library that simplifies breadcrumb navigation management.',
    ],
  },
];
