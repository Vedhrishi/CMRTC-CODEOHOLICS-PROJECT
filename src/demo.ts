import { initial, Session } from './model'
import { look } from './world/avatar'
export function demo(t = Date.now()) {
  const s = initial()
  const names = [
    'Ananya Rao',
    'Kabir Shah',
    'Riya Reddy',
    'Aditya Nair',
    'Meera Das',
    'Zoya Khan',
    'Vikram Sai',
    'Nisha Roy',
    'Arjun Paul',
    'Rohan Jain',
    'Maya Joseph',
    'Arjun Dev',
    'Priya Singh',
    'Sana Ali',
    'Dev Patel',
    'Isha Rao',
    'Manu Raj',
  ]
  const ids = ['member', 'lead', 'admin', 'pending', 'second']
  names.forEach((name, j) =>
    s.members.push({
      name,
      id: ids[j] || 'demo' + j,
      department: ['CSE', 'CSE', 'ECE', 'IT'][j % 4],
      status: j > 10 ? 'Alumni' : 'Student',
      section: j % 2 ? 'B' : 'A',
      batch: j < 6 ? 2027 : 2029 - (j % 7),
      avatar: look(j + 1),
      bio: [
        'Building tiny games and finding the best chai on campus.',
        'Ask me about open source or a weekend hackathon.',
        'Usually behind the camera at campus festivals.',
      ][j % 3],
      interests: ['Pixel art, badminton', 'Robotics, coding', 'Dance, photography'][j % 3],
      company: j % 3 ? '' : 'Example Labs',
      job: j % 3 ? '' : 'Engineering intern',
      public: true,
      hidden: false,
      social: true,
      showCompany: true,
      presence: true,
      roll: 'DEMO' + j,
      state: j === 3 ? 'pending' : 'approved',
      reason: '',
      blocks: [],
      clubs: [s.clubs[j % 19].id, 'codeoholics'].filter((v, i, a) => a.indexOf(v) === i),
      links: j === 0 ? { LinkedIn: 'https://www.linkedin.com/' } : {},
    }),
  )
  s.admins = ['admin']
  s.leads.push({ id: 'lead-code', user: 'lead', club: 'codeoholics' })
  const hr = 3600000
  for (const [id, title, club, category, venue, h, state] of [
    ['doomsday', 'Project Doomsday', 'codeoholics', 'Hackathon', 'auditorium', -1, 'published'],
    ['pegasus', 'Pegasus · Open stage', 'akriti', 'Culture', 'auditorium', 28, 'published'],
    ['cup', 'Inter-block cricket', 'sports', 'Sports', 'grounds', 49, 'published'],
    ['robots', 'Robot rally', 'robotics', 'Workshop', 'seminar', -40, 'published'],
    ['sprint', 'Design sprint', 'codeoholics', 'Workshop', 'seminar', 69, 'submitted'],
    ['clinic', 'Algorithm clinic', 'codeoholics', 'Training', 'seminar', 100, 'draft'],
  ] as const) {
    const e: Session = {
      id,
      title,
      banner: id === 'doomsday' ? 'Project Doomsday · CodeOHolics' : title,
      club,
      category,
      venue,
      mode: venue === 'grounds' ? 'Physical' : 'Hybrid',
      description:
        id === 'doomsday'
          ? 'Form a team, pick a campus problem and build a working prototype before the final countdown. All departments welcome.'
          : 'A fictional campus ' +
            category.toLowerCase() +
            ' session. Meet the host club and take part.',
      agenda: 'Welcome and team introductions · Main session · Closing showcase',
      announcement: '',
      capacity: id === 'cup' ? 1 : 80,
      start: t + h * hr,
      end: t + (h + 5) * hr,
      opens: t - 90 * hr,
      deadline: t + (h + 4) * hr,
      state,
      collaborators: '',
      poster: '',
      author: 'lead',
      meeting: '',
      eligibility: 'All',
      contact: 'Club desk',
      reason: '',
    }
    s.events.push(e)
  }
  s.notices = [
    {
      id: 'first',
      text: '',
      event: 'doomsday',
      start: t - hr,
      end: t + 4 * hr,
      priority: 9,
      featured: true,
    },
    {
      id: 'help',
      text: 'Find your batch at any classroom board',
      event: '',
      start: t - hr,
      end: t + 100 * hr,
      priority: 2,
      featured: false,
    },
  ]
  s.clubs.forEach(
    (c) =>
      (c.project =
        c.id === 'codeoholics'
          ? 'People of CMRTC · a virtual campus'
          : c.name + ' · Student showcase (demo)'),
  )
  return s
}
