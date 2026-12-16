export const SHOP = {
  name: 'Rudraksh',
  city: 'Your City',
  phone: '+910000000000',
  whatsapp: '919876543210',

  // Shown in "A note from our owner" on the Home page.
  // Leave name empty ('') to hide that whole section.
  owner: {
    name: '',
    title: 'Founder & Master Goldsmith',
    photo: '', // e.g. '/owner.jpg' (put the file in the "public" folder)
    quote: '', // one or two sentences about the shop's story
    paragraphs: [] as string[], // optional extra paragraphs
    stats: [] as { value: string; label: string }[], // e.g. { value: '35+ Years', label: 'In the neighbourhood' }
  },
};
