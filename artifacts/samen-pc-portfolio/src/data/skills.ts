export type Skill = { name: string; note: string };
export type SkillCategory = { id: string; name: string; icon: string; blurb: string; items: string[] };

/** Used until the administrator edits skills in Computer Management. */
export const defaultSkills: SkillCategory[] = [
  { id: 'business-development', name: 'Business Development', icon: 'work', blurb: 'Finding the people who need the thing', items: ['Lead Generation', 'Market Research', 'Competitor Analysis', 'Prospecting', 'Client Relationship Building'] },
  { id: 'sales-discovery', name: 'Sales & Discovery', icon: 'phone', blurb: 'Listening first, then demonstrating', items: ['Client Communication', 'Needs Assessment', 'Product Demonstrations', 'Sales Pipeline', 'Follow-ups', 'Proposal Support'] },
  { id: 'programming', name: 'Programming', icon: 'code', blurb: 'Languages installed on this machine', items: ['C', 'C++', 'Java', 'JavaScript', 'Python', 'SQL'] },
  { id: 'web-development', name: 'Web Development', icon: 'web', blurb: 'Building things people open in a browser', items: ['HTML', 'CSS', 'React.js', 'Node.js', 'REST APIs', 'JSON', 'WordPress'] },
  { id: 'systems', name: 'Systems', icon: 'os', blurb: 'What happens beneath the interface', items: ['Linux', 'Bash', 'Operating Systems', 'Computer Architecture', 'Linux From Scratch', 'Assembly'] },
  { id: 'databases', name: 'Databases', icon: 'database', blurb: 'Where the data lives', items: ['MySQL', 'SQL', 'Database Design'] },
  { id: 'cybersecurity-networking', name: 'Cybersecurity & Networking', icon: 'shield', blurb: 'Packets, ports and people who poke them', items: ['TCP/IP', 'UDP', 'Wireshark', 'OpenSSH', 'Network Security', 'Web Application Security', 'CTF'] },
  { id: 'embedded-systems', name: 'Embedded Systems', icon: 'chip', blurb: 'Software that touches the real world', items: ['Arduino', 'ESP32', 'Raspberry Pi', 'IoT', 'Sensor Integration'] },
  { id: 'computer-science', name: 'Computer Science', icon: 'calc', blurb: 'The theory underneath', items: ['Data Structures', 'Algorithms', 'Object-Oriented Programming', 'Competitive Programming', 'Problem Solving'] },
  { id: 'tools', name: 'Tools', icon: 'tools', blurb: 'Used every day', items: ['Zoho CRM', 'Microsoft Office', 'Git', 'GitHub', 'VS Code', 'MATLAB', 'Wokwi', 'npm', 'Java Swing', 'Cisco Packet Tracer', 'Unity'] },
  { id: 'languages', name: 'Languages', icon: 'guestbook', blurb: 'For talking to people instead of compilers', items: ['Arabic (native)', 'English (fluent)'] },
];
